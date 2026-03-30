# Analytics routes
from fastapi import APIRouter, HTTPException, Request, Cookie
from typing import Optional
import uuid
import logging

from auth import get_current_user, require_admin

logger = logging.getLogger(__name__)


def create_analytics_router(db):
    """Create analytics router."""
    
    from analytics_service import (
        track_view, track_share, get_post_analytics,
        get_author_analytics, get_admin_analytics
    )
    
    router = APIRouter(prefix="/analytics", tags=["Analytics"])
    
    @router.post("/track/view/{post_id}")
    async def track_page_view(
        post_id: str,
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Track a page view."""
        user_id = None
        try:
            user = await get_current_user(request, db, session_token)
            user_id = user["user_id"]
        except Exception:
            pass
        
        # Get session ID from headers or generate
        session_id = request.headers.get("X-Session-ID", str(uuid.uuid4()))
        
        await track_view(db, post_id, user_id, session_id)
        return {"tracked": True}
    
    @router.post("/track/share/{post_id}")
    async def track_share_action(
        post_id: str,
        platform: str,
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Track a share action."""
        user_id = None
        try:
            user = await get_current_user(request, db, session_token)
            user_id = user["user_id"]
        except Exception:
            pass
        
        await track_share(db, post_id, platform, user_id)
        return {"tracked": True}
    
    @router.get("/posts/{post_id}")
    async def get_post_analytics_endpoint(
        post_id: str,
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Get analytics for a post (author or admin only)."""
        user = await get_current_user(request, db, session_token)
        
        post = await db.posts.find_one({"post_id": post_id}, {"_id": 0})
        if not post:
            raise HTTPException(status_code=404, detail="Post not found")
        
        if user.get("role") != "admin" and post.get("author_id") != user["user_id"]:
            raise HTTPException(status_code=403, detail="Access denied")
        
        analytics = await get_post_analytics(db, post_id)
        return analytics
    
    @router.get("/author/{author_id}")
    async def get_author_analytics_endpoint(
        author_id: str,
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Get analytics for an author (self or admin only)."""
        user = await get_current_user(request, db, session_token)
        
        if user.get("role") != "admin" and author_id != user["user_id"]:
            raise HTTPException(status_code=403, detail="Access denied")
        
        analytics = await get_author_analytics(db, author_id)
        return analytics
    
    @router.get("/my")
    async def get_my_analytics(
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Get analytics for current user's posts."""
        user = await get_current_user(request, db, session_token)
        analytics = await get_author_analytics(db, user["user_id"])
        return analytics
    
    @router.get("/admin")
    async def get_admin_analytics_endpoint(
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Get site-wide analytics (admin only)."""
        user = await get_current_user(request, db, session_token)
        await require_admin(user)
        
        analytics = await get_admin_analytics(db)
        return analytics
    
    return router
