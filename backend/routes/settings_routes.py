# Settings routes
from fastapi import APIRouter, HTTPException, Request, Cookie
from datetime import datetime, timezone
from typing import Optional
import logging

from auth import get_current_user, require_admin

logger = logging.getLogger(__name__)

# Default site settings
DEFAULT_SITE_SETTINGS = {
    "settings_id": "main",
    "site_name": "Irked",
    "tagline": "Sometimes you just need to vent",
    "description": "A space for honest expression and authentic voices",
    "author": {
        "name": "The Irked Team",
        "role": "Founders & Chief Ranters",
        "image": "",
        "bio": "We believe everyone deserves a space to express their thoughts honestly.",
        "expertise": ["Social commentary", "Daily observations", "Unpopular opinions"]
    },
    "social_links": {
        "twitter": "",
        "email": "hello@irked.co.uk",
        "github": ""
    },
    "stats": {
        "coffees": 0,
        "rants": 0
    },
    "primary_author_email": ""
}


def create_settings_router(db):
    """Create settings router with database dependency."""
    
    router = APIRouter(prefix="/settings", tags=["Settings"])
    
    @router.get("")
    async def get_site_settings():
        """Get site settings."""
        settings = await db.site_settings.find_one({"settings_id": "main"}, {"_id": 0})
        
        if not settings:
            # Return defaults
            return DEFAULT_SITE_SETTINGS
        
        # Merge with defaults to ensure all fields exist
        merged = {**DEFAULT_SITE_SETTINGS, **settings}
        return merged
    
    @router.put("")
    async def update_site_settings(
        updates: dict,
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Update site settings (admin only)."""
        user = await get_current_user(request, db, session_token)
        await require_admin(user)
        
        # Get existing settings or defaults
        existing = await db.site_settings.find_one({"settings_id": "main"}, {"_id": 0})
        if not existing:
            existing = DEFAULT_SITE_SETTINGS.copy()
        
        # Update fields
        allowed_fields = ["site_name", "tagline", "description", "social_links", "stats", "primary_author_email"]
        for key, value in updates.items():
            if key in allowed_fields:
                existing[key] = value
            elif key == "author" and isinstance(value, dict):
                # Merge author fields
                if "author" not in existing:
                    existing["author"] = {}
                existing["author"].update(value)
        
        existing["updated_at"] = datetime.now(timezone.utc)
        
        # Upsert the settings
        await db.site_settings.update_one(
            {"settings_id": "main"},
            {"$set": existing},
            upsert=True
        )
        
        return existing
    
    @router.get("/stats")
    async def get_dynamic_stats():
        """Get dynamic site statistics."""
        post_count = await db.posts.count_documents({"is_published": True})
        comment_count = await db.comments.count_documents({})
        user_count = await db.users.count_documents({})
        
        return {
            "posts": post_count,
            "comments": comment_count,
            "users": user_count
        }
    
    return router
