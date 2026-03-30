# Email templates routes
from fastapi import APIRouter, HTTPException, Request, Cookie
from datetime import datetime, timezone
from typing import Optional
import logging

from auth import get_current_user, require_admin

logger = logging.getLogger(__name__)

# Default email templates
DEFAULT_EMAIL_TEMPLATES = {
    "new_post": {
        "template_id": "new_post",
        "name": "New post notification",
        "subject": "New on {site_name}: {post_title}",
        "description": "Sent to newsletter subscribers when a new post is published",
        "variables": ["site_name", "post_title", "post_excerpt", "post_category", "post_url", "reading_time", "unsubscribe_url"],
        "header_color": "#111827",
        "button_text": "Read the full rant",
        "button_color": "#B8860B",
        "footer_text": "You're receiving this because you subscribed to {site_name}.",
        "enabled": True
    },
    "password_reset": {
        "template_id": "password_reset",
        "name": "Password reset",
        "subject": "[{site_name}] Your password has been reset",
        "description": "Sent when an admin resets a user's password",
        "variables": ["site_name", "user_name", "site_url"],
        "header_color": "#3B82F6",
        "button_text": "Sign in",
        "button_color": "#3B82F6",
        "footer_text": "If you did not request this change, please contact us immediately.",
        "enabled": True
    },
    "account_suspended": {
        "template_id": "account_suspended",
        "name": "Account suspended",
        "subject": "[{site_name}] Your account has been suspended",
        "description": "Sent when an admin suspends a user account",
        "variables": ["site_name", "user_name"],
        "header_color": "#EF4444",
        "button_text": "Contact support",
        "button_color": "#EF4444",
        "footer_text": "If you believe this is a mistake, please contact us.",
        "enabled": True
    },
    "account_unsuspended": {
        "template_id": "account_unsuspended",
        "name": "Account reactivated",
        "subject": "[{site_name}] Your account has been reactivated",
        "description": "Sent when an admin reactivates a suspended account",
        "variables": ["site_name", "user_name", "site_url"],
        "header_color": "#10B981",
        "button_text": "Sign in now",
        "button_color": "#10B981",
        "footer_text": "Welcome back! You can now access all your content.",
        "enabled": True
    },
    "role_changed": {
        "template_id": "role_changed",
        "name": "Role changed",
        "subject": "[{site_name}] Your account role has been updated",
        "description": "Sent when an admin changes a user's role",
        "variables": ["site_name", "user_name", "new_role", "site_url"],
        "header_color": "#B8860B",
        "button_text": "View your profile",
        "button_color": "#B8860B",
        "footer_text": "Your permissions may have changed based on your new role.",
        "enabled": True
    },
    "account_deleted": {
        "template_id": "account_deleted",
        "name": "Account deleted",
        "subject": "[{site_name}] Your account has been deleted",
        "description": "Sent when an admin deletes a user account",
        "variables": ["site_name", "user_name"],
        "header_color": "#6B7280",
        "button_text": "",
        "button_color": "",
        "footer_text": "We're sorry to see you go.",
        "enabled": True
    },
    "welcome": {
        "template_id": "welcome",
        "name": "Welcome email",
        "subject": "Welcome to {site_name}!",
        "description": "Sent to new users after registration",
        "variables": ["site_name", "user_name", "site_url"],
        "header_color": "#B8860B",
        "button_text": "Start exploring",
        "button_color": "#B8860B",
        "footer_text": "Thanks for joining our community of ranters!",
        "enabled": True
    },
    "newsletter_welcome": {
        "template_id": "newsletter_welcome",
        "name": "Newsletter subscription",
        "subject": "You're subscribed to {site_name}!",
        "description": "Sent when someone subscribes to the newsletter",
        "variables": ["site_name", "subscriber_email", "unsubscribe_url"],
        "header_color": "#B8860B",
        "button_text": "Browse latest posts",
        "button_color": "#B8860B",
        "footer_text": "You'll receive updates when new content is published.",
        "enabled": True
    }
}


