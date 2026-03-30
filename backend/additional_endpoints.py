# Additional endpoints for comments, payments, and admin functions
# To be imported in server.py

from fastapi import APIRouter, HTTPException, Request, Cookie
from datetime import datetime, timezone
import uuid
from typing import Optional
from models import Comment, CommentCreate, CommentUpdate, ContactSubmission, UserProfile
from auth import get_current_user, require_admin
from emergentintegrations.payments.stripe.checkout import (
    StripeCheckout,
    CheckoutSessionRequest
)
import os

# This will be added to server.py
def add_additional_endpoints(api_router, db, STRIPE_API_KEY, SUBSCRIPTION_PACKAGES, TIP_PACKAGES, logger):
    
    # ==================== COMMENT ENDPOINTS ====================
    
    @api_router.get("/posts/{post_id}/comments")
    async def get_comments(post_id: str):
        """Get all comments for a post."""
        comments = await db.comments.find(
            {"post_id": post_id},
            {"_id": 0}
        ).sort("created_at", 1).to_list(length=1000)
        
        return comments
    
    
    @api_router.post("/posts/{post_id}/comments")
    async def create_comment(
        post_id: str,
        comment_data: CommentCreate,
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Create a comment."""
        user = await get_current_user(request, db, session_token)
        
        post = await db.posts.find_one({"post_id": post_id}, {"_id": 0})
        if not post:
            raise HTTPException(status_code=404, detail="Post not found")
        
        comment_id = f"comment_{uuid.uuid4().hex[:12]}"
        now = datetime.now(timezone.utc)
        
        comment_doc = {
            "comment_id": comment_id,
            "post_id": post_id,
            "user_id": user["user_id"],
            "user_name": user["name"],
            "user_picture": user["picture"],
            "content": comment_data.content,
            "parent_comment_id": comment_data.parent_comment_id,
            "like_count": 0,
            "created_at": now,
            "updated_at": now
        }
        
        await db.comments.insert_one(comment_doc)
        
        return Comment(**comment_doc)
    
    
    @api_router.put("/comments/{comment_id}")
    async def update_comment(
        comment_id: str,
        comment_data: CommentUpdate,
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Update a comment."""
        user = await get_current_user(request, db, session_token)
        
        comment = await db.comments.find_one({"comment_id": comment_id}, {"_id": 0})
        if not comment:
            raise HTTPException(status_code=404, detail="Comment not found")
        
        if comment["user_id"] != user["user_id"]:
            raise HTTPException(status_code=403, detail="Not authorized")
        
        await db.comments.update_one(
            {"comment_id": comment_id},
            {"$set": {
                "content": comment_data.content,
                "updated_at": datetime.now(timezone.utc)
            }}
        )
        
        updated_comment = await db.comments.find_one({"comment_id": comment_id}, {"_id": 0})
        return Comment(**updated_comment)
    
    
    @api_router.delete("/comments/{comment_id}")
    async def delete_comment(
        comment_id: str,
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Delete a comment."""
        user = await get_current_user(request, db, session_token)
        
        comment = await db.comments.find_one({"comment_id": comment_id}, {"_id": 0})
        if not comment:
            raise HTTPException(status_code=404, detail="Comment not found")
        
        if comment["user_id"] != user["user_id"] and user["role"] != "admin":
            raise HTTPException(status_code=403, detail="Not authorized")
        
        await db.comments.delete_one({"comment_id": comment_id})
        await db.comment_likes.delete_many({"comment_id": comment_id})
        
        return {"message": "Comment deleted successfully"}
    
    
    @api_router.post("/comments/{comment_id}/like")
    async def toggle_comment_like(
        comment_id: str,
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Like/unlike a comment."""
        user = await get_current_user(request, db, session_token)
        
        comment = await db.comments.find_one({"comment_id": comment_id}, {"_id": 0})
        if not comment:
            raise HTTPException(status_code=404, detail="Comment not found")
        
        existing_like = await db.comment_likes.find_one({
            "user_id": user["user_id"],
            "comment_id": comment_id
        })
        
        if existing_like:
            await db.comment_likes.delete_one({"user_id": user["user_id"], "comment_id": comment_id})
            await db.comments.update_one({"comment_id": comment_id}, {"$inc": {"like_count": -1}})
            return {"liked": False, "like_count": comment["like_count"] - 1}
        else:
            await db.comment_likes.insert_one({
                "user_id": user["user_id"],
                "comment_id": comment_id,
                "created_at": datetime.now(timezone.utc)
            })
            await db.comments.update_one({"comment_id": comment_id}, {"$inc": {"like_count": 1}})
            return {"liked": True, "like_count": comment["like_count"] + 1}
    
    
    # ==================== CONTACT ENDPOINTS ====================
    
    @api_router.post("/contact")
    async def submit_contact_form(contact_data: ContactSubmission):
        """Submit contact form."""
        submission_id = f"contact_{uuid.uuid4().hex[:12]}"
        
        submission_doc = {
            "submission_id": submission_id,
            "name": contact_data.name,
            "email": contact_data.email,
            "message": contact_data.message,
            "status": "new",
            "created_at": datetime.now(timezone.utc)
        }
        
        await db.contact_submissions.insert_one(submission_doc)
        
        return {"message": "Thank you for your message. We'll get back to you soon!"}
    
    
    @api_router.get("/contact/submissions")
    async def get_contact_submissions(
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Get all contact submissions (admin only)."""
        user = await get_current_user(request, db, session_token)
        await require_admin(user)
        
        submissions = await db.contact_submissions.find(
            {},
            {"_id": 0}
        ).sort("created_at", -1).to_list(length=1000)
        
        return submissions
    
    
    # ==================== USER ENDPOINTS ====================
    
    @api_router.get("/users/{user_id}")
    async def get_user_profile(user_id: str):
        """Get user profile."""
        user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        
        return UserProfile(**user)
    
    
    @api_router.get("/users/{user_id}/posts")
    async def get_user_posts(user_id: str, skip: int = 0, limit: int = 20):
        """Get user's posts."""
        posts = await db.posts.find(
            {"author_id": user_id, "is_published": True},
            {"_id": 0}
        ).sort("created_at", -1).skip(skip).limit(limit).to_list(length=limit)
        
        return posts
    
    
    @api_router.put("/users/me")
    async def update_profile(
        name: Optional[str] = None,
        picture: Optional[str] = None,
        request: Request = None,
        session_token: Optional[str] = Cookie(None)
    ):
        """Update own profile."""
        user = await get_current_user(request, db, session_token)
        
        update_data = {}
        if name:
            update_data["name"] = name
        if picture:
            update_data["picture"] = picture
        
        if update_data:
            update_data["updated_at"] = datetime.now(timezone.utc)
            await db.users.update_one(
                {"user_id": user["user_id"]},
                {"$set": update_data}
            )
        
        updated_user = await db.users.find_one({"user_id": user["user_id"]}, {"_id": 0})
        return UserProfile(**updated_user)

    # ==================== NEWSLETTER ENDPOINTS ====================
    
    @api_router.post("/newsletter/subscribe")
    async def subscribe_newsletter(email: str, name: Optional[str] = None):
        """Subscribe to newsletter."""
        # Check if already subscribed
        existing = await db.newsletter_subscribers.find_one({"email": email.lower()})
        if existing:
            if existing.get("status") == "unsubscribed":
                # Resubscribe
                await db.newsletter_subscribers.update_one(
                    {"email": email.lower()},
                    {"$set": {"status": "subscribed", "updated_at": datetime.now(timezone.utc)}}
                )
                return {"message": "Welcome back! You've been resubscribed."}
            return {"message": "You're already subscribed!"}
        
        subscriber_doc = {
            "subscriber_id": f"sub_{uuid.uuid4().hex[:12]}",
            "email": email.lower(),
            "name": name,
            "status": "subscribed",
            "created_at": datetime.now(timezone.utc),
            "updated_at": datetime.now(timezone.utc)
        }
        
        await db.newsletter_subscribers.insert_one(subscriber_doc)
        return {"message": "Thanks for subscribing! You'll receive our latest posts."}
    
    @api_router.post("/newsletter/unsubscribe")
    async def unsubscribe_newsletter(email: str):
        """Unsubscribe from newsletter."""
        result = await db.newsletter_subscribers.update_one(
            {"email": email.lower()},
            {"$set": {"status": "unsubscribed", "updated_at": datetime.now(timezone.utc)}}
        )
        if result.modified_count == 0:
            raise HTTPException(status_code=404, detail="Email not found")
        return {"message": "You've been unsubscribed successfully."}
    
    @api_router.get("/newsletter/subscribers")
    async def get_newsletter_subscribers(
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Get all newsletter subscribers (admin only)."""
        user = await get_current_user(request, db, session_token)
        await require_admin(user)
        
        subscribers = await db.newsletter_subscribers.find(
            {"status": "subscribed"},
            {"_id": 0}
        ).sort("created_at", -1).to_list(length=10000)
        
        return subscribers
    
    @api_router.post("/newsletter/send-notification/{post_id}")
    async def send_post_notification(
        post_id: str,
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Manually send post notification to all subscribers (admin only)."""
        from email_service import send_new_post_notification
        
        user = await get_current_user(request, db, session_token)
        await require_admin(user)
        
        post = await db.posts.find_one({"post_id": post_id}, {"_id": 0})
        if not post:
            raise HTTPException(status_code=404, detail="Post not found")
        
        if not post.get("is_published"):
            raise HTTPException(status_code=400, detail="Post is not published")
        
        result = await send_new_post_notification(db, post)
        return {
            "message": f"Notification sent to {result['sent']} subscribers",
            "details": result
        }

    # ==================== POST REACTIONS ====================
    
    @api_router.post("/posts/{post_id}/react")
    async def add_reaction(
        post_id: str,
        reaction_type: str,
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Add/toggle a reaction to a post (frustrated, fire, target)."""
        user = await get_current_user(request, db, session_token)
        
        valid_reactions = ["frustrated", "fire", "target"]  # 😤 🔥 🎯
        if reaction_type not in valid_reactions:
            raise HTTPException(status_code=400, detail=f"Invalid reaction. Use: {valid_reactions}")
        
        post = await db.posts.find_one({"post_id": post_id}, {"_id": 0})
        if not post:
            raise HTTPException(status_code=404, detail="Post not found")
        
        # Check if user already reacted with this type
        existing = await db.post_reactions.find_one({
            "user_id": user["user_id"],
            "post_id": post_id,
            "reaction_type": reaction_type
        })
        
        if existing:
            # Remove reaction
            await db.post_reactions.delete_one({
                "user_id": user["user_id"],
                "post_id": post_id,
                "reaction_type": reaction_type
            })
            await db.posts.update_one(
                {"post_id": post_id},
                {"$inc": {f"reactions.{reaction_type}": -1}}
            )
            added = False
        else:
            # Add reaction
            await db.post_reactions.insert_one({
                "user_id": user["user_id"],
                "post_id": post_id,
                "reaction_type": reaction_type,
                "created_at": datetime.now(timezone.utc)
            })
            await db.posts.update_one(
                {"post_id": post_id},
                {"$inc": {f"reactions.{reaction_type}": 1}}
            )
            added = True
        
        # Get updated reaction counts
        updated_post = await db.posts.find_one({"post_id": post_id}, {"_id": 0})
        reactions = updated_post.get("reactions", {})
        
        return {
            "added": added,
            "reaction_type": reaction_type,
            "reactions": {
                "frustrated": reactions.get("frustrated", 0),
                "fire": reactions.get("fire", 0),
                "target": reactions.get("target", 0)
            }
        }
    
    @api_router.get("/posts/{post_id}/reactions")
    async def get_post_reactions(post_id: str):
        """Get reaction counts for a post."""
        post = await db.posts.find_one({"post_id": post_id}, {"_id": 0})
        if not post:
            raise HTTPException(status_code=404, detail="Post not found")
        
        reactions = post.get("reactions", {})
        return {
            "frustrated": reactions.get("frustrated", 0),
            "fire": reactions.get("fire", 0),
            "target": reactions.get("target", 0)
        }
    
    @api_router.get("/posts/{post_id}/my-reactions")
    async def get_my_reactions(
        post_id: str,
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Get current user's reactions on a post."""
        user = await get_current_user(request, db, session_token)
        
        reactions = await db.post_reactions.find(
            {"user_id": user["user_id"], "post_id": post_id},
            {"_id": 0}
        ).to_list(length=10)
        
        return [r["reaction_type"] for r in reactions]
