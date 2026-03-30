# Social Media routes
from fastapi import APIRouter, HTTPException, Request, Cookie
from typing import Optional
import logging

from auth import get_current_user, require_admin

logger = logging.getLogger(__name__)


def create_social_router(db):
    """Create social media router."""
    
    from social_service import get_social_status, get_configured_platforms
    
    router = APIRouter(prefix="/social", tags=["Social Media"])
    
    @router.get("/platforms")
    async def get_social_platforms(
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Get configured social media platforms (admin only)."""
        user = await get_current_user(request, db, session_token)
        await require_admin(user)
        
        all_platforms = ["twitter", "linkedin", "facebook", "bluesky", "mastodon", "threads"]
        configured = get_configured_platforms()
        
        return {
            "platforms": [
                {
                    "id": p,
                    "name": p.title(),
                    "is_configured": p in configured
                }
                for p in all_platforms
            ],
            "configured_count": len(configured)
        }
    
    @router.get("/status/{post_id}")
    async def get_social_status_endpoint(
        post_id: str,
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Get social media posting status for a post (admin only)."""
        user = await get_current_user(request, db, session_token)
        await require_admin(user)
        
        status = await get_social_status(db, post_id)
        return {"post_id": post_id, "social_posts": status}
    
    @router.post("/post/{post_id}")
    async def post_to_social(
        post_id: str,
        platforms: list[str],
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Manually post to social media (admin only)."""
        user = await get_current_user(request, db, session_token)
        await require_admin(user)
        
        from social_service import post_to_platform
        
        post = await db.posts.find_one({"post_id": post_id}, {"_id": 0})
        if not post:
            raise HTTPException(status_code=404, detail="Post not found")
        
        results = {}
        for platform in platforms:
            try:
                result = await post_to_platform(platform, post)
                results[platform] = {"success": result.get("success", False), "message": result.get("message")}
            except Exception as e:
                results[platform] = {"success": False, "message": str(e)}
        
        return {"results": results}
    
    return router
