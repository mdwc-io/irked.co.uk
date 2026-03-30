from fastapi import FastAPI, APIRouter, HTTPException, Request, Depends, Cookie, Query
from fastapi.responses import JSONResponse, Response
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from datetime import datetime, timezone
import uuid
from typing import Optional, List

from models import (
    LoginCredentials, RegisterCredentials, Post, PostCreate, PostUpdate, UserProfile
)
from auth import (
    exchange_session_id, get_current_user, require_admin, set_session_cookie,
    authenticate_with_password, create_admin_accounts, register_with_password
)
from emergentintegrations.payments.stripe.checkout import (
    StripeCheckout,
    CheckoutSessionResponse,
    CheckoutStatusResponse,
    CheckoutSessionRequest
)
from additional_endpoints import add_additional_endpoints
from payment_admin_endpoints import add_payment_admin_endpoints
from email_service import send_new_post_notification
from routes import (
    create_auth_router, create_posts_router, create_settings_router,
    create_deployment_router, create_email_templates_router,
    create_authors_router, create_polls_router, create_analytics_router,
    create_social_router, create_moderation_router, create_directory_router,
    create_audio_router, DEFAULT_SITE_SETTINGS
)

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Stripe initialization
STRIPE_API_KEY = os.environ.get('STRIPE_API_KEY')

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Payment packages (server-side only)
SUBSCRIPTION_PACKAGES = {
    "supporter": {
        "amount": 3.00,
        "currency": "gbp",
        "tier": "supporter",
        "name": "Supporter Membership"
    },
    "premium": {
        "amount": 7.00,
        "currency": "gbp",
        "tier": "premium",
        "name": "Premium Membership"
    }
}

TIP_PACKAGES = {
    "small": {"amount": 2.00, "currency": "gbp", "name": "Small tip"},
    "medium": {"amount": 5.00, "currency": "gbp", "name": "Medium tip"},
    "large": {"amount": 10.00, "currency": "gbp", "name": "Large tip"}
}

# ==================== AUTHENTICATION ENDPOINTS ====================

@api_router.post("/auth/session")
async def create_session(request: Request, session_id: str):
    """Exchange session_id for session_token after OAuth."""
    result = await exchange_session_id(session_id, db)
    response = JSONResponse(content=result)
    return set_session_cookie(response, result["session_token"])


@api_router.get("/auth/me")
async def get_me(
    request: Request,
    session_token: Optional[str] = Cookie(None)
):
    """Get current user info."""
    user = await get_current_user(request, db, session_token)
    return UserProfile(**user)


@api_router.post("/auth/logout")
async def logout(
    request: Request,
    session_token: Optional[str] = Cookie(None)
):
    """Logout and clear session."""
    user = await get_current_user(request, db, session_token)
    
    # Delete session
    await db.user_sessions.delete_many({"user_id": user["user_id"]})
    
    response = JSONResponse(content={"message": "Logged out successfully"})
    response.delete_cookie("session_token", path="/")
    return response


@api_router.post("/auth/login")
async def login_with_password(credentials: LoginCredentials):
    """Login with email and password."""
    result = await authenticate_with_password(credentials.email, credentials.password, db)
    response = JSONResponse(content=result)
    return set_session_cookie(response, result["session_token"])


@api_router.post("/auth/register")
async def register_with_email(credentials: RegisterCredentials):
    """Register a new user with email and password."""
    result = await register_with_password(credentials.email, credentials.password, credentials.name, db)
    response = JSONResponse(content=result)
    return set_session_cookie(response, result["session_token"])


# ==================== RSS FEED ====================

