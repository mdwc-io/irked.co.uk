# Email service using Resend for newsletter notifications

import os
import asyncio
import logging
import resend
from dotenv import load_dotenv
from typing import List, Optional

load_dotenv()

logger = logging.getLogger(__name__)

# Initialize Resend
resend.api_key = os.environ.get("RESEND_API_KEY", "")
SENDER_EMAIL = os.environ.get("SENDER_EMAIL", "onboarding@resend.dev")
SITE_NAME = os.environ.get("SITE_NAME", "Irked")
SITE_URL = os.environ.get("SITE_URL", "https://irked.co.uk")


def generate_post_email_html(post: dict, unsubscribe_email: str) -> str:
    """Generate HTML email for new post notification."""
    
    # Get reading time estimate
    content = post.get("content", post.get("excerpt", ""))
    word_count = len(content.split())
    reading_time = max(1, word_count // 200)
    
    html = f"""
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 0; font-family: Georgia, serif; background-color: #f9fafb;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f9fafb; padding: 40px 20px;">
        <tr>
            <td align="center">
                <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
                    <!-- Header -->
                    <tr>
                        <td style="background-color: #111827; padding: 24px; text-align: center;">
                            <h1 style="margin: 0; color: #ffffff; font-family: Georgia, serif; font-size: 24px;">
                                {SITE_NAME}
                            </h1>
                        </td>
                    </tr>
                    
                    <!-- Category Badge -->
                    <tr>
                        <td style="padding: 32px 32px 16px 32px;">
                            <span style="display: inline-block; background-color: #fef3c7; color: #92400e; padding: 4px 12px; border-radius: 4px; font-size: 12px; font-family: -apple-system, sans-serif; text-transform: uppercase;">
                                {post.get('category', 'New Post')}
                            </span>
                        </td>
                    </tr>
                    
                    <!-- Title -->
                    <tr>
                        <td style="padding: 0 32px 16px 32px;">
                            <h2 style="margin: 0; color: #111827; font-size: 28px; line-height: 1.3;">
                                {post.get('title', 'New Post')}
                            </h2>
                        </td>
                    </tr>
                    
                    <!-- Reading Time -->
                    <tr>
                        <td style="padding: 0 32px 24px 32px;">
                            <span style="color: #6b7280; font-size: 14px; font-family: -apple-system, sans-serif;">
                                {reading_time} min read
                            </span>
                        </td>
                    </tr>
                    
                    <!-- Excerpt -->
                    <tr>
                        <td style="padding: 0 32px 32px 32px;">
                            <p style="margin: 0; color: #374151; font-size: 16px; line-height: 1.6;">
                                {post.get('excerpt', '')}
                            </p>
                        </td>
                    </tr>
                    
                    <!-- CTA Button -->
                    <tr>
                        <td style="padding: 0 32px 40px 32px;">
                            <a href="{SITE_URL}/post/{post.get('post_id', '')}" 
                               style="display: inline-block; background-color: #B8860B; color: #ffffff; padding: 14px 28px; border-radius: 6px; text-decoration: none; font-family: -apple-system, sans-serif; font-weight: 600; font-size: 14px;">
                                Read the full post
                            </a>
                        </td>
                    </tr>
                    
                    <!-- Footer -->
                    <tr>
                        <td style="background-color: #f3f4f6; padding: 24px 32px; text-align: center;">
                            <p style="margin: 0 0 8px 0; color: #6b7280; font-size: 12px; font-family: -apple-system, sans-serif;">
                                You're receiving this because you subscribed to {SITE_NAME}.
                            </p>
                            <p style="margin: 0; color: #9ca3af; font-size: 12px; font-family: -apple-system, sans-serif;">
                                <a href="{SITE_URL}/unsubscribe?email={unsubscribe_email}" style="color: #9ca3af;">Unsubscribe</a>
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
"""
    return html


async def send_email(recipient_email: str, subject: str, html_content: str) -> dict:
    """Send a single email using Resend."""
    if not resend.api_key:
        logger.warning("RESEND_API_KEY not configured, skipping email")
        return {"status": "skipped", "reason": "API key not configured"}
    
    params = {
        "from": SENDER_EMAIL,
        "to": [recipient_email],
        "subject": subject,
        "html": html_content
    }
    
    try:
        # Run sync SDK in thread to keep FastAPI non-blocking
        email = await asyncio.to_thread(resend.Emails.send, params)
        logger.info(f"Email sent to {recipient_email}: {email.get('id')}")
        return {
            "status": "success",
            "email_id": email.get("id")
        }
    except Exception as e:
        logger.error(f"Failed to send email to {recipient_email}: {str(e)}")
        return {
            "status": "error",
            "error": str(e)
        }


async def send_new_post_notification(db, post: dict) -> dict:
    """Send new post notification to all newsletter subscribers."""
    
    # Get all active subscribers
    subscribers = await db.newsletter_subscribers.find(
        {"status": "subscribed"},
        {"_id": 0}
    ).to_list(length=10000)
    
    if not subscribers:
        return {"sent": 0, "message": "No subscribers"}
    
    subject = f"New on {SITE_NAME}: {post.get('title', 'New Post')}"
    
    results = {
        "total_subscribers": len(subscribers),
        "sent": 0,
        "failed": 0,
        "skipped": 0
    }
    
    for subscriber in subscribers:
        email = subscriber.get("email")
        if not email:
            continue
        
        html_content = generate_post_email_html(post, email)
        result = await send_email(email, subject, html_content)
        
        if result.get("status") == "success":
            results["sent"] += 1
        elif result.get("status") == "skipped":
            results["skipped"] += 1
        else:
            results["failed"] += 1
    
    logger.info(f"Post notification sent: {results}")
    return results
