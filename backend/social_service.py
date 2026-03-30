# Social Media Auto-Posting Service
# Supports: Twitter/X, LinkedIn, Facebook, Bluesky, Mastodon, Threads

import os
import logging
import asyncio
import httpx
from datetime import datetime, timezone
from typing import Optional, List, Dict
from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)

# Configuration
SITE_URL = os.environ.get("SITE_URL", "https://irked.co.uk")
SITE_NAME = os.environ.get("SITE_NAME", "Irked")

# Social media credentials from environment
SOCIAL_CREDENTIALS = {
    "twitter": {
        "api_key": os.environ.get("TWITTER_API_KEY"),
        "api_secret": os.environ.get("TWITTER_API_SECRET"),
        "access_token": os.environ.get("TWITTER_ACCESS_TOKEN"),
        "access_secret": os.environ.get("TWITTER_ACCESS_SECRET"),
    },
    "linkedin": {
        "access_token": os.environ.get("LINKEDIN_ACCESS_TOKEN"),
        "organization_id": os.environ.get("LINKEDIN_ORG_ID"),
    },
    "facebook": {
        "page_id": os.environ.get("FACEBOOK_PAGE_ID"),
        "access_token": os.environ.get("FACEBOOK_ACCESS_TOKEN"),
    },
    "bluesky": {
        "handle": os.environ.get("BLUESKY_HANDLE"),
        "app_password": os.environ.get("BLUESKY_APP_PASSWORD"),
    },
    "mastodon": {
        "instance": os.environ.get("MASTODON_INSTANCE"),
        "access_token": os.environ.get("MASTODON_ACCESS_TOKEN"),
    },
    "threads": {
        "access_token": os.environ.get("THREADS_ACCESS_TOKEN"),
        "user_id": os.environ.get("THREADS_USER_ID"),
    }
}


def is_platform_configured(platform: str) -> bool:
    """Check if a platform has all required credentials."""
    creds = SOCIAL_CREDENTIALS.get(platform, {})
    
    if platform == "twitter":
        return all([creds.get("api_key"), creds.get("access_token")])
    elif platform == "linkedin":
        return bool(creds.get("access_token"))
    elif platform == "facebook":
        return all([creds.get("page_id"), creds.get("access_token")])
    elif platform == "bluesky":
        return all([creds.get("handle"), creds.get("app_password")])
    elif platform == "mastodon":
        return all([creds.get("instance"), creds.get("access_token")])
    elif platform == "threads":
        return all([creds.get("access_token"), creds.get("user_id")])
    
    return False


def get_configured_platforms() -> List[str]:
    """Get list of platforms with valid credentials."""
    platforms = ["twitter", "linkedin", "facebook", "bluesky", "mastodon", "threads"]
    return [p for p in platforms if is_platform_configured(p)]


def format_post_text(post: dict, platform: str) -> str:
    """Format post text for each platform."""
    title = post.get("title", "New post")
    excerpt = post.get("excerpt", "")
    post_url = f"{SITE_URL}/post/{post.get('post_id', '')}"
    category = post.get("category", "")
    
    # Platform-specific formatting
    if platform == "twitter":
        # 280 chars limit, prioritize title and link
        max_title = 200
        text = title[:max_title] + ("..." if len(title) > max_title else "")
        return f"📝 {text}\n\n{post_url}"
    
    elif platform == "linkedin":
        # Professional tone, longer format allowed
        return f"📝 New article: {title}\n\n{excerpt[:200]}...\n\nRead more: {post_url}\n\n#{category.replace(' ', '').replace('&', '')}"
    
    elif platform == "facebook":
        return f"📝 {title}\n\n{excerpt[:300]}...\n\nRead the full post: {post_url}"
    
    elif platform == "bluesky":
        # 300 chars limit
        return f"📝 {title[:180]}\n\n{post_url}"
    
    elif platform == "mastodon":
        # 500 chars limit
        hashtags = f"#{category.replace(' ', '').replace('&', '')} #Irked"
        return f"📝 {title}\n\n{excerpt[:200]}...\n\n{post_url}\n\n{hashtags}"
    
    elif platform == "threads":
        return f"📝 {title}\n\n{excerpt[:200]}...\n\n{post_url}"
    
    return f"{title}\n\n{post_url}"


