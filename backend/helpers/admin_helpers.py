# Admin action helper functions
# Split from payment_admin_endpoints.py for better code organization

from datetime import datetime, timezone
from fastapi import HTTPException
import logging

logger = logging.getLogger(__name__)


async def validate_target_user(db, user_id: str, current_user: dict, action: str):
    """Validate target user exists and operation is allowed."""
    target_user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
    if not target_user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Prevent self-actions for certain operations
    if action in ["suspend", "delete"] and current_user["user_id"] == user_id:
        raise HTTPException(status_code=400, detail=f"Cannot {action} yourself")
    
    # Prevent deleting other admins
    if action == "delete" and target_user.get("role") == "admin":
        raise HTTPException(status_code=400, detail="Cannot delete other administrators")
    
    return target_user


async def update_user_role(db, user_id: str, new_role: str):
    """Update a user's role."""
    if new_role not in ["user", "author", "admin"]:
        raise HTTPException(status_code=400, detail="Invalid role")
    
    await db.users.update_one(
        {"user_id": user_id},
        {"$set": {"role": new_role, "updated_at": datetime.now(timezone.utc)}}
    )


async def toggle_user_suspension(db, user_id: str, is_suspended: bool):
    """Toggle user suspension status and invalidate sessions if suspending."""
    await db.users.update_one(
        {"user_id": user_id},
        {"$set": {"is_suspended": is_suspended, "updated_at": datetime.now(timezone.utc)}}
    )
    
    # Invalidate user sessions if suspending
    if is_suspended:
        await db.user_sessions.delete_many({"user_id": user_id})


async def delete_user_data(db, user_id: str):
    """Delete a user and all their related data."""
    # Delete user and related data
    await db.users.delete_one({"user_id": user_id})
    await db.user_sessions.delete_many({"user_id": user_id})
    await db.bookmarks.delete_many({"user_id": user_id})
    await db.post_likes.delete_many({"user_id": user_id})
    
    # Anonymize comments instead of deleting
    await db.comments.update_many(
        {"author_id": user_id},
        {"$set": {"author_id": "deleted", "author_name": "Deleted User"}}
    )


async def reset_user_password(db, user_id: str, new_password: str):
    """Reset a user's password (JWT users only)."""
    from passlib.context import CryptContext
    pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
    
    # Validate new password
    if len(new_password) < 8:
        raise HTTPException(status_code=400, detail="Password must be at least 8 characters")
    
    # Hash and update password
    hashed_password = pwd_context.hash(new_password)
    
    await db.users.update_one(
        {"user_id": user_id},
        {"$set": {"password_hash": hashed_password, "updated_at": datetime.now(timezone.utc)}}
    )
    
    # Invalidate existing sessions to force re-login
    await db.user_sessions.delete_many({"user_id": user_id})


async def update_user_profile(db, user_id: str, name: str = None, email: str = None):
    """Update a user's name and/or email (for non-Google users)."""
    update_data = {"updated_at": datetime.now(timezone.utc)}
    
    if name is not None:
        update_data["name"] = name
    
    if email is not None:
        # Check if email is already taken by another user
        existing = await db.users.find_one({"email": email, "user_id": {"$ne": user_id}})
        if existing:
            raise HTTPException(status_code=400, detail="Email already in use by another user")
        update_data["email"] = email
    
    await db.users.update_one(
        {"user_id": user_id},
        {"$set": update_data}
    )
    
    return update_data


async def send_notification_safely(send_func, *args, **kwargs):
    """Wrapper to safely send notifications without breaking the main flow."""
    try:
        await send_func(*args, **kwargs)
    except Exception as e:
        logger.error(f"Failed to send notification: {e}")
