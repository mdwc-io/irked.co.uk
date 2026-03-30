# Polls routes
from fastapi import APIRouter, HTTPException, Request, Cookie, Query
from datetime import datetime, timezone
from typing import Optional
import logging

from auth import get_current_user, require_admin
from models import PollCreate, PollVote

logger = logging.getLogger(__name__)


def create_polls_router(db):
    """Create polls router."""
    
    from polls_service import (
        create_poll, get_poll, get_polls, get_poll_by_post,
        vote, close_poll, delete_poll
    )
    
    router = APIRouter(tags=["Polls"])
    
    @router.post("/polls")
    async def create_new_poll(
        poll_data: PollCreate,
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Create a new poll (authors and admins only)."""
        user = await get_current_user(request, db, session_token)
        
        if user.get("role") not in ["author", "admin"]:
            raise HTTPException(status_code=403, detail="Only authors and admins can create polls")
        
        poll = await create_poll(
            db,
            title=poll_data.title,
            options=poll_data.options,
            poll_type=poll_data.poll_type,
            created_by=user["user_id"],
            description=poll_data.description,
            is_standalone=poll_data.is_standalone,
            post_id=poll_data.post_id,
            ends_at=poll_data.ends_at
        )
        
        return poll
    
    @router.get("/polls")
    async def list_polls(
        standalone_only: bool = True,
        active_only: bool = True,
        skip: int = 0,
        limit: int = 20
    ):
        """Get all standalone polls."""
        polls = await get_polls(db, standalone_only, active_only, limit, skip)
        return polls
    
    @router.get("/polls/{poll_id}")
    async def get_single_poll(
        poll_id: str,
        request: Request = None,
        session_token: Optional[str] = Cookie(None)
    ):
        """Get a single poll with vote status."""
        user_id = None
        try:
            user = await get_current_user(request, db, session_token)
            user_id = user.get("user_id")
        except Exception:
            pass
        
        poll = await get_poll(db, poll_id, user_id)
        if not poll:
            raise HTTPException(status_code=404, detail="Poll not found")
        return poll
    
    @router.get("/posts/{post_id}/poll")
    async def get_post_poll(
        post_id: str,
        request: Request = None,
        session_token: Optional[str] = Cookie(None)
    ):
        """Get poll embedded in a post."""
        user_id = None
        try:
            user = await get_current_user(request, db, session_token)
            user_id = user.get("user_id")
        except Exception:
            pass
        
        poll = await get_poll_by_post(db, post_id, user_id)
        return poll
    
    @router.post("/polls/{poll_id}/vote")
    async def vote_on_poll(
        poll_id: str,
        vote_data: PollVote,
        request: Request = None,
        session_token: Optional[str] = Cookie(None)
    ):
        """Vote on a poll (registered users only)."""
        user = await get_current_user(request, db, session_token)
        
        result = await vote(db, poll_id, user["user_id"], vote_data.option_ids)
        if "error" in result:
            raise HTTPException(status_code=400, detail=result["error"])
        return result
    
    @router.post("/polls/{poll_id}/close")
    async def close_poll_endpoint(
        poll_id: str,
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Close a poll."""
        user = await get_current_user(request, db, session_token)
        result = await close_poll(db, poll_id, user["user_id"])
        if "error" in result:
            raise HTTPException(status_code=400, detail=result["error"])
        return result
    
    @router.delete("/polls/{poll_id}")
    async def delete_poll_endpoint(
        poll_id: str,
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Delete a poll."""
        user = await get_current_user(request, db, session_token)
        result = await delete_poll(db, poll_id, user["user_id"])
        if "error" in result:
            raise HTTPException(status_code=400, detail=result["error"])
        return result
    
    return router