@api_router.get("/feed/rss", response_class=Response)
async def get_rss_feed():
    """Generate RSS 2.0 feed for published posts."""
    
    # Get site settings
    settings = await db.site_settings.find_one({"settings_id": "main"}, {"_id": 0})
    site_name = settings.get("site_name", "Irked") if settings else "Irked"
    tagline = settings.get("tagline", "Sometimes you just need to vent.") if settings else "Sometimes you just need to vent."
    
    # Get recent published posts
    posts = await db.posts.find(
        {"is_published": True},
        {"_id": 0}
    ).sort("created_at", -1).limit(20).to_list(length=20)
    
    # Build RSS XML
    site_url = os.environ.get("SITE_URL", "https://irked.co.uk")
    now = datetime.now(timezone.utc).strftime("%a, %d %b %Y %H:%M:%S +0000")
    
    items_xml = ""
    for post in posts:
        pub_date = post.get("created_at", datetime.now(timezone.utc))
        if isinstance(pub_date, datetime):
            pub_date = pub_date.strftime("%a, %d %b %Y %H:%M:%S +0000")
        
        # Escape XML special characters
        title = post.get("title", "").replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
        excerpt = post.get("excerpt", "").replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
        category = post.get("category", "").replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
        
        items_xml += f"""
        <item>
            <title>{title}</title>
            <link>{site_url}/post/{post.get("post_id", "")}</link>
            <description>{excerpt}</description>
            <category>{category}</category>
            <pubDate>{pub_date}</pubDate>
            <guid isPermaLink="true">{site_url}/post/{post.get("post_id", "")}</guid>
        </item>"""
    
    rss_xml = f"""<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
    <channel>
        <title>{site_name}</title>
        <link>{site_url}</link>
        <description>{tagline}</description>
        <language>en-gb</language>
        <lastBuildDate>{now}</lastBuildDate>
        <atom:link href="{site_url}/api/feed/rss" rel="self" type="application/rss+xml"/>
        {items_xml}
    </channel>
</rss>"""
    
    return Response(content=rss_xml, media_type="application/rss+xml")


# ==================== POST ENDPOINTS ====================

@api_router.get("/posts/search")
async def search_posts(
    q: str = Query(..., min_length=1),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, le=100)
):
    """Search posts by title, excerpt, or content."""
    search_regex = {"$regex": q, "$options": "i"}
    query = {
        "is_published": True,
        "$or": [
            {"title": search_regex},
            {"excerpt": search_regex},
            {"content": search_regex}
        ]
    }
    
    posts_cursor = db.posts.find(query, {"_id": 0}).sort("created_at", -1).skip(skip).limit(limit)
    posts = await posts_cursor.to_list(length=limit)
    
    return posts


@api_router.get("/posts/trending")
async def get_trending_posts(limit: int = 5):
    """Get trending posts (most liked in last 7 days)."""
    from datetime import timedelta
    week_ago = datetime.now(timezone.utc) - timedelta(days=7)
    
    posts = await db.posts.find(
        {"is_published": True, "created_at": {"$gte": week_ago}},
        {"_id": 0}
    ).sort("like_count", -1).limit(limit).to_list(length=limit)
    
    # If not enough recent posts, get all-time popular
    if len(posts) < limit:
        all_time = await db.posts.find(
            {"is_published": True},
            {"_id": 0}
        ).sort("like_count", -1).limit(limit).to_list(length=limit)
        posts = all_time
    
    return posts


@api_router.get("/posts/rant-of-the-week")
async def get_rant_of_the_week():
    """Get the most engaged post from the past week."""
    from datetime import timedelta
    week_ago = datetime.now(timezone.utc) - timedelta(days=7)
    
    # Score = likes + (comments * 2) + reactions
    pipeline = [
        {"$match": {"is_published": True, "created_at": {"$gte": week_ago}}},
        {"$addFields": {
            "engagement_score": {
                "$add": [
                    {"$ifNull": ["$like_count", 0]},
                    {"$multiply": [{"$ifNull": ["$comment_count", 0]}, 2]},
                    {"$ifNull": ["$reactions.frustrated", 0]},
                    {"$ifNull": ["$reactions.fire", 0]},
                    {"$ifNull": ["$reactions.target", 0]}
                ]
            }
        }},
        {"$sort": {"engagement_score": -1}},
        {"$limit": 1},
        {"$project": {"_id": 0}}
    ]
    
    result = await db.posts.aggregate(pipeline).to_list(length=1)
    
    if not result:
        # Fallback to most liked all-time
        post = await db.posts.find_one(
            {"is_published": True},
            {"_id": 0},
            sort=[("like_count", -1)]
        )
        return post
    
    return result[0]


@api_router.get("/posts/bookmarks/my")
async def get_my_bookmarks(
    request: Request,
    session_token: Optional[str] = Cookie(None)
):
    """Get user's bookmarked posts."""
    user = await get_current_user(request, db, session_token)
    
    bookmarks = await db.bookmarks.find({"user_id": user["user_id"]}, {"_id": 0}).to_list(length=1000)
    post_ids = [b["post_id"] for b in bookmarks]
    
    posts = await db.posts.find({"post_id": {"$in": post_ids}}, {"_id": 0}).to_list(length=1000)
    
    return posts


