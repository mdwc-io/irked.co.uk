# Authentication routes
from fastapi import APIRouter, HTTPException, Request, Cookie
from datetime import datetime, timezone
from typing import Optional
import logging

from auth import (
    exchange_session_id, get_current_user, require_admin, set_session_cookie,
    authenticate_with_password, register_with_password
)
from models import LoginCredentials, RegisterCredentials, UserProfile

logger = logging.getLogger(__name__)


def create_auth_router(db):
    """Create authentication router with database dependency."""
    
    router = APIRouter(prefix="/auth", tags=["Authentication"])
    
    @router.post("/session")
    async def create_session(request: Request, session_id: str):
        """Exchange session_id for session_token after OAuth."""
        result = await exchange_session_id(session_id, db)
        
        if "error" in result:
            raise HTTPException(status_code=400, detail=result["error"])
        
        response = JSONResponse(content=result)
        set_session_cookie(response, result["session_token"])
        return response
    
    @router.get("/me")
    async def get_current_user_profile(
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ) -> UserProfile:
        """Get current authenticated user."""
        user = await get_current_user(request, db, session_token)
        return UserProfile(**user)
    
    @router.post("/login")
    async def login(
        credentials: LoginCredentials,
        request: Request
    ):
        """Login with email and password."""
        result = await authenticate_with_password(
            credentials.email,
            credentials.password,
            db
        )
        
        if "error" in result:
            raise HTTPException(status_code=401, detail=result["error"])
        
        from fastapi.responses import JSONResponse
        response = JSONResponse(content=result)
        set_session_cookie(response, result["session_token"])
        return response
    
    @router.post("/register")
    async def register(
        credentials: RegisterCredentials,
        request: Request
    ):
        """Register a new user with email and password."""
        result = await register_with_password(
            credentials.email,
            credentials.password,
            credentials.name,
            db
        )
        
        if "error" in result:
            raise HTTPException(status_code=400, detail=result["error"])
        
        from fastapi.responses import JSONResponse
        response = JSONResponse(content=result)
        set_session_cookie(response, result["session_token"])
        return response
    
    @router.post("/logout")
    async def logout(
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Logout current user."""
        if session_token:
            await db.user_sessions.delete_one({"session_token": session_token})
        
        from fastapi.responses import JSONResponse
        response = JSONResponse(content={"message": "Logged out successfully"})
        response.delete_cookie("session_token")
        return response
    
    return router


# Import JSONResponse at module level for use in routes
from fastapi.responses import JSONResponse
