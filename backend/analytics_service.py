# Analytics Service - Real-time post and author analytics

import os
import logging
from datetime import datetime, timezone, timedelta
from typing import Optional
from motor.motor_asyncio import AsyncIOMotorDatabase

logger = logging.getLogger(__name__)


async def track_view(db: AsyncIOMotorDatabase, post_id: str, user_id: Optional[str] = None, session_id: str = None):
    """Track a post view with deduplication."""
    now = datetime.now(timezone.utc)
    
    # Increment view count on post
    await db.posts.update_one(
        {"post_id": post_id},
        {"$inc": {"view_count": 1}}
    )
    
    # Track detailed view for analytics
    view_doc = {
        "post_id": post_id,
        "user_id": user_id,
        "session_id": session_id,
        "timestamp": now,
        "date": now.strftime("%Y-%m-%d")
    }
    
    # Check for unique view (by user or session in last 24h)
    identifier = user_id or session_id
    if identifier:
        existing = await db.post_views.find_one({
            "post_id": post_id,
            "$or": [{"user_id": identifier}, {"session_id": identifier}],
            "timestamp": {"$gte": now - timedelta(hours=24)}
        })
        
        if not existing:
            await db.post_analytics.update_one(
                {"post_id": post_id},
                {"$inc": {"unique_views": 1}},
                upsert=True
            )
    
    await db.post_views.insert_one(view_doc)


async def track_share(db: AsyncIOMotorDatabase, post_id: str, platform: str, user_id: Optional[str] = None):
    """Track a post share."""
    await db.posts.update_one(
        {"post_id": post_id},
        {"$inc": {"share_count": 1}}
    )
    
    await db.post_shares.insert_one({
        "post_id": post_id,
        "platform": platform,
        "user_id": user_id,
        "timestamp": datetime.now(timezone.utc)
    })


async def get_post_analytics(db: AsyncIOMotorDatabase, post_id: str) -> dict:
    """Get real-time analytics for a single post."""
    post = await db.posts.find_one({"post_id": post_id}, {"_id": 0})
    if not post:
        return None
    
    # Get view counts by day (last 30 days)
    thirty_days_ago = datetime.now(timezone.utc) - timedelta(days=30)
    views_by_day = await db.post_views.aggregate([
        {"$match": {"post_id": post_id, "timestamp": {"$gte": thirty_days_ago}}},
        {"$group": {"_id": "$date", "count": {"$sum": 1}}},
        {"$sort": {"_id": 1}}
    ]).to_list(length=30)
    
    # Get reaction breakdown
    reactions = post.get("reactions", {})
    
    # Get share counts by platform
    shares_by_platform = await db.post_shares.aggregate([
        {"$match": {"post_id": post_id}},
        {"$group": {"_id": "$platform", "count": {"$sum": 1}}}
    ]).to_list(length=10)
    
    return {
        "post_id": post_id,
        "title": post.get("title"),
        "views": post.get("view_count", 0),
        "unique_views": (await db.post_analytics.find_one({"post_id": post_id}) or {}).get("unique_views", 0),
        "likes": post.get("like_count", 0),
        "comments": post.get("comment_count", 0),
        "shares": post.get("share_count", 0),
        "bookmarks": await db.bookmarks.count_documents({"post_id": post_id}),
        "reactions": reactions,
        "views_by_day": [{"date": v["_id"], "views": v["count"]} for v in views_by_day],
        "shares_by_platform": {s["_id"]: s["count"] for s in shares_by_platform}
    }


