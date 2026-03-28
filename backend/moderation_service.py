# AI Content Moderation Service
# Uses LLM to analyze content for inappropriate material, spam, hate speech

import os
import json
import logging
from datetime import datetime, timezone
from typing import Optional, Dict, List
from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)

# Categories for moderation
MODERATION_CATEGORIES = [
    "hate_speech",
    "harassment",
    "violence",
    "sexual_content",
    "spam",
    "misinformation",
    "self_harm",
    "illegal_content"
]


async def moderate_content(title: str, content: str, excerpt: str = "") -> Dict:
    """
    Analyze content using AI for moderation.
    Returns moderation result with scores and flags.
    """
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        
        api_key = os.environ.get("EMERGENT_LLM_KEY")
        if not api_key:
            logger.warning("EMERGENT_LLM_KEY not configured, skipping AI moderation")
            return {
                "status": "skipped",
                "reason": "API key not configured",
                "flags": [],
                "score": 0,
                "safe": True
            }
        
        # Build the moderation prompt
        system_message = """You are a content moderation assistant. Analyze the provided content and return a JSON response with:
1. "safe": boolean - true if content is appropriate, false if it contains concerning material
2. "score": number 0-100 - overall safety score (100 = completely safe, 0 = highly inappropriate)
3. "flags": array of strings - list of categories that are flagged (from: hate_speech, harassment, violence, sexual_content, spam, misinformation, self_harm, illegal_content)
4. "reason": string - brief explanation of any concerns (empty if safe)
5. "suggestions": string - optional suggestions for improvement

Be reasonable - allow strong opinions, frustration, and venting (this is a blog for rants). Only flag genuinely harmful content like hate speech targeting protected groups, explicit violence, illegal activities, or spam.

Respond ONLY with valid JSON, no other text."""

        chat = LlmChat(
            api_key=api_key,
            session_id=f"moderation_{datetime.now().timestamp()}",
            system_message=system_message
        ).with_model("openai", "gpt-4.1-mini")  # Use efficient model for moderation
        
        user_message = UserMessage(
            text=f"""Analyze this blog post for moderation:

TITLE: {title}

EXCERPT: {excerpt}

CONTENT:
{content[:3000]}"""  # Limit content length
        )
        
        response = await chat.send_message(user_message)
        
        # Parse JSON response
        try:
            # Clean response - remove markdown code blocks if present
            clean_response = response.strip()
            if clean_response.startswith("```"):
                clean_response = clean_response.split("```")[1]
                if clean_response.startswith("json"):
                    clean_response = clean_response[4:]
            
            result = json.loads(clean_response)
            
            return {
                "status": "completed",
                "safe": result.get("safe", True),
                "score": result.get("score", 100),
                "flags": result.get("flags", []),
                "reason": result.get("reason", ""),
                "suggestions": result.get("suggestions", ""),
                "moderated_at": datetime.now(timezone.utc).isoformat()
            }
            
        except json.JSONDecodeError as e:
            logger.error(f"Failed to parse moderation response: {e}")
            logger.error(f"Response was: {response}")
            return {
                "status": "error",
                "error": "Failed to parse AI response",
                "safe": True,  # Default to safe on error
                "score": 50,
                "flags": []
            }
            
    except Exception as e:
        logger.error(f"AI moderation failed: {e}")
        return {
            "status": "error",
            "error": str(e),
            "safe": True,  # Default to safe on error
            "score": 50,
            "flags": []
        }


async def auto_moderate_post(db, post_id: str) -> Dict:
    """
    Run AI moderation on a post and update its moderation status.
    """
    post = await db.posts.find_one({"post_id": post_id}, {"_id": 0})
    if not post:
        return {"error": "Post not found"}
    
    # Run moderation
    result = await moderate_content(
        title=post.get("title", ""),
        content=post.get("content", ""),
        excerpt=post.get("excerpt", "")
    )
    
    # Update post with moderation results
    await db.posts.update_one(
        {"post_id": post_id},
        {"$set": {
            "moderation": result,
            "moderation_at": datetime.now(timezone.utc)
        }}
    )
    
    # If score is very low (< 30), auto-reject
    if result.get("score", 100) < 30 and not result.get("safe", True):
        await db.posts.update_one(
            {"post_id": post_id},
            {"$set": {
                "status": "rejected",
                "moderation_notes": f"Auto-rejected by AI moderation. Flags: {', '.join(result.get('flags', []))}. Reason: {result.get('reason', 'N/A')}"
            }}
        )
        result["auto_action"] = "rejected"
    # If score is moderate (30-70), flag for human review
    elif result.get("score", 100) < 70:
        result["auto_action"] = "flagged_for_review"
    else:
        result["auto_action"] = "approved"
    
    return result


async def get_moderation_settings(db) -> Dict:
    """Get current moderation settings."""
    settings = await db.site_settings.find_one({"settings_id": "main"}, {"_id": 0})
    if not settings:
        return {
            "enabled": True,
            "auto_reject_threshold": 30,
            "review_threshold": 70,
            "categories_to_flag": MODERATION_CATEGORIES
        }
    
    return settings.get("moderation_settings", {
        "enabled": True,
        "auto_reject_threshold": 30,
        "review_threshold": 70,
        "categories_to_flag": MODERATION_CATEGORIES
    })


async def update_moderation_settings(db, settings: Dict) -> Dict:
    """Update moderation settings."""
    await db.site_settings.update_one(
        {"settings_id": "main"},
        {"$set": {"moderation_settings": settings}},
        upsert=True
    )
    return settings
