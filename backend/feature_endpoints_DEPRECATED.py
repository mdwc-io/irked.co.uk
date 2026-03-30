# Feature Endpoints - Author Applications, Polls, Analytics, Social Media, Moderation, TTS

import uuid
import logging
from datetime import datetime, timezone
from typing import Optional, List
from fastapi import APIRouter, HTTPException, Request, Cookie, Query
from fastapi.responses import Response

from models import *
from auth import get_current_user, require_admin

logger = logging.getLogger(__name__)


def add_feature_endpoints(api_router: APIRouter, db):
    """Add all feature endpoints to the router."""
    
    from analytics_service import (
        track_view, track_share, get_post_analytics,
        get_author_analytics, get_admin_analytics
    )
    from social_service import (
        auto_post_to_all, get_social_status, get_configured_platforms
    )
    from polls_service import (
        create_poll, get_poll, get_polls, get_poll_by_post,
        vote, close_poll, delete_poll
    )

    # ==================== AUTHOR APPLICATIONS ====================
    
    @api_router.post("/authors/apply")
    async def apply_to_be_author(
        application: AuthorApplicationCreate,
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Submit an application to become an author."""
        user = await get_current_user(request, db, session_token)
        
        # Check if already author or admin
        if user.get("role") in ["author", "admin"]:
            raise HTTPException(status_code=400, detail="You are already an author")
        
        # Check for existing pending application
        existing = await db.author_applications.find_one({
            "user_id": user["user_id"],
            "status": "pending"
        })
        if existing:
            raise HTTPException(status_code=400, detail="You already have a pending application")
        
        # Premium members get auto-approved
        if user.get("membership_tier") == "premium":
            # Auto-approve
            await db.users.update_one(
                {"user_id": user["user_id"]},
                {"$set": {"role": "author", "updated_at": datetime.now(timezone.utc)}}
            )
            return {"message": "Premium members are automatically approved as authors!", "status": "approved"}
        
        # Create application
        app_doc = {
            "application_id": f"app_{uuid.uuid4().hex[:12]}",
            "user_id": user["user_id"],
            "user_name": user["name"],
            "user_email": user["email"],
            "writing_sample": application.writing_sample,
            "reason": application.reason,
            "portfolio_links": application.portfolio_links,
            "status": "pending",
            "admin_notes": None,
            "created_at": datetime.now(timezone.utc),
            "reviewed_at": None,
            "reviewed_by": None
        }
        
        await db.author_applications.insert_one(app_doc)
        app_doc.pop("_id", None)
        
        return {"message": "Application submitted successfully", "application": app_doc}
    
    @api_router.get("/authors/applications")
    async def get_author_applications(
        request: Request,
        session_token: Optional[str] = Cookie(None),
        status: Optional[str] = None
    ):
        """Get all author applications (admin only)."""
        user = await get_current_user(request, db, session_token)
        await require_admin(user)
        
        query = {}
        if status:
            query["status"] = status
        
        applications = await db.author_applications.find(
            query,
            {"_id": 0}
        ).sort("created_at", -1).to_list(length=100)
        
        return applications
    
    @api_router.get("/authors/my-application")
    async def get_my_application(
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Get current user's author application."""
        user = await get_current_user(request, db, session_token)
        
        application = await db.author_applications.find_one(
            {"user_id": user["user_id"]},
            {"_id": 0}
        )
        
        return application
    
    @api_router.post("/authors/applications/{application_id}/review")
    async def review_application(
        application_id: str,
        action: str,  # approve | reject
        admin_notes: Optional[str] = None,
        request: Request = None,
        session_token: Optional[str] = Cookie(None)
    ):
        """Review an author application (admin only)."""
        user = await get_current_user(request, db, session_token)
        await require_admin(user)
        
        if action not in ["approve", "reject"]:
            raise HTTPException(status_code=400, detail="Action must be 'approve' or 'reject'")
        
        application = await db.author_applications.find_one(
            {"application_id": application_id},
            {"_id": 0}
        )
        
        if not application:
            raise HTTPException(status_code=404, detail="Application not found")
        
        if application["status"] != "pending":
            raise HTTPException(status_code=400, detail="Application already reviewed")
        
        new_status = "approved" if action == "approve" else "rejected"
        
        await db.author_applications.update_one(
            {"application_id": application_id},
            {"$set": {
                "status": new_status,
                "admin_notes": admin_notes,
                "reviewed_at": datetime.now(timezone.utc),
                "reviewed_by": user["user_id"]
            }}
        )
        
        # If approved, update user role
        if action == "approve":
            await db.users.update_one(
                {"user_id": application["user_id"]},
                {"$set": {"role": "author", "updated_at": datetime.now(timezone.utc)}}
            )
        
        return {"message": f"Application {new_status}", "status": new_status}

    # ==================== POST MODERATION ====================
    
    @api_router.get("/moderation/queue")
    async def get_moderation_queue(
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Get posts pending review (admin only)."""
        user = await get_current_user(request, db, session_token)
        await require_admin(user)
        
        posts = await db.posts.find(
            {"status": "pending_review"},
            {"_id": 0}
        ).sort("created_at", 1).to_list(length=100)
        
        return posts
    
    @api_router.post("/moderation/posts/{post_id}/review")
    async def review_post(
        post_id: str,
        action: str,  # approve | reject
        notes: Optional[str] = None,
        request: Request = None,
        session_token: Optional[str] = Cookie(None)
    ):
        """Review a pending post (admin only)."""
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

    # ==================== POLLS ====================
    
    @api_router.post("/polls")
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
    
    @api_router.get("/polls")
    async def list_polls(
        standalone_only: bool = True,
        active_only: bool = True,
        skip: int = 0,
        limit: int = 20
    ):
        """Get all standalone polls."""
        polls = await get_polls(db, standalone_only, active_only, limit, skip)
        return polls
    
    @api_router.get("/polls/{poll_id}")
    async def get_single_poll(
        poll_id: str,
        request: Request = None,
        session_token: Optional[str] = Cookie(None)
    ):
        """Get a single poll with vote status."""
        user_id = None
        try:
            user = await get_current_user(request, db, session_token)
            user_id = user.get("user_id")
        except:
            pass
        
        poll = await get_poll(db, poll_id, user_id)
        if not poll:
            raise HTTPException(status_code=404, detail="Poll not found")
        return poll
    
    @api_router.get("/posts/{post_id}/poll")
    async def get_post_poll(
        post_id: str,
        request: Request = None,
        session_token: Optional[str] = Cookie(None)
    ):
        """Get poll embedded in a post."""
        user_id = None
        try:
            user = await get_current_user(request, db, session_token)
            user_id = user.get("user_id")
        except:
            pass
        
        poll = await get_poll_by_post(db, post_id, user_id)
        return poll
    
    @api_router.post("/polls/{poll_id}/vote")
    async def vote_on_poll(
        poll_id: str,
        vote_data: PollVote,
        request: Request = None,
        session_token: Optional[str] = Cookie(None)
    ):
        """Vote on a poll (registered users only)."""
        user = await get_current_user(request, db, session_token)
        
        result = await vote(db, poll_id, user["user_id"], vote_data.option_ids)
        if "error" in result:
            raise HTTPException(status_code=400, detail=result["error"])
        return result
    
    @api_router.post("/polls/{poll_id}/close")
    async def close_poll_endpoint(
        poll_id: str,
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Close a poll."""
        user = await get_current_user(request, db, session_token)
        result = await close_poll(db, poll_id, user["user_id"])
        if "error" in result:
            raise HTTPException(status_code=400, detail=result["error"])
        return result
    
    @api_router.delete("/polls/{poll_id}")
    async def delete_poll_endpoint(
        poll_id: str,
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Delete a poll."""
        user = await get_current_user(request, db, session_token)
        result = await delete_poll(db, poll_id, user["user_id"])
        if "error" in result:
            raise HTTPException(status_code=400, detail=result["error"])
        return result

    # ==================== ANALYTICS ====================
    
    @api_router.post("/analytics/track/view/{post_id}")
    async def track_post_view(
        post_id: str,
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Track a post view."""
        user_id = None
        try:
            user = await get_current_user(request, db, session_token)
            user_id = user.get("user_id")
        except:
            pass
        
        # Get session ID from headers or generate
        session_id = request.headers.get("X-Session-ID", str(uuid.uuid4()))
        
        await track_view(db, post_id, user_id, session_id)
        return {"tracked": True}
    
    @api_router.post("/analytics/track/share/{post_id}")
    async def track_post_share(
        post_id: str,
        platform: str,
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Track a post share."""
        user_id = None
        try:
            user = await get_current_user(request, db, session_token)
            user_id = user.get("user_id")
        except:
            pass
        
        await track_share(db, post_id, platform, user_id)
        return {"tracked": True}
    
    @api_router.get("/analytics/posts/{post_id}")
    async def get_post_analytics_endpoint(
        post_id: str,
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Get analytics for a post (author or admin only)."""
        user = await get_current_user(request, db, session_token)
        
        # Check if user is admin or author of the post
        post = await db.posts.find_one({"post_id": post_id}, {"_id": 0})
        if not post:
            raise HTTPException(status_code=404, detail="Post not found")
        
        if user.get("role") != "admin" and post.get("author_id") != user["user_id"]:
            raise HTTPException(status_code=403, detail="Access denied")
        
        analytics = await get_post_analytics(db, post_id)
        return analytics
    
    @api_router.get("/analytics/author/{author_id}")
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
    
    @api_router.get("/analytics/my")
    async def get_my_analytics(
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Get analytics for current user's posts."""
        user = await get_current_user(request, db, session_token)
        analytics = await get_author_analytics(db, user["user_id"])
        return analytics
    
    @api_router.get("/analytics/admin")
    async def get_admin_analytics_endpoint(
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Get site-wide analytics (admin only)."""
        user = await get_current_user(request, db, session_token)
        await require_admin(user)
        
        analytics = await get_admin_analytics(db)
        return analytics

    # ==================== SOCIAL MEDIA ====================
    
    @api_router.get("/social/platforms")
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
    
    @api_router.post("/social/post/{post_id}")
    async def manual_social_post(
        post_id: str,
        platforms: List[str] = None,
        request: Request = None,
        session_token: Optional[str] = Cookie(None)
    ):
        """Manually post to social media (admin only)."""
        user = await get_current_user(request, db, session_token)
        await require_admin(user)
        
        post = await db.posts.find_one({"post_id": post_id}, {"_id": 0})
        if not post:
            raise HTTPException(status_code=404, detail="Post not found")
        
        if not post.get("is_published"):
            raise HTTPException(status_code=400, detail="Post is not published")
        
        results = await auto_post_to_all(db, post, platforms)
        return {"results": results}
    
    @api_router.get("/social/status/{post_id}")
    async def get_social_post_status(
        post_id: str,
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Get social posting status for a post (admin only)."""
        user = await get_current_user(request, db, session_token)
        await require_admin(user)
        
        status = await get_social_status(db, post_id)
        return {"post_id": post_id, "social_posts": status}

    # ==================== AUTHORS LIST ====================
    
    @api_router.get("/authors")
    async def get_authors():
        """Get list of all authors."""
        authors = await db.users.find(
            {"role": {"$in": ["author", "admin"]}},
            {"_id": 0, "user_id": 1, "name": 1, "picture": 1, "bio": 1, "role": 1}
        ).to_list(length=100)
        
        # Get post counts for each author
        for author in authors:
            author["post_count"] = await db.posts.count_documents({
                "author_id": author["user_id"],
                "is_published": True
            })
        
        return authors

    # ==================== MEMBER DIRECTORY ====================
    
    @api_router.get("/members/directory")
    async def get_member_directory(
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
    
    @api_router.put("/members/directory/settings")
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

    # ==================== SOCIAL MEDIA CREDENTIALS ====================
    
    @api_router.get("/settings/social-credentials")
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
    
    @api_router.put("/settings/social-credentials")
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

    # ==================== STRIPE API KEY ====================
    
    @api_router.get("/settings/stripe")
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
    
    @api_router.put("/settings/stripe")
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
        import os
        os.environ["STRIPE_API_KEY"] = stripe_api_key
        
        is_live = stripe_api_key.startswith("sk_live_")
        
        return {
            "message": f"Stripe {'live' if is_live else 'test'} key updated successfully",
            "updated": True,
            "is_live": is_live
        }

    # ==================== SCHEDULED POSTS ====================
    # Note: /posts/scheduled endpoint is defined in server.py before /posts/{post_id}
    # to ensure proper route matching

    # ==================== AUDIO RANTS (TTS) ====================
    
    @api_router.get("/posts/{post_id}/audio/info")
    async def get_audio_info_endpoint(post_id: str):
        """Get information about audio availability for a post."""
        from tts_service import get_audio_info
        
        info = await get_audio_info(db, post_id)
        return info
    
    @api_router.get("/posts/{post_id}/audio")
    async def get_post_audio(
        post_id: str,
        voice: str = Query("nova", regex="^(alloy|ash|coral|echo|fable|nova|onyx|sage|shimmer)$"),
        speed: float = Query(1.0, ge=0.5, le=2.0)
    ):
        """
        Generate and stream audio for a blog post.
        
        Args:
            post_id: The post ID
            voice: TTS voice (nova, alloy, echo, fable, onyx, shimmer)
            speed: Playback speed (0.5 to 2.0)
        
        Returns:
            Audio stream in MP3 format
        """
        from tts_service import generate_post_audio
        
        audio_bytes = await generate_post_audio(db, post_id, voice=voice, speed=speed)
        
        if not audio_bytes:
            raise HTTPException(status_code=404, detail="Audio not available for this post")
        
        return Response(
            content=audio_bytes,
            media_type="audio/mpeg",
            headers={
                "Content-Disposition": f"inline; filename=\"{post_id}.mp3\"",
                "Cache-Control": "public, max-age=3600"  # Cache for 1 hour
            }
        )
