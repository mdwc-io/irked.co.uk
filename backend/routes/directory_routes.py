# Member Directory routes
from fastapi import APIRouter, HTTPException, Request, Cookie, Query
from datetime import datetime, timezone
from typing import Optional, List
import logging

from auth import get_current_user

logger = logging.getLogger(__name__)


def create_directory_router(db):
    """Create member directory router."""
    
    router = APIRouter(prefix="/members", tags=["Member Directory"])
    
    @router.get("/directory")
    async def get_directory_members(
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Get members visible in directory. Admin sees all, others see opt-in only."""
        user = await get_current_user(request, db, session_token)
        
        # Check if user is premium or admin
        if user.get("membership_tier") not in ["supporter", "premium"] and user.get("role") != "admin":
            raise HTTPException(status_code=403, detail="Premium membership required to access member directory")
        
        # Admin sees all members, others see only opted-in
        if user.get("role") == "admin":
            query = {"membership_tier": {"$in": ["supporter", "premium"]}}
        else:
            query = {
                "membership_tier": {"$in": ["supporter", "premium"]},
                "show_in_directory": True
            }
        
        members = await db.users.find(
            query,
            {
                "_id": 0, 
                "user_id": 1, 
                "name": 1, 
                "picture": 1, 
                "membership_tier": 1,
                "directory_bio": 1,
                "interests": 1,
                "social_links": 1,
                "show_in_directory": 1,
                "created_at": 1
            }
        ).sort("created_at", -1).to_list(length=200)
        
        return members
    
    @router.put("/directory/settings")
    async def update_directory_settings(
        show_in_directory: bool,
        directory_bio: Optional[str] = None,
        interests: Optional[List[str]] = None,
        request: Request = None,
        session_token: Optional[str] = Cookie(None)
    ):
        """Update current user's directory visibility settings."""
        user = await get_current_user(request, db, session_token)
        
        # Only premium members can be in directory
        if user.get("membership_tier") not in ["supporter", "premium"]:
            raise HTTPException(status_code=403, detail="Premium membership required")
        
        update_data = {
            "show_in_directory": show_in_directory,
            "updated_at": datetime.now(timezone.utc)
        }
        
        if directory_bio is not None:
            update_data["directory_bio"] = directory_bio
        if interests is not None:
            update_data["interests"] = interests
        
        await db.users.update_one(
            {"user_id": user["user_id"]},
            {"$set": update_data}
        )
        
        return {"message": "Directory settings updated", "show_in_directory": show_in_directory}
    
    @router.get("/directory/{user_id}")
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
    
    @router.get("/directory/stats")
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
