# Deployment and configuration routes
from fastapi import APIRouter, HTTPException, Request, Cookie
from datetime import datetime, timezone
from typing import Optional
import os
import logging

from auth import get_current_user, require_admin

logger = logging.getLogger(__name__)


def create_deployment_router(db):
    """Create deployment configuration router."""
    
    router = APIRouter(prefix="/deployment", tags=["Deployment"])
    
    @router.get("/check")
    async def deployment_readiness_check(
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Check deployment readiness (admin only)."""
        user = await get_current_user(request, db, session_token)
        await require_admin(user)
        
        checks = {
            "database": {"status": "ok", "message": "Connected"},
            "stripe": {"status": "warning", "message": "Not configured"},
            "email": {"status": "warning", "message": "Not configured"},
            "google_oauth": {"status": "ok", "message": "Emergent OAuth configured"},
            "environment": {"status": "ok", "message": "All required variables set"}
        }
        
        issues = []
        warnings = []
        
        # Check database connection
        try:
            await db.command("ping")
            checks["database"] = {"status": "ok", "message": "MongoDB connected"}
        except Exception as e:
            checks["database"] = {"status": "error", "message": f"Database error: {str(e)}"}
            issues.append("Database connection failed")
        
        # Check Stripe configuration
        stripe_settings = await db.site_settings.find_one(
            {"settings_id": "stripe"},
            {"_id": 0}
        )
        
        stripe_key = os.environ.get("STRIPE_API_KEY", "")
        if stripe_settings and stripe_settings.get("stripe_api_key"):
            stripe_key = stripe_settings.get("stripe_api_key")
        
        if stripe_key:
            is_live = stripe_key.startswith("sk_live_")
            checks["stripe"] = {
                "status": "ok",
                "message": f"Configured ({'LIVE' if is_live else 'TEST'} mode)",
                "is_live": is_live
            }
            if not is_live:
                warnings.append("Stripe is in TEST mode - switch to LIVE for production")
        else:
            checks["stripe"] = {"status": "warning", "message": "No API key configured"}
            warnings.append("Stripe payments not configured")
        
        # Check email configuration
        resend_key = os.environ.get("RESEND_API_KEY", "")
        if resend_key:
            checks["email"] = {"status": "ok", "message": "Resend API configured"}
        else:
            checks["email"] = {"status": "warning", "message": "No Resend API key"}
            warnings.append("Email notifications disabled - add RESEND_API_KEY")
        
        # Check required environment variables
        required_vars = ["MONGO_URL", "DB_NAME"]
        missing_vars = [v for v in required_vars if not os.environ.get(v)]
        
        if missing_vars:
            checks["environment"] = {
                "status": "error",
                "message": f"Missing: {', '.join(missing_vars)}"
            }
            issues.append(f"Missing environment variables: {', '.join(missing_vars)}")
        
        # Overall status
        has_errors = any(c["status"] == "error" for c in checks.values())
        has_warnings = any(c["status"] == "warning" for c in checks.values())
        
        overall_status = "error" if has_errors else ("warning" if has_warnings else "ready")
        
        return {
            "overall_status": overall_status,
            "ready_for_production": not has_errors and not has_warnings,
            "checks": checks,
            "issues": issues,
            "warnings": warnings,
            "checked_at": datetime.now(timezone.utc).isoformat()
        }
    
    @router.get("/config")
    async def get_deployment_config(
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Get deployment configuration summary (admin only)."""
        user = await get_current_user(request, db, session_token)
        await require_admin(user)
        
        # Get Stripe settings
        stripe_settings = await db.site_settings.find_one(
            {"settings_id": "stripe"},
            {"_id": 0}
        )
        
        stripe_key = stripe_settings.get("stripe_api_key", "") if stripe_settings else ""
        
        return {
            "stripe": {
                "configured": bool(stripe_key),
                "mode": "live" if stripe_key.startswith("sk_live_") else "test" if stripe_key else "none",
                "key_preview": f"{stripe_key[:7]}...{stripe_key[-4:]}" if len(stripe_key) > 11 else "Not set"
            },
            "email": {
                "configured": bool(os.environ.get("RESEND_API_KEY")),
                "sender": os.environ.get("SENDER_EMAIL", "Not set")
            },
            "oauth": {
                "provider": "Emergent Platform",
                "configured": True
            },
            "site": {
                "url": os.environ.get("SITE_URL", "Not set"),
                "name": os.environ.get("SITE_NAME", "Irked")
            }
        }
    
    @router.post("/prepare-production")
    async def prepare_for_production(
        config: dict,
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Prepare configuration for production deployment (admin only)."""
        user = await get_current_user(request, db, session_token)
        await require_admin(user)
        
        updates_made = []
        
        # Update Stripe key if provided
        if config.get("stripe_api_key"):
            new_key = config["stripe_api_key"]
            is_live = new_key.startswith("sk_live_")
            
            await db.site_settings.update_one(
                {"settings_id": "stripe"},
                {"$set": {
                    "stripe_api_key": new_key,
                    "is_live": is_live,
                    "updated_at": datetime.now(timezone.utc)
                }},
                upsert=True
            )
            updates_made.append(f"Stripe API key updated ({'LIVE' if is_live else 'TEST'} mode)")
        
        # Update site URL if provided
        if config.get("site_url"):
            await db.site_settings.update_one(
                {"settings_id": "main"},
                {"$set": {"site_url": config["site_url"]}},
                upsert=True
            )
            updates_made.append(f"Site URL updated to {config['site_url']}")
        
        return {
            "success": True,
            "updates": updates_made,
            "message": "Configuration updated. Please verify with /api/deployment/check"
        }
    
    return router
