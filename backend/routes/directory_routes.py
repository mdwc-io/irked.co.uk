# Member Directory routes
from fastapi import APIRouter, HTTPException, Request, Cookie, Query
from datetime import datetime, timezone
from typing import Optional
import logging

from auth import get_current_user

logger = logging.getLogger(__name__)


def create_directory_router(db):
    """Create member directory router."""
    
    router = APIRouter(prefix="/directory", tags=["Member Directory"])
    
    @router.get("/members")
    async def get_directory_members(
        skip: int = Query(0, ge=0),
        limit: int = Query(20, ge=1, le=100),
        tier: Optional[str] = None
    ):
        """Get members who opted into the directory."""
        query = {"show_in_directory": True}
        
        if tier:
            query["membership_tier"] = tier
        
        members = await db.users.find(
            query,
            {
                "_id": 0,
                "user_id": 1,
                "name": 1,
                "picture": 1,
                "bio": 1,
                "social_links": 1,
                "interests": 1,
                "membership_tier": 1,
                "role": 1,
                "created_at": 1
            }
        ).sort("created_at", -1).skip(skip).limit(limit).to_list(length=limit)
        
        return members
    
    @router.get("/members/{user_id}")
    async def get_directory_member(user_id: str):
        """Get a specific member's public profile."""
        member = await db.users.find_one(
            {"user_id": user_id, "show_in_directory": True},
            {
                "_id": 0,
                "user_id": 1,
                "name": 1,
                "picture": 1,
                "bio": 1,
                "social_links": 1,
                "interests": 1,
                "membership_tier": 1,
                "role": 1,
                "created_at": 1
            }
        )
        
        if not member:
            raise HTTPException(status_code=404, detail="Member not found")
        
        # Get post count for this member
        post_count = await db.posts.count_documents({
            "author_id": user_id,
            "is_published": True
        })
        member["post_count"] = post_count
        
        return member
    
    @router.put("/settings")
    async def update_directory_settings(
        show_in_directory: bool,
        bio: Optional[str] = None,
        social_links: Optional[dict] = None,
        interests: Optional[list[str]] = None,
        request: Request = None,
        session_token: Optional[str] = Cookie(None)
    ):
        """Update user's directory settings."""
        user = await get_current_user(request, db, session_token)
        
        update_data = {
            "show_in_directory": show_in_directory,
            "updated_at": datetime.now(timezone.utc)
        }
        
        if bio is not None:
            update_data["bio"] = bio
        if social_links is not None:
            update_data["social_links"] = social_links
        if interests is not None:
            update_data["interests"] = interests
        
        await db.users.update_one(
            {"user_id": user["user_id"]},
            {"$set": update_data}
        )
        
        return {"message": "Directory settings updated", "show_in_directory": show_in_directory}
    
    @router.get("/stats")
    async def get_directory_stats():
        """Get directory statistics."""
        total = await db.users.count_documents({"show_in_directory": True})
        premium = await db.users.count_documents({"show_in_directory": True, "membership_tier": "premium"})
        supporter = await db.users.count_documents({"show_in_directory": True, "membership_tier": "supporter"})
        authors = await db.users.count_documents({"show_in_directory": True, "role": {"$in": ["author", "admin"]}})
        
        return {
            "total_members": total,
            "premium_members": premium,
            "supporter_members": supporter,
            "authors": authors
        }
    
    return router