@api_router.get("/posts")
async def get_posts(
    category: Optional[str] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(20, le=100),
    request: Request = None,
    session_token: Optional[str] = Cookie(None)
):
    """Get all published posts (excludes scheduled posts until their time)."""
    now = datetime.now(timezone.utc)
    
    # Base query: published OR (scheduled AND past scheduled time)
    query = {
        "$or": [
            {"is_published": True},
            {
                "status": "scheduled",
                "scheduled_at": {"$lte": now}
            }
        ]
    }
    
    # Check if user is authenticated and has premium access
    user = None
    try:
        user = await get_current_user(request, db, session_token)
    except Exception:
        pass
    
    # Filter premium content for non-premium users
    if not user or user.get("membership_tier") not in ["supporter", "premium"]:
        query["is_premium"] = False
    
    if category:
        query["category"] = category
    
    posts_cursor = db.posts.find(query, {"_id": 0}).sort("created_at", -1).skip(skip).limit(limit)
    posts = await posts_cursor.to_list(length=limit)
    
    # Auto-publish scheduled posts that are due
    for post in posts:
        if post.get("status") == "scheduled" and not post.get("is_published"):
            await db.posts.update_one(
                {"post_id": post["post_id"]},
                {"$set": {"is_published": True, "status": "published", "published_at": now}}
            )
            post["is_published"] = True
            post["status"] = "published"
    
    return posts


@api_router.get("/posts/{post_id}/related")
async def get_related_posts(post_id: str, limit: int = 3):
    """Get related posts by category."""
    post = await db.posts.find_one({"post_id": post_id}, {"_id": 0})
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    
    # Find posts in same category, excluding current post
    related = await db.posts.find(
        {
            "post_id": {"$ne": post_id},
            "category": post["category"],
            "is_published": True
        },
        {"_id": 0}
    ).sort("like_count", -1).limit(limit).to_list(length=limit)
    
    # If not enough in same category, get random popular posts
    if len(related) < limit:
        existing_ids = [post_id] + [p["post_id"] for p in related]
        more = await db.posts.find(
            {
                "post_id": {"$nin": existing_ids},
                "is_published": True
            },
            {"_id": 0}
        ).sort("like_count", -1).limit(limit - len(related)).to_list(length=limit - len(related))
        related.extend(more)
    
    return related


@api_router.get("/posts/scheduled")
async def get_scheduled_posts(
    request: Request,
    session_token: Optional[str] = Cookie(None)
):
    """Get scheduled posts (admins see all, authors see their own)."""
    user = await get_current_user(request, db, session_token)
    
    if user.get("role") not in ["author", "admin"]:
        raise HTTPException(status_code=403, detail="Access denied")
    
    query = {"status": "scheduled"}
    
    # Non-admins only see their own scheduled posts
    if user.get("role") != "admin":
        query["author_id"] = user["user_id"]
    
    posts = await db.posts.find(query, {"_id": 0}).sort("scheduled_at", 1).to_list(length=100)
    
    return posts


@api_router.get("/posts/{post_id}")
async def get_post(
    post_id: str,
    request: Request,
    session_token: Optional[str] = Cookie(None)
):
    """Get single post with details."""
    post = await db.posts.find_one({"post_id": post_id}, {"_id": 0})
    
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    
    # Check premium access
    if post.get("is_premium"):
        user = await get_current_user(request, db, session_token)
        if user.get("membership_tier") not in ["supporter", "premium"]:
            raise HTTPException(status_code=403, detail="Premium membership required")
    
    # Increment view count
    await db.posts.update_one(
        {"post_id": post_id},
        {"$inc": {"view_count": 1}}
    )
    
    return post


