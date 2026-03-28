# Polls Service - Standalone and embedded polls with voting

import uuid
import logging
from datetime import datetime, timezone
from typing import Optional, List
from motor.motor_asyncio import AsyncIOMotorDatabase

logger = logging.getLogger(__name__)


async def create_poll(
    db: AsyncIOMotorDatabase,
    title: str,
    options: List[str],
    poll_type: str,
    created_by: str,
    description: str = None,
    is_standalone: bool = True,
    post_id: str = None,
    ends_at: datetime = None
) -> dict:
    """Create a new poll."""
    poll_id = f"poll_{uuid.uuid4().hex[:12]}"
    now = datetime.now(timezone.utc)
    
    # Create option objects
    poll_options = [
        {
            "option_id": f"opt_{uuid.uuid4().hex[:8]}",
            "text": opt,
            "vote_count": 0
        }
        for opt in options
    ]
    
    poll_doc = {
        "poll_id": poll_id,
        "title": title,
        "description": description,
        "options": poll_options,
        "poll_type": poll_type,  # single | multiple
        "is_standalone": is_standalone,
        "post_id": post_id,
        "created_by": created_by,
        "is_active": True,
        "total_votes": 0,
        "created_at": now,
        "ends_at": ends_at
    }
    
    await db.polls.insert_one(poll_doc)
    
    # Remove _id for response
    poll_doc.pop("_id", None)
    return poll_doc


async def get_poll(db: AsyncIOMotorDatabase, poll_id: str, user_id: str = None) -> dict:
    """Get a poll with optional user's vote status."""
    poll = await db.polls.find_one({"poll_id": poll_id}, {"_id": 0})
    if not poll:
        return None
    
    # Check if poll has ended
    if poll.get("ends_at") and poll["ends_at"] < datetime.now(timezone.utc):
        poll["is_active"] = False
    
    # Add user's vote if authenticated
    if user_id:
        user_vote = await db.poll_votes.find_one(
            {"poll_id": poll_id, "user_id": user_id},
            {"_id": 0}
        )
        poll["user_voted"] = user_vote is not None
        poll["user_options"] = user_vote.get("option_ids", []) if user_vote else []
    else:
        poll["user_voted"] = False
        poll["user_options"] = []
    
    # Calculate percentages
    total = poll.get("total_votes", 0)
    for opt in poll.get("options", []):
        opt["percentage"] = round((opt["vote_count"] / total * 100) if total > 0 else 0, 1)
    
    return poll


async def get_polls(
    db: AsyncIOMotorDatabase,
    standalone_only: bool = True,
    active_only: bool = True,
    limit: int = 20,
    skip: int = 0
) -> List[dict]:
    """Get list of polls."""
    query = {}
    if standalone_only:
        query["is_standalone"] = True
    if active_only:
        query["is_active"] = True
    
    polls = await db.polls.find(
        query,
        {"_id": 0}
    ).sort("created_at", -1).skip(skip).limit(limit).to_list(length=limit)
    
    # Calculate percentages for each poll
    for poll in polls:
        total = poll.get("total_votes", 0)
        for opt in poll.get("options", []):
            opt["percentage"] = round((opt["vote_count"] / total * 100) if total > 0 else 0, 1)
    
    return polls


async def get_poll_by_post(db: AsyncIOMotorDatabase, post_id: str, user_id: str = None) -> dict:
    """Get poll embedded in a post."""
    poll = await db.polls.find_one({"post_id": post_id}, {"_id": 0})
    if not poll:
        return None
    
    return await get_poll(db, poll["poll_id"], user_id)


async def vote(
    db: AsyncIOMotorDatabase,
    poll_id: str,
    user_id: str,
    option_ids: List[str]
) -> dict:
    """Cast a vote on a poll."""
    poll = await db.polls.find_one({"poll_id": poll_id}, {"_id": 0})
    if not poll:
        return {"error": "Poll not found"}
    
    # Check if poll is active
    if not poll.get("is_active"):
        return {"error": "Poll is closed"}
    
    if poll.get("ends_at") and poll["ends_at"] < datetime.now(timezone.utc):
        return {"error": "Poll has ended"}
    
    # Check if user already voted
    existing_vote = await db.poll_votes.find_one({
        "poll_id": poll_id,
        "user_id": user_id
    })
    
    if existing_vote:
        return {"error": "You have already voted"}
    
    # Validate options
    valid_option_ids = [o["option_id"] for o in poll.get("options", [])]
    for opt_id in option_ids:
        if opt_id not in valid_option_ids:
            return {"error": f"Invalid option: {opt_id}"}
    
    # Check vote count for poll type
    if poll.get("poll_type") == "single" and len(option_ids) > 1:
        return {"error": "This poll only allows single choice"}
    
    # Record vote
    vote_doc = {
        "vote_id": f"vote_{uuid.uuid4().hex[:12]}",
        "poll_id": poll_id,
        "user_id": user_id,
        "option_ids": option_ids,
        "created_at": datetime.now(timezone.utc)
    }
    await db.poll_votes.insert_one(vote_doc)
    
    # Update vote counts
    for opt_id in option_ids:
        await db.polls.update_one(
            {"poll_id": poll_id, "options.option_id": opt_id},
            {"$inc": {"options.$.vote_count": 1}}
        )
    
    # Update total votes
    await db.polls.update_one(
        {"poll_id": poll_id},
        {"$inc": {"total_votes": 1}}
    )
    
    # Return updated poll
    return await get_poll(db, poll_id, user_id)


async def close_poll(db: AsyncIOMotorDatabase, poll_id: str, user_id: str) -> dict:
    """Close a poll (creator or admin only)."""
    poll = await db.polls.find_one({"poll_id": poll_id}, {"_id": 0})
    if not poll:
        return {"error": "Poll not found"}
    
    # Check permission
    user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
    if not user:
        return {"error": "User not found"}
    
    if poll.get("created_by") != user_id and user.get("role") != "admin":
        return {"error": "Permission denied"}
    
    await db.polls.update_one(
        {"poll_id": poll_id},
        {"$set": {"is_active": False}}
    )
    
    return {"message": "Poll closed"}


async def delete_poll(db: AsyncIOMotorDatabase, poll_id: str, user_id: str) -> dict:
    """Delete a poll (creator or admin only)."""
    poll = await db.polls.find_one({"poll_id": poll_id}, {"_id": 0})
    if not poll:
        return {"error": "Poll not found"}
    
    user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
    if not user:
        return {"error": "User not found"}
    
    if poll.get("created_by") != user_id and user.get("role") != "admin":
        return {"error": "Permission denied"}
    
    await db.polls.delete_one({"poll_id": poll_id})
    await db.poll_votes.delete_many({"poll_id": poll_id})
    
    return {"message": "Poll deleted"}
