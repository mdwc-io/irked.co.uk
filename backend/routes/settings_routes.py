# Settings routes
from fastapi import APIRouter, HTTPException, Request, Cookie
from datetime import datetime, timezone
from typing import Optional
import os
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
    
    @router.get("/social-credentials")
    async def get_social_credentials(
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Get masked social media credentials (admin only)."""
        user = await get_current_user(request, db, session_token)
        await require_admin(user)
        
        settings = await db.site_settings.find_one({"settings_id": "main"}, {"_id": 0})
        creds = settings.get("social_credentials", {}) if settings else {}
        
        # Mask credentials - show only last 4 chars
        masked = {}
        for key, value in creds.items():
            if value and len(value) > 4:
                masked[key] = "••••" + value[-4:]
            elif value:
                masked[key] = "••••"
            else:
                masked[key] = ""
        
        return masked
    
    @router.put("/social-credentials")
    async def update_social_credentials(
        credentials: dict,
        request: Request = None,
        session_token: Optional[str] = Cookie(None)
    ):
        """Update social media credentials (admin only). Only non-empty values are updated."""
        user = await get_current_user(request, db, session_token)
        await require_admin(user)
        
        # Get existing settings
        settings = await db.site_settings.find_one({"settings_id": "main"}, {"_id": 0})
        existing_creds = settings.get("social_credentials", {}) if settings else {}
        
        # Only update non-empty values (to avoid accidentally clearing)
        for key, value in credentials.items():
            if value and not value.startswith("••••"):
                existing_creds[key] = value
        
        await db.site_settings.update_one(
            {"settings_id": "main"},
            {"$set": {"social_credentials": existing_creds}},
            upsert=True
        )
        
        return {"message": "Social credentials updated", "updated_keys": [k for k, v in credentials.items() if v and not v.startswith("••••")]}
    
    @router.get("/stripe")
    async def get_stripe_settings(
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Get masked Stripe API key (admin only)."""
        user = await get_current_user(request, db, session_token)
        await require_admin(user)
        
        settings = await db.site_settings.find_one({"settings_id": "main"}, {"_id": 0})
        stripe_key = settings.get("stripe_api_key", "") if settings else ""
        
        # Mask the key - show only last 4 chars
        if stripe_key and len(stripe_key) > 8:
            masked_key = "sk_••••" + stripe_key[-4:]
        elif stripe_key:
            masked_key = "sk_••••"
        else:
            masked_key = ""
        
        return {
            "stripe_api_key": masked_key,
            "is_configured": bool(stripe_key),
            "is_live": stripe_key.startswith("sk_live_") if stripe_key else False
        }
    
    @router.put("/stripe")
    async def update_stripe_settings(
        stripe_api_key: str,
        request: Request = None,
        session_token: Optional[str] = Cookie(None)
    ):
        """Update Stripe API key (admin only)."""
        user = await get_current_user(request, db, session_token)
        await require_admin(user)
        
        # Validate the key format
        if not stripe_api_key.startswith("sk_"):
            raise HTTPException(status_code=400, detail="Invalid Stripe API key format. Key should start with 'sk_'")
        
        # Don't update if it's a masked value
        if "••••" in stripe_api_key:
            return {"message": "No changes made", "updated": False}
        
        # Store in site settings
        await db.site_settings.update_one(
            {"settings_id": "main"},
            {"$set": {"stripe_api_key": stripe_api_key}},
            upsert=True
        )
        
        # Also update the environment variable for current session
        os.environ["STRIPE_API_KEY"] = stripe_api_key
        
        is_live = stripe_api_key.startswith("sk_live_")
        
        return {
            "message": f"Stripe {'live' if is_live else 'test'} key updated successfully",
            "updated": True,
            "is_live": is_live
        }
    
    return router
