import uuid
import secrets
import bcrypt
import aiohttp
from datetime import datetime, timezone, timedelta
from fastapi import HTTPException, Request, Cookie
from fastapi.responses import JSONResponse
from typing import Optional
from motor.motor_asyncio import AsyncIOMotorDatabase

# REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH


def hash_password(password: str) -> str:
    """Hash a password using bcrypt."""
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')


def verify_password(password: str, hashed: str) -> bool:
    """Verify a password against its hash."""
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))


async def authenticate_with_password(email: str, password: str, db: AsyncIOMotorDatabase):
    """Authenticate user with email and password."""
    # Find user by email
    user_doc = await db.users.find_one({"email": email}, {"_id": 0})
    
    if not user_doc:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    # Check if user has a password set
    if not user_doc.get("password_hash"):
        raise HTTPException(status_code=401, detail="Password login not enabled for this account. Use Google sign-in.")
    
    # Verify password
    if not verify_password(password, user_doc["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    # Create session token
    session_token = secrets.token_urlsafe(32)
    session_doc = {
        "user_id": user_doc["user_id"],
        "session_token": session_token,
        "expires_at": datetime.now(timezone.utc) + timedelta(days=7),
        "created_at": datetime.now(timezone.utc)
    }
    await db.user_sessions.insert_one(session_doc)
    
    # Return user without password_hash, convert datetime to ISO string
    user_response = {}
    for k, v in user_doc.items():
        if k == "password_hash":
            continue
        if isinstance(v, datetime):
            user_response[k] = v.isoformat()
        else:
            user_response[k] = v
    
    return {
        "user": user_response,
        "session_token": session_token
    }


async def register_with_password(email: str, password: str, name: str, db: AsyncIOMotorDatabase):
    """Register a new user with email and password."""
    # Check if user already exists
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(status_code=400, detail="An account with this email already exists")
    
    # Validate password strength
    if len(password) < 8:
        raise HTTPException(status_code=400, detail="Password must be at least 8 characters")
    
    # Create user
    user_id = f"user_{uuid.uuid4().hex[:12]}"
    now = datetime.now(timezone.utc)
    
    user_doc = {
        "user_id": user_id,
        "email": email,
        "name": name,
        "picture": f"https://ui-avatars.com/api/?name={name.replace(' ', '+')}&background=B8860B&color=fff",
        "password_hash": hash_password(password),
        "auth_provider": "email",
        "role": "user",
        "membership_tier": "free",
        "stripe_customer_id": None,
        "show_in_directory": True,
        "created_at": now,
        "updated_at": now
    }
    
    await db.users.insert_one(user_doc)
    
    # Create session token
    session_token = secrets.token_urlsafe(32)
    session_doc = {
        "user_id": user_id,
        "session_token": session_token,
        "expires_at": now + timedelta(days=7),
        "created_at": now
    }
    await db.user_sessions.insert_one(session_doc)
    
    # Return user without password_hash and _id, convert datetime to ISO string
    user_response = {}
    for k, v in user_doc.items():
        if k == "password_hash" or k == "_id":
            continue
        if isinstance(v, datetime):
            user_response[k] = v.isoformat()
        else:
            user_response[k] = v
    
    return {
        "user": user_response,
        "session_token": session_token
    }


async def create_admin_accounts(db: AsyncIOMotorDatabase):
    """Create admin accounts if they don't exist."""
    admin_accounts = [
        {
            "email": "dan@irked.co.uk",
            "password": "ThiccBeef1977&",
            "name": "Dan",
            "role": "admin"
        },
        {
            "email": "martin@irked.co.uk", 
            "password": "Cossins114$",
            "name": "Martin",
            "role": "admin"
        }
    ]
    
    for account in admin_accounts:
        existing = await db.users.find_one({"email": account["email"]})
        if not existing:
            user_id = f"admin_{uuid.uuid4().hex[:8]}"
            user_doc = {
                "user_id": user_id,
                "email": account["email"],
                "name": account["name"],
                "picture": f"https://ui-avatars.com/api/?name={account['name']}&background=B8860B&color=fff",
                "password_hash": hash_password(account["password"]),
                "auth_provider": "email",
                "role": account["role"],
                "membership_tier": "premium",
                "stripe_customer_id": None,
                "show_in_directory": True,
                "created_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)
            }
            await db.users.insert_one(user_doc)
            print(f"Created admin account: {account['email']}")
        else:
            # Update existing account to admin with password
            await db.users.update_one(
                {"email": account["email"]},
                {"$set": {
                    "role": "admin",
                    "password_hash": hash_password(account["password"]),
                    "auth_provider": "email",
                    "membership_tier": "premium",
                    "updated_at": datetime.now(timezone.utc)
                }}
            )
            print(f"Updated admin account: {account['email']}")
    
    # Migrate existing users to have auth_provider field
    await db.users.update_many(
        {"auth_provider": {"$exists": False}},
        {"$set": {"auth_provider": "email"}}
    )
    print("Migration: Added auth_provider field to existing users")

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
                        "auth_provider": "google",
                        "role": "user",
                        "membership_tier": "free",
                        "stripe_customer_id": None,
                        "show_in_directory": True,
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
                            "auth_provider": "google",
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