def create_email_templates_router(db):
    """Create email templates router with database dependency."""
    
    router = APIRouter(prefix="/email-templates", tags=["Email Templates"])
    
    @router.get("")
    async def get_all_templates(
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Get all email templates (admin only)."""
        user = await get_current_user(request, db, session_token)
        await require_admin(user)
        
        # Get custom templates from database
        custom_templates = await db.email_templates.find({}, {"_id": 0}).to_list(length=100)
        
        # Merge with defaults
        templates = {}
        for template_id, default_template in DEFAULT_EMAIL_TEMPLATES.items():
            templates[template_id] = default_template.copy()
        
        # Override with custom templates
        for custom in custom_templates:
            template_id = custom.get("template_id")
            if template_id in templates:
                templates[template_id].update(custom)
                templates[template_id]["customized"] = True
        
        return list(templates.values())
    
    @router.get("/{template_id}")
    async def get_template(
        template_id: str,
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Get a specific email template (admin only)."""
        user = await get_current_user(request, db, session_token)
        await require_admin(user)
        
        # Check database first
        custom = await db.email_templates.find_one(
            {"template_id": template_id},
            {"_id": 0}
        )
        
        if custom:
            return {**DEFAULT_EMAIL_TEMPLATES.get(template_id, {}), **custom, "customized": True}
        
        # Return default if exists
        if template_id in DEFAULT_EMAIL_TEMPLATES:
            return {**DEFAULT_EMAIL_TEMPLATES[template_id], "customized": False}
        
        raise HTTPException(status_code=404, detail="Template not found")
    
    @router.put("/{template_id}")
    async def update_template(
        template_id: str,
        updates: dict,
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Update an email template (admin only)."""
        user = await get_current_user(request, db, session_token)
        await require_admin(user)
        
        if template_id not in DEFAULT_EMAIL_TEMPLATES:
            raise HTTPException(status_code=404, detail="Template not found")
        
        # Fields that can be updated
        allowed_fields = [
            "subject", "header_color", "button_text", "button_color",
            "footer_text", "enabled", "custom_html", "builder_design"
        ]
        
        update_data = {
            k: v for k, v in updates.items() 
            if k in allowed_fields
        }
        update_data["template_id"] = template_id
        update_data["updated_at"] = datetime.now(timezone.utc)
        update_data["updated_by"] = user["user_id"]
        
        await db.email_templates.update_one(
            {"template_id": template_id},
            {"$set": update_data},
            upsert=True
        )
        
        # Return merged template
        merged = {**DEFAULT_EMAIL_TEMPLATES[template_id], **update_data, "customized": True}
        return merged
    
    @router.post("/{template_id}/reset")
    async def reset_template(
        template_id: str,
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Reset a template to default (admin only)."""
        user = await get_current_user(request, db, session_token)
        await require_admin(user)
        
        if template_id not in DEFAULT_EMAIL_TEMPLATES:
            raise HTTPException(status_code=404, detail="Template not found")
        
        await db.email_templates.delete_one({"template_id": template_id})
        
        return {
            **DEFAULT_EMAIL_TEMPLATES[template_id],
            "customized": False,
            "message": "Template reset to default"
        }
    
    @router.post("/{template_id}/preview")
    async def preview_template(
        template_id: str,
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Generate a preview of an email template (admin only)."""
        user = await get_current_user(request, db, session_token)
        await require_admin(user)
        
        # Get template
        custom = await db.email_templates.find_one(
            {"template_id": template_id},
            {"_id": 0}
        )
        
        template = {**DEFAULT_EMAIL_TEMPLATES.get(template_id, {})}
        if custom:
            template.update(custom)
        
        if not template:
            raise HTTPException(status_code=404, detail="Template not found")
        
        # Generate preview HTML with sample data
        sample_data = {
            "site_name": "Irked",
            "site_url": "https://irked.co.uk",
            "user_name": "John Doe",
            "post_title": "Why Monday mornings are the worst",
            "post_excerpt": "Let me tell you about my morning commute...",
            "post_category": "Rants & Vents",
            "post_url": "https://irked.co.uk/posts/sample",
            "reading_time": "3",
            "unsubscribe_url": "https://irked.co.uk/unsubscribe",
            "new_role": "Author",
            "subscriber_email": "subscriber@example.com"
        }
        
        # Generate HTML
        subject = template.get("subject", "").format(**sample_data)
        header_color = template.get("header_color", "#B8860B")
        button_text = template.get("button_text", "")
        button_color = template.get("button_color", "#B8860B")
        footer_text = template.get("footer_text", "").format(**sample_data)
        
        # Use custom HTML if provided
        custom_html = template.get("custom_html", "")
        if custom_html:
            # Replace variables in custom HTML
            try:
                html = custom_html.format(
                    **sample_data,
                    header_color=header_color,
                    button_color=button_color,
                    button_text=button_text,
                    footer_text=footer_text
                )
            except KeyError:
                # If variable replacement fails, show the raw HTML
                html = custom_html
        else:
            html = f"""
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <style>
        body {{ font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 20px; background: #f5f5f5; }}
        .email-container {{ max-width: 600px; margin: 0 auto; background: white; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }}
        .email-header {{ background: {header_color}; color: white; padding: 24px; text-align: center; }}
        .email-header h1 {{ margin: 0; font-size: 24px; }}
        .email-body {{ padding: 32px; }}
        .email-body p {{ color: #374151; line-height: 1.6; }}
        .email-button {{ display: inline-block; background: {button_color}; color: white; padding: 14px 28px; border-radius: 6px; text-decoration: none; font-weight: 600; margin: 16px 0; }}
        .email-footer {{ background: #f3f4f6; padding: 24px; text-align: center; color: #6b7280; font-size: 12px; }}
    </style>
</head>
<body>
    <div class="email-container">
        <div class="email-header">
            <h1>{sample_data['site_name']}</h1>
        </div>
        <div class="email-body">
            <p>Hello {sample_data['user_name']},</p>
            <p>This is a preview of the <strong>{template.get('name', template_id)}</strong> email template.</p>
            <p>{template.get('description', '')}</p>
            {f'<a href="#" class="email-button">{button_text}</a>' if button_text else ''}
        </div>
        <div class="email-footer">
            <p>{footer_text}</p>
        </div>
    </div>
</body>
</html>
"""
        
        return {
            "subject": subject,
            "html": html,
            "template": template
        }
    
    @router.post("/{template_id}/test")
    async def send_test_email(
        template_id: str,
        test_email: str,
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Send a test email using this template (admin only)."""
        user = await get_current_user(request, db, session_token)
        await require_admin(user)
        
        from email_service import send_email
        
        # Get template preview
        preview = await preview_template(template_id, request, session_token)
        
        result = await send_email(
            test_email,
            f"[TEST] {preview['subject']}",
            preview['html']
        )
        
        return {
            "sent_to": test_email,
            "status": result.get("status", "unknown"),
            "message": "Test email sent" if result.get("status") == "success" else result.get("error", "Failed to send")
        }
    
    return router
