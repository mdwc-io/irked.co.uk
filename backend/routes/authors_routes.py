# Author Applications routes
from fastapi import APIRouter, HTTPException, Request, Cookie
from datetime import datetime, timezone
from typing import Optional
import uuid
import logging

from auth import get_current_user, require_admin
from models import AuthorApplicationCreate

logger = logging.getLogger(__name__)


def create_authors_router(db):
    """Create author applications router."""
    
    router = APIRouter(tags=["Authors"])
    
    @router.post("/authors/apply")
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
    
    @router.get("/authors/applications")
    async def get_author_applications(
        status: Optional[str] = None,
        request: Request = None,
        session_token: Optional[str] = Cookie(None)
    ):
        """Get author applications (admin only)."""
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
    
    @router.get("/authors/my-application")
    async def get_my_application(
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Get current user's author application status."""
        user = await get_current_user(request, db, session_token)
        
        application = await db.author_applications.find_one(
            {"user_id": user["user_id"]},
            {"_id": 0}
        )
        
        return application
    
    @router.post("/authors/applications/{application_id}/review")
    async def review_application(
        application_id: str,
        action: str,
        notes: Optional[str] = None,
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
        
        now = datetime.now(timezone.utc)
        new_status = "approved" if action == "approve" else "rejected"
        
        await db.author_applications.update_one(
            {"application_id": application_id},
            {"$set": {
                "status": new_status,
                "admin_notes": notes,
                "reviewed_at": now,
                "reviewed_by": user["user_id"]
            }}
        )
        
        # If approved, update user role
        if action == "approve":
            await db.users.update_one(
                {"user_id": application["user_id"]},
                {"$set": {"role": "author", "updated_at": now}}
            )
        
        return {"message": f"Application {new_status}", "status": new_status}
    
    @router.get("/authors")
    async def get_all_authors():
        """Get all authors (public endpoint for author listing)."""
        authors = await db.users.find(
            {"role": {"$in": ["author", "admin"]}},
            {"_id": 0, "user_id": 1, "name": 1, "picture": 1, "bio": 1, "role": 1}
        ).to_list(length=100)
        
        return authors
    
    return router
