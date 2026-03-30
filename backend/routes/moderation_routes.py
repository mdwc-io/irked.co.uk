# Moderation routes
from fastapi import APIRouter, HTTPException, Request, Cookie
from datetime import datetime, timezone
from typing import Optional
import logging

from auth import get_current_user, require_admin

logger = logging.getLogger(__name__)


def create_moderation_router(db):
    """Create moderation router."""
    
    router = APIRouter(prefix="/moderation", tags=["Moderation"])
    
    @router.get("/queue")
    async def get_moderation_queue(
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Get posts pending moderation (admin only)."""
        user = await get_current_user(request, db, session_token)
        await require_admin(user)
        
        posts = await db.posts.find(
            {"status": {"$in": ["pending_review", "flagged"]}},
            {"_id": 0}
        ).sort("created_at", -1).to_list(length=100)
        
        return posts
    
    @router.post("/posts/{post_id}/review")
    async def review_post(
        post_id: str,
        action: str,
        notes: Optional[str] = None,
        request: Request = None,
        session_token: Optional[str] = Cookie(None)
    ):
        """Review a post (admin only)."""
        user = await get_current_user(request, db, session_token)
        await require_admin(user)
        
        if action not in ["approve", "reject"]:
            raise HTTPException(status_code=400, detail="Action must be 'approve' or 'reject'")
        
        post = await db.posts.find_one({"post_id": post_id}, {"_id": 0})
        if not post:
            raise HTTPException(status_code=404, detail="Post not found")
        
        now = datetime.now(timezone.utc)
        
        if action == "approve":
            await db.posts.update_one(
                {"post_id": post_id},
                {"$set": {
                    "status": "published",
                    "is_published": True,
                    "moderation_notes": notes,
                    "published_at": now,
                    "updated_at": now
                }}
            )
            
            # Send notifications and auto-post to social media
            from email_service import send_new_post_notification
            from social_service import auto_post_to_all
            
            updated_post = await db.posts.find_one({"post_id": post_id}, {"_id": 0})
            
            try:
                await send_new_post_notification(db, updated_post)
            except Exception as e:
                logger.error(f"Email notification failed: {e}")
            
            try:
                await auto_post_to_all(db, updated_post)
            except Exception as e:
                logger.error(f"Social posting failed: {e}")
            
            return {"message": "Post approved and published", "status": "published"}
        else:
            await db.posts.update_one(
                {"post_id": post_id},
                {"$set": {
                    "status": "rejected",
                    "moderation_notes": notes,
                    "updated_at": now
                }}
            )
            return {"message": "Post rejected", "status": "rejected"}
    
    @router.get("/history")
    async def get_moderation_history(
        limit: int = 50,
        request: Request = None,
        session_token: Optional[str] = Cookie(None)
    ):
        """Get moderation history (admin only)."""
        user = await get_current_user(request, db, session_token)
        await require_admin(user)
        
        posts = await db.posts.find(
            {"status": {"$in": ["published", "rejected"]}},
            {"_id": 0, "post_id": 1, "title": 1, "status": 1, "moderation_notes": 1, "updated_at": 1}
        ).sort("updated_at", -1).limit(limit).to_list(length=limit)
        
        return posts
    
    return router
