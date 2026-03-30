"""
Audio Rants Service - Text-to-Speech for blog posts using OpenAI TTS
"""
import os
import hashlib
import logging
from datetime import datetime, timezone
from typing import Optional
from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)

# In-memory cache for audio (in production, use Redis or file storage)
audio_cache = {}

# Maximum text length per TTS request
MAX_TEXT_LENGTH = 4096


async def generate_post_audio(
    db,
    post_id: str,
    voice: str = "nova",
    speed: float = 1.0
) -> Optional[bytes]:
    """
    Generate audio for a blog post using OpenAI TTS.
    Returns audio bytes (MP3 format).
    
    Args:
        db: MongoDB database instance
        post_id: The post ID to generate audio for
        voice: TTS voice (alloy, ash, coral, echo, fable, nova, onyx, sage, shimmer)
        speed: Playback speed (0.25 to 4.0)
    
    Returns:
        Audio bytes in MP3 format, or None if generation fails
    """
    from emergentintegrations.llm.openai import OpenAITextToSpeech
    
    # Check cache first
    cache_key = f"{post_id}_{voice}_{speed}"
    if cache_key in audio_cache:
        logger.info(f"Returning cached audio for {post_id}")
        return audio_cache[cache_key]
    
    # Get the post content
    post = await db.posts.find_one({"post_id": post_id}, {"_id": 0})
    if not post:
        logger.error(f"Post {post_id} not found")
        return None
    
    # Check if post is published
    if not post.get("is_published", False):
        logger.error(f"Post {post_id} is not published")
        return None
    
    # Prepare text for TTS
    title = post.get("title", "")
    content = post.get("content", "")
    
    # Clean up content (remove markdown/HTML if present)
    import re
    # Remove HTML tags
    content = re.sub(r'<[^>]+>', '', content)
    # Remove markdown links [text](url) -> text
    content = re.sub(r'\[([^\]]+)\]\([^)]+\)', r'\1', content)
    # Remove markdown formatting
    content = re.sub(r'[*_~`#]+', '', content)
    # Clean up extra whitespace
    content = re.sub(r'\s+', ' ', content).strip()
    
    # Combine title and content
    full_text = f"{title}. {content}"
    
    # Truncate if too long (TTS limit is 4096 chars)
    if len(full_text) > MAX_TEXT_LENGTH:
        full_text = full_text[:MAX_TEXT_LENGTH - 3] + "..."
        logger.warning(f"Post {post_id} truncated to {MAX_TEXT_LENGTH} chars for TTS")
    
    try:
        api_key = os.getenv("EMERGENT_LLM_KEY")
        if not api_key:
            logger.error("EMERGENT_LLM_KEY not configured")
            return None
        
        tts = OpenAITextToSpeech(api_key=api_key)
        
        # Generate speech using tts-1 (faster, good quality for blog posts)
        audio_bytes = await tts.generate_speech(
            text=full_text,
            model="tts-1",
            voice=voice,
            speed=speed,
            response_format="mp3"
        )
        
        # Cache the result
        audio_cache[cache_key] = audio_bytes
        logger.info(f"Generated audio for post {post_id} ({len(audio_bytes)} bytes)")
        
        return audio_bytes
        
    except Exception as e:
        logger.error(f"TTS generation failed for post {post_id}: {e}")
        return None


async def get_audio_info(db, post_id: str) -> dict:
    """
    Get information about whether audio is available for a post.
    
    Returns:
        Dict with audio availability info
    """
    post = await db.posts.find_one({"post_id": post_id}, {"_id": 0, "title": 1, "content": 1, "is_published": 1})
    
    if not post:
        return {"available": False, "reason": "Post not found"}
    
    if not post.get("is_published", False):
        return {"available": False, "reason": "Post not published"}
    
    content = post.get("content", "")
    title = post.get("title", "")
    
    # Estimate duration (average speaking rate: ~150 words per minute)
    word_count = len(f"{title} {content}".split())
    estimated_duration_seconds = int((word_count / 150) * 60)
    
    return {
        "available": True,
        "word_count": word_count,
        "estimated_duration_seconds": estimated_duration_seconds,
        "estimated_duration_display": f"{estimated_duration_seconds // 60}:{estimated_duration_seconds % 60:02d}",
        "voices": ["nova", "alloy", "echo", "fable", "onyx", "shimmer"],
        "default_voice": "nova"
    }


def clear_audio_cache(post_id: str = None):
    """
    Clear audio cache for a specific post or all posts.
    """
    global audio_cache
    
    if post_id:
        # Clear cache entries for this post
        keys_to_remove = [k for k in audio_cache.keys() if k.startswith(f"{post_id}_")]
        for key in keys_to_remove:
            del audio_cache[key]
        logger.info(f"Cleared audio cache for post {post_id}")
    else:
        audio_cache = {}
        logger.info("Cleared all audio cache")