async def get_author_analytics(db: AsyncIOMotorDatabase, author_id: str) -> dict:
    """Get real-time analytics for an author."""
    # Get all posts by author
    posts = await db.posts.find(
        {"author_id": author_id, "is_published": True},
        {"_id": 0}
    ).to_list(length=1000)
    
    if not posts:
        return {
            "author_id": author_id,
            "total_posts": 0,
            "total_views": 0,
            "total_likes": 0,
            "total_comments": 0,
            "total_shares": 0,
            "top_posts": [],
            "views_by_day": [],
            "engagement_rate": 0
        }
    
    # Aggregate totals
    total_views = sum(p.get("view_count", 0) for p in posts)
    total_likes = sum(p.get("like_count", 0) for p in posts)
    total_comments = sum(p.get("comment_count", 0) for p in posts)
    total_shares = sum(p.get("share_count", 0) for p in posts)
    
    # Get top 5 posts by engagement
    sorted_posts = sorted(posts, key=lambda p: p.get("view_count", 0) + p.get("like_count", 0) * 10, reverse=True)[:5]
    top_posts = [{
        "post_id": p["post_id"],
        "title": p["title"],
        "views": p.get("view_count", 0),
        "likes": p.get("like_count", 0),
        "comments": p.get("comment_count", 0)
    } for p in sorted_posts]
    
    # Get views over last 30 days
    thirty_days_ago = datetime.now(timezone.utc) - timedelta(days=30)
    post_ids = [p["post_id"] for p in posts]
    views_by_day = await db.post_views.aggregate([
        {"$match": {"post_id": {"$in": post_ids}, "timestamp": {"$gte": thirty_days_ago}}},
        {"$group": {"_id": "$date", "count": {"$sum": 1}}},
        {"$sort": {"_id": 1}}
    ]).to_list(length=30)
    
    # Calculate engagement rate
    engagement = total_likes + total_comments + total_shares
    engagement_rate = (engagement / total_views * 100) if total_views > 0 else 0
    
    return {
        "author_id": author_id,
        "total_posts": len(posts),
        "total_views": total_views,
        "total_likes": total_likes,
        "total_comments": total_comments,
        "total_shares": total_shares,
        "top_posts": top_posts,
        "views_by_day": [{"date": v["_id"], "views": v["count"]} for v in views_by_day],
        "engagement_rate": round(engagement_rate, 2)
    }


async def get_admin_analytics(db: AsyncIOMotorDatabase) -> dict:
    """Get site-wide analytics for admin dashboard."""
    now = datetime.now(timezone.utc)
    thirty_days_ago = now - timedelta(days=30)
    seven_days_ago = now - timedelta(days=7)
    
    # Totals
    total_posts = await db.posts.count_documents({"is_published": True})
    total_users = await db.users.count_documents({})
    total_authors = await db.users.count_documents({"role": {"$in": ["author", "admin"]}})
    total_subscribers = await db.newsletter_subscribers.count_documents({"status": "subscribed"})
    
    # Views in last 30 days
    views_30d = await db.post_views.count_documents({"timestamp": {"$gte": thirty_days_ago}})
    views_7d = await db.post_views.count_documents({"timestamp": {"$gte": seven_days_ago}})
    
    # New users in last 30 days
    new_users_30d = await db.users.count_documents({"created_at": {"$gte": thirty_days_ago}})
    
    # Top posts this week
    posts = await db.posts.find(
        {"is_published": True},
        {"_id": 0}
    ).sort("view_count", -1).limit(10).to_list(length=10)
    
    top_posts = [{
        "post_id": p["post_id"],
        "title": p["title"],
        "author_name": p.get("author_name", "Unknown"),
        "views": p.get("view_count", 0),
        "likes": p.get("like_count", 0)
    } for p in posts]
    
    # Views by day
    views_by_day = await db.post_views.aggregate([
        {"$match": {"timestamp": {"$gte": thirty_days_ago}}},
        {"$group": {"_id": "$date", "count": {"$sum": 1}}},
        {"$sort": {"_id": 1}}
    ]).to_list(length=30)
    
    # Pending reviews
    pending_posts = await db.posts.count_documents({"status": "pending_review"})
    pending_applications = await db.author_applications.count_documents({"status": "pending"})
    
    return {
        "overview": {
            "total_posts": total_posts,
            "total_users": total_users,
            "total_authors": total_authors,
            "total_subscribers": total_subscribers,
            "views_30d": views_30d,
            "views_7d": views_7d,
            "new_users_30d": new_users_30d
        },
        "pending": {
            "posts_to_review": pending_posts,
            "author_applications": pending_applications
        },
        "top_posts": top_posts,
        "views_by_day": [{"date": v["_id"], "views": v["count"]} for v in views_by_day]
    }