@api_router.post("/posts")
async def create_post(
    post_data: PostCreate,
    request: Request,
    session_token: Optional[str] = Cookie(None),
    notify_subscribers: bool = True
):
    """Create new post (authors and admins only)."""
    user = await get_current_user(request, db, session_token)
    
    # Check if user can create posts
    if user.get("role") not in ["author", "admin"]:
        raise HTTPException(
            status_code=403,
            detail="Only authors and admins can create posts. Apply to become an author!"
        )
    
    # Check post count for non-premium users
    if user.get("membership_tier") == "free" and user.get("role") == "author":
        post_count = await db.posts.count_documents({"author_id": user["user_id"]})
        if post_count >= 5:
            raise HTTPException(
                status_code=403,
                detail="Free tier limited to 5 posts. Upgrade for unlimited posts."
            )
    
    post_id = f"post_{uuid.uuid4().hex[:12]}"
    now = datetime.now(timezone.utc)
    
    # Handle scheduling
    scheduled_at = post_data.scheduled_at
    
    # Admin posts auto-publish (unless scheduled), author posts go to review if submitted
    if user["role"] == "admin":
        if scheduled_at and scheduled_at > now:
            status = "scheduled"
            is_published = False
        else:
            status = "published"
            is_published = True
    elif post_data.submit_for_review:
        status = "pending_review"
        is_published = False
    else:
        status = "draft"
        is_published = False
    
    post_doc = {
        "post_id": post_id,
        "title": post_data.title,
        "excerpt": post_data.excerpt,
        "content": post_data.content,
        "category": post_data.category,
        "author_id": user["user_id"],
        "author_name": user["name"],
        "author_picture": user["picture"],
        "status": status,
        "is_published": is_published,
        "is_premium": post_data.is_premium,
        "scheduled_at": scheduled_at,
        "view_count": 0,
        "like_count": 0,
        "comment_count": 0,
        "share_count": 0,
        "reactions": {"frustrated": 0, "fire": 0, "target": 0},
        "moderation": None,
        "created_at": now,
        "updated_at": now,
        "published_at": now if is_published else None
    }
    
    await db.posts.insert_one(post_doc)
    
    # Run AI moderation for author submissions (not admin)
    if user["role"] != "admin" and post_data.submit_for_review:
        try:
            from moderation_service import auto_moderate_post
            moderation_result = await auto_moderate_post(db, post_id)
            logger.info(f"AI moderation result for {post_id}: {moderation_result.get('auto_action', 'unknown')}")
            
            # If auto-rejected, update the post
            if moderation_result.get("auto_action") == "rejected":
                post_doc["status"] = "rejected"
                post_doc["moderation_notes"] = moderation_result.get("reason", "Flagged by AI moderation")
        except Exception as e:
            logger.error(f"AI moderation failed for {post_id}: {e}")
    
    # Send email notification and social posts if published
    if is_published and notify_subscribers:
        try:
            await send_new_post_notification(db, post_doc)
            logger.info(f"Sent new post notification for: {post_id}")
        except Exception as e:
            logger.error(f"Failed to send post notification: {e}")
        
        # Auto-post to social media
        try:
            from social_service import auto_post_to_all
            await auto_post_to_all(db, post_doc)
        except Exception as e:
            logger.error(f"Social posting failed: {e}")
    
    post_doc.pop("_id", None)
    return post_doc


@api_router.put("/posts/{post_id}")
async def update_post(
    post_id: str,
    post_data: PostUpdate,
    request: Request,
    session_token: Optional[str] = Cookie(None)
):
    """Update post (owner or admin)."""
    user = await get_current_user(request, db, session_token)
    
    post = await db.posts.find_one({"post_id": post_id}, {"_id": 0})
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    
    # Check permission
    if post["author_id"] != user["user_id"] and user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    
    # Update fields
    update_data = {k: v for k, v in post_data.dict(exclude_unset=True).items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc)
    
    # Set published_at if publishing
    if post_data.is_published and not post.get("is_published"):
        update_data["published_at"] = datetime.now(timezone.utc)
    
    await db.posts.update_one(
        {"post_id": post_id},
        {"$set": update_data}
    )
    
    updated_post = await db.posts.find_one({"post_id": post_id}, {"_id": 0})
    return Post(**updated_post)


@api_router.delete("/posts/{post_id}")
async def delete_post(
    post_id: str,
    request: Request,
    session_token: Optional[str] = Cookie(None)
):
    """Delete post (owner or admin)."""
    user = await get_current_user(request, db, session_token)
    
    post = await db.posts.find_one({"post_id": post_id}, {"_id": 0})
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    
    if post["author_id"] != user["user_id"] and user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    
    await db.posts.delete_one({"post_id": post_id})
    await db.comments.delete_many({"post_id": post_id})
    await db.post_likes.delete_many({"post_id": post_id})
    await db.bookmarks.delete_many({"post_id": post_id})
    
    return {"message": "Post deleted successfully"}


@api_router.post("/posts/{post_id}/like")
async def toggle_post_like(
    post_id: str,
    request: Request,
    session_token: Optional[str] = Cookie(None)
):
    """Like/unlike a post."""
    user = await get_current_user(request, db, session_token)
    
    post = await db.posts.find_one({"post_id": post_id}, {"_id": 0})
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    
    existing_like = await db.post_likes.find_one({
        "user_id": user["user_id"],
        "post_id": post_id
    })
    
    if existing_like:
        # Unlike
        await db.post_likes.delete_one({"user_id": user["user_id"], "post_id": post_id})
        await db.posts.update_one({"post_id": post_id}, {"$inc": {"like_count": -1}})
        return {"liked": False, "like_count": post["like_count"] - 1}
    else:
        # Like
        await db.post_likes.insert_one({
            "user_id": user["user_id"],
            "post_id": post_id,
            "created_at": datetime.now(timezone.utc)
        })
        await db.posts.update_one({"post_id": post_id}, {"$inc": {"like_count": 1}})
        return {"liked": True, "like_count": post["like_count"] + 1}


