# Additional endpoints for comments, payments, and admin functions
# To be imported in server.py

from fastapi import APIRouter, HTTPException, Request, Cookie
from datetime import datetime, timezone
import uuid
from typing import Optional
from models import *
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
