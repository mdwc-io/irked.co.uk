import uuid
import aiohttp
from datetime import datetime, timezone, timedelta
from fastapi import HTTPException, Request, Cookie
from fastapi.responses import JSONResponse
from typing import Optional
from motor.motor_asyncio import AsyncIOMotorDatabase

# REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH

async def exchange_session_id(session_id: str, db: AsyncIOMotorDatabase):
    """Exchange session_id for user data and create session."""
    try:
        async with aiohttp.ClientSession() as http_session:
            async with http_session.get(
                "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
                headers={"X-Session-ID": session_id}
            ) as response:
                if response.status != 200:
                    raise HTTPException(status_code=401, detail="Invalid session ID")
                
                data = await response.json()
                
                # Get or create user
                user_doc = await db.users.find_one({"email": data["email"]}, {"_id": 0})
                
                if not user_doc:
                    # Create new user
                    user_id = f"user_{uuid.uuid4().hex[:12]}"
                    user_doc = {
                        "user_id": user_id,
                        "email": data["email"],
                        "name": data["name"],
                        "picture": data["picture"],
                        "role": "user",
                        "membership_tier": "free",
                        "stripe_customer_id": None,
                        "created_at": datetime.now(timezone.utc),
                        "updated_at": datetime.now(timezone.utc)
                    }
                    await db.users.insert_one(user_doc)
                else:
                    # Update existing user
                    user_id = user_doc["user_id"]
                    await db.users.update_one(
                        {"user_id": user_id},
                        {"$set": {
                            "name": data["name"],
                            "picture": data["picture"],
                            "updated_at": datetime.now(timezone.utc)
                        }}
                    )
                
                # Create session
                session_token = data["session_token"]
                session_doc = {
                    "user_id": user_id,
                    "session_token": session_token,
                    "expires_at": datetime.now(timezone.utc) + timedelta(days=7),
                    "created_at": datetime.now(timezone.utc)
                }
                await db.user_sessions.insert_one(session_doc)
                
                # Get full user data
                user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
                
                return {
                    "user": user,
                    "session_token": session_token
                }
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Auth error: {str(e)}")


async def get_current_user(
    request: Request,
    db: AsyncIOMotorDatabase,
    session_token: Optional[str] = Cookie(None)
) -> dict:
    """Get current user from session token (cookie or header)."""
    # Try cookie first
    token = session_token
    
    # Fallback to Authorization header
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header.replace("Bearer ", "")
    
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    # Find session
    session_doc = await db.user_sessions.find_one(
        {"session_token": token},
        {"_id": 0}
    )
    
    if not session_doc:
        raise HTTPException(status_code=401, detail="Invalid session")
    
    # Check expiry
    expires_at = session_doc["expires_at"]
    if isinstance(expires_at, str):
        expires_at = datetime.fromisoformat(expires_at)
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    
    if expires_at < datetime.now(timezone.utc):
        await db.user_sessions.delete_one({"session_token": token})
        raise HTTPException(status_code=401, detail="Session expired")
    
    # Get user
    user_doc = await db.users.find_one(
        {"user_id": session_doc["user_id"]},
        {"_id": 0}
    )
    
    if not user_doc:
        raise HTTPException(status_code=404, detail="User not found")
    
    return user_doc


async def require_admin(user: dict):
    """Check if user is admin."""
    if user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return user


def set_session_cookie(response: JSONResponse, session_token: str):
    """Set session cookie with proper security settings."""
    response.set_cookie(
        key="session_token",
        value=session_token,
        httponly=True,
        secure=True,
        samesite="none",
        path="/",
        max_age=7 * 24 * 60 * 60  # 7 days
    )
    return response
