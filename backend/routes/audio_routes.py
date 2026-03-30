# Audio/TTS routes
from fastapi import APIRouter, HTTPException, Request, Cookie, Query
from fastapi.responses import Response
from typing import Optional
import logging

from auth import get_current_user

logger = logging.getLogger(__name__)


def create_audio_router(db):
    """Create audio/TTS router."""
    
    router = APIRouter(tags=["Audio"])
    
    @router.get("/posts/{post_id}/audio")
    async def get_post_audio(
        post_id: str,
        voice: str = Query("nova", description="Voice: nova, alloy, echo, fable, onyx, shimmer"),
        speed: float = Query(1.0, ge=0.5, le=2.0)
    ):
        """Get audio narration of a post using OpenAI TTS."""
        from tts_service import generate_tts_audio
        
        post = await db.posts.find_one({"post_id": post_id}, {"_id": 0})
        if not post:
            raise HTTPException(status_code=404, detail="Post not found")
        
        # Premium posts require premium membership for audio
        # (For now, allow all - can add check later)
        
        # Generate text to read
        title = post.get("title", "")
        content = post.get("content", "")
        
        # Strip HTML tags from content
        import re
        clean_content = re.sub(r'<[^>]+>', '', content)
        
        text_to_speak = f"{title}. {clean_content}"
        
        # Truncate if too long (TTS has limits)
        max_chars = 4000
        if len(text_to_speak) > max_chars:
            text_to_speak = text_to_speak[:max_chars] + "... Article truncated for audio."
        
        try:
            audio_data = await generate_tts_audio(text_to_speak, voice, speed)
            
            return Response(
                content=audio_data,
                media_type="audio/mpeg",
                headers={
                    "Content-Disposition": f'inline; filename="{post_id}.mp3"',
                    "Cache-Control": "public, max-age=3600"
                }
            )
        except Exception as e:
            logger.error(f"TTS generation failed for post {post_id}: {e}")
            raise HTTPException(status_code=500, detail=f"Audio generation failed: {str(e)}")
    
    @router.get("/posts/{post_id}/audio/info")
    async def get_audio_info(post_id: str):
        """Get audio info for a post without generating it."""
        post = await db.posts.find_one({"post_id": post_id}, {"_id": 0})
        if not post:
            raise HTTPException(status_code=404, detail="Post not found")
        
        # Estimate duration based on word count
        content = post.get("content", "")
        import re
        clean_content = re.sub(r'<[^>]+>', '', content)
        word_count = len(clean_content.split())
        
        # Average speaking rate: ~150 words per minute
        estimated_duration = word_count / 150
        
        return {
            "post_id": post_id,
            "title": post.get("title"),
            "word_count": word_count,
            "estimated_duration_minutes": round(estimated_duration, 1),
            "available_voices": ["nova", "alloy", "echo", "fable", "onyx", "shimmer"],
            "available": True
        }
    
    return router