async def post_to_twitter(post: dict) -> dict:
    """Post to Twitter/X using OAuth 1.0a."""
    import hashlib
    import hmac
    import base64
    import time
    import urllib.parse
    
    creds = SOCIAL_CREDENTIALS["twitter"]
    if not is_platform_configured("twitter"):
        return {"status": "skipped", "reason": "Not configured"}
    
    try:
        text = format_post_text(post, "twitter")
        
        # Twitter API v2 endpoint
        url = "https://api.twitter.com/2/tweets"
        
        # OAuth 1.0a signature generation
        oauth_params = {
            "oauth_consumer_key": creds["api_key"],
            "oauth_token": creds["access_token"],
            "oauth_signature_method": "HMAC-SHA1",
            "oauth_timestamp": str(int(time.time())),
            "oauth_nonce": hashlib.sha256(str(time.time()).encode()).hexdigest()[:32],
            "oauth_version": "1.0"
        }
        
        # Create signature base string
        params_string = "&".join(f"{k}={urllib.parse.quote(str(v), safe='')}" for k, v in sorted(oauth_params.items()))
        base_string = f"POST&{urllib.parse.quote(url, safe='')}&{urllib.parse.quote(params_string, safe='')}"
        
        # Create signing key
        signing_key = f"{urllib.parse.quote(creds['api_secret'], safe='')}&{urllib.parse.quote(creds['access_secret'], safe='')}"
        
        # Generate signature
        signature = base64.b64encode(
            hmac.new(signing_key.encode(), base_string.encode(), hashlib.sha1).digest()
        ).decode()
        
        oauth_params["oauth_signature"] = signature
        
        # Build Authorization header
        auth_header = "OAuth " + ", ".join(f'{k}="{urllib.parse.quote(str(v), safe="")}"' for k, v in oauth_params.items())
        
        async with httpx.AsyncClient() as client:
            response = await client.post(
                url,
                headers={
                    "Authorization": auth_header,
                    "Content-Type": "application/json"
                },
                json={"text": text}
            )
            
            if response.status_code in [200, 201]:
                data = response.json()
                return {
                    "status": "success",
                    "platform": "twitter",
                    "external_id": data.get("data", {}).get("id"),
                    "url": f"https://twitter.com/i/status/{data.get('data', {}).get('id')}"
                }
            else:
                return {
                    "status": "failed",
                    "platform": "twitter",
                    "error": response.text
                }
                
    except Exception as e:
        logger.error(f"Twitter posting failed: {e}")
        return {"status": "failed", "platform": "twitter", "error": str(e)}


async def post_to_linkedin(post: dict) -> dict:
    """Post to LinkedIn."""
    creds = SOCIAL_CREDENTIALS["linkedin"]
    if not is_platform_configured("linkedin"):
        return {"status": "skipped", "reason": "Not configured"}
    
    try:
        text = format_post_text(post, "linkedin")
        post_url = f"{SITE_URL}/post/{post.get('post_id', '')}"
        
        # LinkedIn API
        url = "https://api.linkedin.com/v2/ugcPosts"
        
        # Determine author (personal or organization)
        if creds.get("organization_id"):
            author = f"urn:li:organization:{creds['organization_id']}"
        else:
            author = "urn:li:person:me"
        
        payload = {
            "author": author,
            "lifecycleState": "PUBLISHED",
            "specificContent": {
                "com.linkedin.ugc.ShareContent": {
                    "shareCommentary": {"text": text},
                    "shareMediaCategory": "ARTICLE",
                    "media": [{
                        "status": "READY",
                        "originalUrl": post_url,
                        "title": {"text": post.get("title", "")},
                        "description": {"text": post.get("excerpt", "")[:200]}
                    }]
                }
            },
            "visibility": {"com.linkedin.ugc.MemberNetworkVisibility": "PUBLIC"}
        }
        
        async with httpx.AsyncClient() as client:
            response = await client.post(
                url,
                headers={
                    "Authorization": f"Bearer {creds['access_token']}",
                    "Content-Type": "application/json",
                    "X-Restli-Protocol-Version": "2.0.0"
                },
                json=payload
            )
            
            if response.status_code in [200, 201]:
                return {"status": "success", "platform": "linkedin"}
            else:
                return {"status": "failed", "platform": "linkedin", "error": response.text}
                
    except Exception as e:
        logger.error(f"LinkedIn posting failed: {e}")
        return {"status": "failed", "platform": "linkedin", "error": str(e)}


async def post_to_facebook(post: dict) -> dict:
    """Post to Facebook Page."""
    creds = SOCIAL_CREDENTIALS["facebook"]
    if not is_platform_configured("facebook"):
        return {"status": "skipped", "reason": "Not configured"}
    
    try:
        text = format_post_text(post, "facebook")
        post_url = f"{SITE_URL}/post/{post.get('post_id', '')}"
        
        url = f"https://graph.facebook.com/v18.0/{creds['page_id']}/feed"
        
        async with httpx.AsyncClient() as client:
            response = await client.post(
                url,
                data={
                    "message": text,
                    "link": post_url,
                    "access_token": creds["access_token"]
                }
            )
            
            if response.status_code == 200:
                data = response.json()
                return {
                    "status": "success",
                    "platform": "facebook",
                    "external_id": data.get("id")
                }
            else:
                return {"status": "failed", "platform": "facebook", "error": response.text}
                
    except Exception as e:
        logger.error(f"Facebook posting failed: {e}")
        return {"status": "failed", "platform": "facebook", "error": str(e)}


