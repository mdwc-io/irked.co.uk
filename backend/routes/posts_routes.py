# Posts routes
from fastapi import APIRouter, HTTPException, Request, Cookie, Query
from datetime import datetime, timezone
from typing import Optional, List
import uuid
import logging

from auth import get_current_user, require_admin
from models import PostCreate, PostUpdate, Post

logger = logging.getLogger(__name__)


def create_posts_router(db, send_new_post_notification):
    """Create posts router with database dependency."""
    
    router = APIRouter(prefix="/posts", tags=["Posts"])
    
    @router.get("")
    async def get_posts(
        category: Optional[str] = None,
        skip: int = Query(0, ge=0),
        limit: int = Query(20, ge=1, le=100),
        status: Optional[str] = None,
        request: Request = None,
        session_token: Optional[str] = Cookie(None)
    ):
        """Get published posts with optional filtering."""
        query = {"is_published": True}
        
        # Admin can filter by status
        if status:
            try:
                user = await get_current_user(request, db, session_token)
                if user.get("role") == "admin":
                    query = {"status": status} if status != "all" else {}
            except Exception:
                pass
        
        if category:
            query["category"] = category
        
        cursor = db.posts.find(query, {"_id": 0}).sort("created_at", -1).skip(skip).limit(limit)
        posts = await cursor.to_list(length=limit)
        
        return posts
    
    @router.get("/trending")
    async def get_trending_posts(limit: int = Query(5, ge=1, le=20)):
        """Get trending posts based on engagement."""
        pipeline = [
            {"$match": {"is_published": True}},
            {"$addFields": {
                "engagement_score": {
                    "$add": [
                        {"$multiply": ["$view_count", 1]},
                        {"$multiply": ["$like_count", 5]},
                        {"$multiply": ["$comment_count", 10]},
                        {"$multiply": ["$share_count", 15]}
                    ]
                }
            }},
            {"$sort": {"engagement_score": -1}},
            {"$limit": limit},
            {"$project": {"_id": 0}}
        ]
        
        posts = await db.posts.aggregate(pipeline).to_list(length=limit)
        return posts
    
    @router.get("/featured")
    async def get_featured_post():
        """Get the featured 'Rant of the Week'."""
        # Get the most engaged post from last 7 days
        from datetime import timedelta
        week_ago = datetime.now(timezone.utc) - timedelta(days=7)
        
        pipeline = [
            {"$match": {"is_published": True, "created_at": {"$gte": week_ago}}},
            {"$addFields": {
                "engagement_score": {
                    "$add": [
                        {"$multiply": ["$view_count", 1]},
                        {"$multiply": ["$like_count", 5]},
                        {"$multiply": ["$comment_count", 10]}
                    ]
                }
            }},
            {"$sort": {"engagement_score": -1}},
            {"$limit": 1},
            {"$project": {"_id": 0}}
        ]
        
        posts = await db.posts.aggregate(pipeline).to_list(length=1)
        return posts[0] if posts else None
    
    @router.get("/{post_id}")
    async def get_post(
        post_id: str,
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Get a single post by ID."""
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
    
    @router.post("")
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
                    await db.posts.update_one(
                        {"post_id": post_id},
                        {"$set": {"status": "rejected"}}
                    )
            except Exception as e:
                logger.error(f"AI moderation failed for {post_id}: {e}")
        
        # Notify subscribers if published
        if is_published and notify_subscribers:
            try:
                result = await send_new_post_notification(db, post_doc)
                logger.info(f"Newsletter notifications: {result}")
            except Exception as e:
                logger.error(f"Failed to send notifications: {e}")
        
        # Return without _id
        post_doc.pop("_id", None)
        return Post(**post_doc)
    
    @router.put("/{post_id}")
    async def update_post(
        post_id: str,
        post_data: PostUpdate,
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Update an existing post."""
        user = await get_current_user(request, db, session_token)
        
        post = await db.posts.find_one({"post_id": post_id}, {"_id": 0})
        if not post:
            raise HTTPException(status_code=404, detail="Post not found")
        
        # Check permissions
        if post["author_id"] != user["user_id"] and user.get("role") != "admin":
            raise HTTPException(status_code=403, detail="Not authorized to edit this post")
        
        update_data = {k: v for k, v in post_data.dict().items() if v is not None}
        update_data["updated_at"] = datetime.now(timezone.utc)
        
        await db.posts.update_one(
            {"post_id": post_id},
            {"$set": update_data}
        )
        
        updated_post = await db.posts.find_one({"post_id": post_id}, {"_id": 0})
        return Post(**updated_post)
    
    @router.delete("/{post_id}")
    async def delete_post(
        post_id: str,
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Delete a post."""
        user = await get_current_user(request, db, session_token)
        
        post = await db.posts.find_one({"post_id": post_id}, {"_id": 0})
        if not post:
            raise HTTPException(status_code=404, detail="Post not found")
        
        # Check permissions
        if post["author_id"] != user["user_id"] and user.get("role") != "admin":
            raise HTTPException(status_code=403, detail="Not authorized to delete this post")
        
        await db.posts.delete_one({"post_id": post_id})
        
        # Also delete related comments
        await db.comments.delete_many({"post_id": post_id})
        
        return {"message": "Post deleted successfully"}
    
    @router.post("/{post_id}/like")
    async def toggle_like(
        post_id: str,
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Toggle like on a post."""
        user = await get_current_user(request, db, session_token)
        
        existing_like = await db.post_likes.find_one({
            "post_id": post_id,
            "user_id": user["user_id"]
        })
        
        if existing_like:
            await db.post_likes.delete_one({"_id": existing_like["_id"]})
            await db.posts.update_one({"post_id": post_id}, {"$inc": {"like_count": -1}})
            liked = False
        else:
            await db.post_likes.insert_one({
                "post_id": post_id,
                "user_id": user["user_id"],
                "created_at": datetime.now(timezone.utc)
            })
            await db.posts.update_one({"post_id": post_id}, {"$inc": {"like_count": 1}})
            liked = True
        
        post = await db.posts.find_one({"post_id": post_id}, {"_id": 0, "like_count": 1})
        return {"liked": liked, "like_count": post.get("like_count", 0)}
    
    @router.get("/{post_id}/liked")
    async def check_liked(
        post_id: str,
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Check if user has liked a post."""
        try:
            user = await get_current_user(request, db, session_token)
            existing = await db.post_likes.find_one({
                "post_id": post_id,
                "user_id": user["user_id"]
            })
            return {"liked": existing is not None}
        except Exception:
            return {"liked": False}
    
    @router.post("/{post_id}/react")
    async def add_reaction(
        post_id: str,
        reaction_type: str,
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Add a reaction to a post."""
        if reaction_type not in ["frustrated", "fire", "target"]:
            raise HTTPException(status_code=400, detail="Invalid reaction type")
        
        user = await get_current_user(request, db, session_token)
        
        # Check if user already reacted
        existing = await db.post_reactions.find_one({
            "post_id": post_id,
            "user_id": user["user_id"]
        })
        
        if existing:
            # Remove old reaction
            old_type = existing.get("reaction_type")
            await db.posts.update_one(
                {"post_id": post_id},
                {"$inc": {f"reactions.{old_type}": -1}}
            )
            await db.post_reactions.delete_one({"_id": existing["_id"]})
        
        # Add new reaction
        await db.post_reactions.insert_one({
            "post_id": post_id,
            "user_id": user["user_id"],
            "reaction_type": reaction_type,
            "created_at": datetime.now(timezone.utc)
        })
        
        await db.posts.update_one(
            {"post_id": post_id},
            {"$inc": {f"reactions.{reaction_type}": 1}}
        )
        
        post = await db.posts.find_one({"post_id": post_id}, {"_id": 0, "reactions": 1})
        return {"reactions": post.get("reactions", {}), "user_reaction": reaction_type}
    
    @router.get("/{post_id}/reaction")
    async def get_user_reaction(
        post_id: str,
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Get user's reaction on a post."""
        try:
            user = await get_current_user(request, db, session_token)
            existing = await db.post_reactions.find_one({
                "post_id": post_id,
                "user_id": user["user_id"]
            })
            return {"reaction": existing.get("reaction_type") if existing else None}
        except Exception:
            return {"reaction": None}
    
    @router.post("/{post_id}/share")
    async def record_share(
        post_id: str,
        platform: str,
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Record a share action."""
        await db.posts.update_one({"post_id": post_id}, {"$inc": {"share_count": 1}})
        
        # Log share analytics
        try:
            user = await get_current_user(request, db, session_token)
            user_id = user["user_id"]
        except Exception:
            user_id = None
        
        await db.share_analytics.insert_one({
            "post_id": post_id,
            "platform": platform,
            "user_id": user_id,
            "created_at": datetime.now(timezone.utc)
        })
        
        return {"message": "Share recorded"}
    
    @router.get("/{post_id}/related")
    async def get_related_posts(post_id: str, limit: int = 3):
        """Get related posts based on category."""
        post = await db.posts.find_one({"post_id": post_id}, {"_id": 0, "category": 1})
        if not post:
            return []
        
        related = await db.posts.find(
            {"category": post["category"], "post_id": {"$ne": post_id}, "is_published": True},
            {"_id": 0}
        ).sort("created_at", -1).limit(limit).to_list(length=limit)
        
        return related
    
    return router