@api_router.post("/posts/{post_id}/bookmark")
async def toggle_bookmark(
    post_id: str,
    request: Request,
    session_token: Optional[str] = Cookie(None)
):
    """Bookmark/unbookmark a post."""
    user = await get_current_user(request, db, session_token)
    
    post = await db.posts.find_one({"post_id": post_id}, {"_id": 0})
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    
    existing_bookmark = await db.bookmarks.find_one({
        "user_id": user["user_id"],
        "post_id": post_id
    })
    
    if existing_bookmark:
        await db.bookmarks.delete_one({"user_id": user["user_id"], "post_id": post_id})
        return {"bookmarked": False}
    else:
        await db.bookmarks.insert_one({
            "user_id": user["user_id"],
            "post_id": post_id,
            "created_at": datetime.now(timezone.utc)
        })
        return {"bookmarked": True}


# Add additional endpoints (comments, users, contact)
add_additional_endpoints(api_router, db, STRIPE_API_KEY, SUBSCRIPTION_PACKAGES, TIP_PACKAGES, logger)

# Add payment and admin endpoints
add_payment_admin_endpoints(api_router, db, STRIPE_API_KEY, SUBSCRIPTION_PACKAGES, TIP_PACKAGES, logger)

# Add modular routes (replacing feature_endpoints)
api_router.include_router(create_deployment_router(db))
api_router.include_router(create_email_templates_router(db))
api_router.include_router(create_authors_router(db))
api_router.include_router(create_polls_router(db))
api_router.include_router(create_analytics_router(db))
api_router.include_router(create_social_router(db))
api_router.include_router(create_moderation_router(db))
api_router.include_router(create_directory_router(db))
api_router.include_router(create_audio_router(db))

# ============================================
# Site Settings Endpoints (keeping inline for now)
# ============================================

@api_router.get("/settings")
async def get_site_settings():
    """Get public site settings."""
    settings = await db.site_settings.find_one({"settings_id": "main"}, {"_id": 0})
    
    if not settings:
        return DEFAULT_SITE_SETTINGS
    
    return settings

@api_router.put("/settings")
async def update_site_settings(
    updates: dict,
    request: Request,
    session_token: Optional[str] = Cookie(None)
):
    """Update site settings (admin only)."""
    user = await get_current_user(request, db, session_token)
    await require_admin(user)
    
    existing = await db.site_settings.find_one({"settings_id": "main"}, {"_id": 0})
    if not existing:
        existing = DEFAULT_SITE_SETTINGS.copy()
    
    allowed_fields = ["site_name", "tagline", "description", "social_links", "stats", "primary_author_email"]
    for key, value in updates.items():
        if key in allowed_fields:
            existing[key] = value
        elif key == "author" and isinstance(value, dict):
            if "author" not in existing:
                existing["author"] = {}
            existing["author"].update(value)
    
    existing["updated_at"] = datetime.now(timezone.utc)
    
    await db.site_settings.update_one(
        {"settings_id": "main"},
        {"$set": existing},
        upsert=True
    )
    
    return existing

@api_router.get("/settings/stats")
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
    os.environ["STRIPE_API_KEY"] = stripe_api_key
    
    is_live = stripe_api_key.startswith("sk_live_")
    
    return {
        "message": f"Stripe {'live' if is_live else 'test'} key updated successfully",
        "updated": True,
        "is_live": is_live
    }

# Include the router in the main app
app.include_router(api_router)

# Get CORS configuration from environment
CORS_ORIGINS = os.environ.get("CORS_ORIGINS", "*")

# Build allowed origins - support comma-separated list or wildcard
if CORS_ORIGINS == "*":
    # Use regex pattern to allow all emergentagent.com subdomains and emergent.host
    app.add_middleware(
        CORSMiddleware,
        allow_credentials=True,
        allow_origin_regex=r"https://.*\.(emergentagent\.com|emergent\.host)|http://localhost:\d+",
        allow_methods=["*"],
        allow_headers=["*"],
    )
else:
    allowed_origins = [origin.strip() for origin in CORS_ORIGINS.split(",")]
    # Always include localhost for development
    if "http://localhost:3000" not in allowed_origins:
        allowed_origins.append("http://localhost:3000")
    app.add_middleware(
        CORSMiddleware,
        allow_credentials=True,
        allow_origins=allowed_origins,
        allow_methods=["*"],
        allow_headers=["*"],
    )

@app.on_event("startup")
async def startup_event():
    """Initialize admin accounts on startup."""
    await create_admin_accounts(db)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