async def post_to_bluesky(post: dict) -> dict:
    """Post to Bluesky."""
    creds = SOCIAL_CREDENTIALS["bluesky"]
    if not is_platform_configured("bluesky"):
        return {"status": "skipped", "reason": "Not configured"}
    
    try:
        text = format_post_text(post, "bluesky")
        
        # First, create a session
        async with httpx.AsyncClient() as client:
            # Login
            auth_response = await client.post(
                "https://bsky.social/xrpc/com.atproto.server.createSession",
                json={
                    "identifier": creds["handle"],
                    "password": creds["app_password"]
                }
            )
            
            if auth_response.status_code != 200:
                return {"status": "failed", "platform": "bluesky", "error": "Auth failed"}
            
            session = auth_response.json()
            
            # Create post
            post_response = await client.post(
                "https://bsky.social/xrpc/com.atproto.repo.createRecord",
                headers={"Authorization": f"Bearer {session['accessJwt']}"},
                json={
                    "repo": session["did"],
                    "collection": "app.bsky.feed.post",
                    "record": {
                        "$type": "app.bsky.feed.post",
                        "text": text,
                        "createdAt": datetime.now(timezone.utc).isoformat()
                    }
                }
            )
            
            if post_response.status_code == 200:
                return {"status": "success", "platform": "bluesky"}
            else:
                return {"status": "failed", "platform": "bluesky", "error": post_response.text}
                
    except Exception as e:
        logger.error(f"Bluesky posting failed: {e}")
        return {"status": "failed", "platform": "bluesky", "error": str(e)}


async def post_to_mastodon(post: dict) -> dict:
    """Post to Mastodon."""
    creds = SOCIAL_CREDENTIALS["mastodon"]
    if not is_platform_configured("mastodon"):
        return {"status": "skipped", "reason": "Not configured"}
    
    try:
        text = format_post_text(post, "mastodon")
        
        url = f"https://{creds['instance']}/api/v1/statuses"
        
        async with httpx.AsyncClient() as client:
            response = await client.post(
                url,
                headers={"Authorization": f"Bearer {creds['access_token']}"},
                data={"status": text}
            )
            
            if response.status_code in [200, 201]:
                data = response.json()
                return {
                    "status": "success",
                    "platform": "mastodon",
                    "external_id": data.get("id"),
                    "url": data.get("url")
                }
            else:
                return {"status": "failed", "platform": "mastodon", "error": response.text}
                
    except Exception as e:
        logger.error(f"Mastodon posting failed: {e}")
        return {"status": "failed", "platform": "mastodon", "error": str(e)}


async def post_to_threads(post: dict) -> dict:
    """Post to Threads (Meta)."""
    creds = SOCIAL_CREDENTIALS["threads"]
    if not is_platform_configured("threads"):
        return {"status": "skipped", "reason": "Not configured"}
    
    try:
        text = format_post_text(post, "threads")
        # post_url could be used for link posts in future
        
        # Threads API (via Instagram Graph API)
        url = f"https://graph.threads.net/v1.0/{creds['user_id']}/threads"
        
        async with httpx.AsyncClient() as client:
            # Create media container
            response = await client.post(
                url,
                data={
                    "media_type": "TEXT",
                    "text": text,
                    "access_token": creds["access_token"]
                }
            )
            
            if response.status_code == 200:
                container_id = response.json().get("id")
                
                # Publish
                publish_response = await client.post(
                    f"https://graph.threads.net/v1.0/{creds['user_id']}/threads_publish",
                    data={
                        "creation_id": container_id,
                        "access_token": creds["access_token"]
                    }
                )
                
                if publish_response.status_code == 200:
                    return {"status": "success", "platform": "threads"}
            
            return {"status": "failed", "platform": "threads", "error": response.text}
                
    except Exception as e:
        logger.error(f"Threads posting failed: {e}")
        return {"status": "failed", "platform": "threads", "error": str(e)}


# Platform dispatch map
PLATFORM_HANDLERS = {
    "twitter": post_to_twitter,
    "linkedin": post_to_linkedin,
    "facebook": post_to_facebook,
    "bluesky": post_to_bluesky,
    "mastodon": post_to_mastodon,
    "threads": post_to_threads
}


async def auto_post_to_all(db, post: dict, platforms: List[str] = None) -> Dict[str, dict]:
    """Post to all configured platforms or specified list."""
    if platforms is None:
        platforms = get_configured_platforms()
    
    if not platforms:
        logger.info("No social platforms configured for auto-posting")
        return {"message": "No platforms configured"}
    
    results = {}
    
    for platform in platforms:
        handler = PLATFORM_HANDLERS.get(platform)
        if handler:
            result = await handler(post)
            results[platform] = result
            
            # Log to database
            await db.social_posts.insert_one({
                "post_id": post.get("post_id"),
                "platform": platform,
                "status": result.get("status"),
                "external_id": result.get("external_id"),
                "error_message": result.get("error"),
                "posted_at": datetime.now(timezone.utc) if result.get("status") == "success" else None
            })
    
    logger.info(f"Auto-posted to platforms: {results}")
    return results


async def get_social_status(db, post_id: str) -> List[dict]:
    """Get social posting status for a post."""
    posts = await db.social_posts.find(
        {"post_id": post_id},
        {"_id": 0}
    ).to_list(length=20)
    
    return posts
