# Polls routes
from fastapi import APIRouter, HTTPException, Request, Cookie, Query
from datetime import datetime, timezone
from typing import Optional
import logging

from auth import get_current_user, require_admin
from models import PollCreate

logger = logging.getLogger(__name__)


def create_polls_router(db):
    """Create polls router."""
    
    from polls_service import (
        create_poll, get_poll, get_polls, get_poll_by_post,
        vote, close_poll, delete_poll
    )
    
    router = APIRouter(prefix="/polls", tags=["Polls"])
    
    @router.post("")
    async def create_new_poll(
        poll_data: PollCreate,
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Create a new poll (authors and admins only)."""
        user = await get_current_user(request, db, session_token)
        
        if user.get("role") not in ["author", "admin"]:
            raise HTTPException(status_code=403, detail="Only authors and admins can create polls")
        
        poll = await create_poll(
            db,
            title=poll_data.title,
            options=poll_data.options,
            poll_type=poll_data.poll_type,
            created_by=user["user_id"],
            description=poll_data.description,
            is_standalone=poll_data.is_standalone,
            post_id=poll_data.post_id,
            ends_at=poll_data.ends_at
        )
        
        return poll
    
    @router.get("")
    async def list_polls(
        standalone_only: bool = True,
        active_only: bool = True,
        skip: int = 0,
        limit: int = 20
    ):
        """Get all standalone polls."""
        polls = await get_polls(db, standalone_only, active_only, skip, limit)
        return polls
    
    @router.get("/{poll_id}")
    async def get_single_poll(poll_id: str):
        """Get a specific poll."""
        poll = await get_poll(db, poll_id)
        if not poll:
            raise HTTPException(status_code=404, detail="Poll not found")
        return poll
    
    @router.get("/post/{post_id}")
    async def get_poll_for_post(post_id: str):
        """Get poll associated with a post."""
        poll = await get_poll_by_post(db, post_id)
        return poll
    
    @router.post("/{poll_id}/vote")
    async def vote_on_poll(
        poll_id: str,
        option_ids: list[str],
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Vote on a poll."""
        user = await get_current_user(request, db, session_token)
        
        result = await vote(db, poll_id, user["user_id"], option_ids)
        if "error" in result:
            raise HTTPException(status_code=400, detail=result["error"])
        
        return result
    
    @router.post("/{poll_id}/close")
    async def close_poll_endpoint(
        poll_id: str,
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Close a poll (creator or admin only)."""
        user = await get_current_user(request, db, session_token)
        
        poll = await get_poll(db, poll_id)
        if not poll:
            raise HTTPException(status_code=404, detail="Poll not found")
        
        if poll["created_by"] != user["user_id"] and user.get("role") != "admin":
            raise HTTPException(status_code=403, detail="Access denied")
        
        result = await close_poll(db, poll_id)
        return result
    
    @router.delete("/{poll_id}")
    async def delete_poll_endpoint(
        poll_id: str,
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Delete a poll (creator or admin only)."""
        user = await get_current_user(request, db, session_token)
        
        poll = await get_poll(db, poll_id)
        if not poll:
            raise HTTPException(status_code=404, detail="Poll not found")
        
        if poll["created_by"] != user["user_id"] and user.get("role") != "admin":
            raise HTTPException(status_code=403, detail="Access denied")
        
        result = await delete_poll(db, poll_id)
        return result
    
    @router.get("/{poll_id}/results")
    async def get_poll_results(poll_id: str):
        """Get poll results with percentages."""
        poll = await get_poll(db, poll_id)
        if not poll:
            raise HTTPException(status_code=404, detail="Poll not found")
        
        total_votes = poll.get("total_votes", 0)
        options_with_percentages = []
        
        for option in poll.get("options", []):
            votes = option.get("votes", 0)
            percentage = (votes / total_votes * 100) if total_votes > 0 else 0
            options_with_percentages.append({
                **option,
                "percentage": round(percentage, 1)
            })
        
        return {
            "poll_id": poll_id,
            "title": poll.get("title"),
            "total_votes": total_votes,
            "is_active": poll.get("is_active", True),
            "options": options_with_percentages
        }
    
    return router
