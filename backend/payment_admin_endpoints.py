# Payment and Admin endpoints
# Refactored with helper functions for better code organization

from fastapi import APIRouter, HTTPException, Request, Cookie
from datetime import datetime, timezone
from typing import Optional
from models import SubscriptionCheckout, TipCheckout, StatsResponse
from auth import get_current_user, require_admin
from email_service import send_admin_action_notification
from helpers import (
    create_transaction_record,
    get_checkout_urls,
    create_stripe_checkout_instance,
    process_subscription_payment,
    update_transaction_status,
    validate_target_user,
    update_user_role,
    toggle_user_suspension,
    delete_user_data,
    reset_user_password,
    send_notification_safely,
    update_user_profile
)
from emergentintegrations.payments.stripe.checkout import CheckoutSessionRequest


def add_payment_admin_endpoints(api_router, db, STRIPE_API_KEY, SUBSCRIPTION_PACKAGES, TIP_PACKAGES, logger):
    
    # ==================== PAYMENT ENDPOINTS ====================
    
    @api_router.post("/payments/subscription")
    async def create_subscription_checkout(
        checkout_data: SubscriptionCheckout,
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Create subscription checkout session."""
        user = await get_current_user(request, db, session_token)
        
        if checkout_data.tier not in SUBSCRIPTION_PACKAGES:
            raise HTTPException(status_code=400, detail="Invalid subscription tier")
        
        package = SUBSCRIPTION_PACKAGES[checkout_data.tier]
        success_url, cancel_url = get_checkout_urls(
            request,
            "/payment/success?session_id={CHECKOUT_SESSION_ID}",
            "/payment/cancel"
        )
        
        stripe_checkout = create_stripe_checkout_instance(request, STRIPE_API_KEY)
        
        checkout_request = CheckoutSessionRequest(
            amount=package["amount"],
            currency=package["currency"],
            success_url=success_url,
            cancel_url=cancel_url,
            metadata={
                "user_id": user["user_id"],
                "payment_type": "subscription",
                "tier": package["tier"]
            }
        )
        
        session = await stripe_checkout.create_checkout_session(checkout_request)
        
        await create_transaction_record(
            db=db,
            user_id=user["user_id"],
            session_id=session.session_id,
            payment_type="subscription",
            amount=package["amount"],
            currency=package["currency"],
            tier=package["tier"],
            metadata=checkout_request.metadata
        )
        
        return {"url": session.url, "session_id": session.session_id}
    
    
    @api_router.post("/payments/tip")
    async def create_tip_checkout(
        tip_data: TipCheckout,
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Create tip checkout session."""
        user = await get_current_user(request, db, session_token)
        
        if tip_data.amount not in TIP_PACKAGES:
            raise HTTPException(status_code=400, detail="Invalid tip amount")
        
        package = TIP_PACKAGES[tip_data.amount]
        
        post = await db.posts.find_one({"post_id": tip_data.post_id}, {"_id": 0})
        if not post:
            raise HTTPException(status_code=404, detail="Post not found")
        
        success_url, cancel_url = get_checkout_urls(
            request,
            "/payment/success?session_id={CHECKOUT_SESSION_ID}",
            f"/post/{tip_data.post_id}"
        )
        
        stripe_checkout = create_stripe_checkout_instance(request, STRIPE_API_KEY)
        
        checkout_request = CheckoutSessionRequest(
            amount=package["amount"],
            currency=package["currency"],
            success_url=success_url,
            cancel_url=cancel_url,
            metadata={
                "user_id": user["user_id"],
                "payment_type": "tip",
                "post_id": tip_data.post_id,
                "author_id": post["author_id"]
            }
        )
        
        session = await stripe_checkout.create_checkout_session(checkout_request)
        
        await create_transaction_record(
            db=db,
            user_id=user["user_id"],
            session_id=session.session_id,
            payment_type="tip",
            amount=package["amount"],
            currency=package["currency"],
            post_id=tip_data.post_id,
            author_id=post["author_id"],
            metadata=checkout_request.metadata
        )
        
        return {"url": session.url, "session_id": session.session_id}
    
    
    @api_router.get("/payments/status/{session_id}")
    async def get_payment_status(session_id: str, request: Request):
        """Check payment status."""
        transaction = await db.payment_transactions.find_one(
            {"session_id": session_id},
            {"_id": 0}
        )
        
        if not transaction:
            raise HTTPException(status_code=404, detail="Transaction not found")
        
        # Return cached status if already processed
        if transaction["payment_status"] in ["paid", "failed", "expired"]:
            return transaction
        
        # Check with Stripe
        stripe_checkout = create_stripe_checkout_instance(request, STRIPE_API_KEY)
        checkout_status = await stripe_checkout.get_checkout_status(session_id)
        
        # Update transaction status
        await update_transaction_status(db, session_id, checkout_status.payment_status)
        
        # Process payment if successful
        if checkout_status.payment_status == "paid" and transaction["payment_status"] != "paid":
            if transaction["payment_type"] == "subscription":
                await process_subscription_payment(db, transaction, transaction["tier"])
        
        updated_transaction = await db.payment_transactions.find_one(
            {"session_id": session_id},
            {"_id": 0}
        )
        
        return updated_transaction
    
    
    @api_router.post("/webhook/stripe")
    async def stripe_webhook(request: Request):
        """Handle Stripe webhooks."""
        try:
            body = await request.body()
            signature = request.headers.get("Stripe-Signature")
            
            stripe_checkout = create_stripe_checkout_instance(request, STRIPE_API_KEY)
            webhook_response = await stripe_checkout.handle_webhook(body, signature)
            
            if webhook_response.event_type in ["checkout.session.completed", "payment_intent.succeeded"]:
                transaction = await db.payment_transactions.find_one(
                    {"session_id": webhook_response.session_id},
                    {"_id": 0}
                )
                
                if transaction and transaction["payment_status"] != "paid":
                    await update_transaction_status(db, webhook_response.session_id, "paid")
                    
                    if transaction["payment_type"] == "subscription":
                        await process_subscription_payment(db, transaction, transaction["tier"])
            
            return {"status": "success"}
        
        except Exception as e:
            logger.error(f"Webhook error: {str(e)}")
            raise HTTPException(status_code=400, detail=str(e))
    
    
    @api_router.get("/payments/history")
    async def get_payment_history(
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Get user's payment history."""
        user = await get_current_user(request, db, session_token)
        
        transactions = await db.payment_transactions.find(
            {"user_id": user["user_id"]},
            {"_id": 0}
        ).sort("created_at", -1).to_list(length=100)
        
        return transactions
    
    
    # ==================== ADMIN ENDPOINTS ====================
    
    @api_router.get("/admin/users")
    async def get_all_users(
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Get all users (admin only)."""
        user = await get_current_user(request, db, session_token)
        await require_admin(user)
        
        users = await db.users.find({}, {"_id": 0}).sort("created_at", -1).to_list(length=1000)
        return users
    
    
    @api_router.put("/admin/users/{user_id}/role")
    async def update_user_role_endpoint(
        user_id: str,
        role: str,
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Update user role (admin only)."""
        user = await get_current_user(request, db, session_token)
        await require_admin(user)
        
        target_user = await validate_target_user(db, user_id, user, "role_change")
        old_role = target_user.get("role", "user")
        
        await update_user_role(db, user_id, role)
        
        if old_role != role:
            await send_notification_safely(
                send_admin_action_notification,
                target_user.get("email"),
                target_user.get("name", "User"),
                "role_changed",
                {"new_role": role, "old_role": old_role}
            )
        
        return {"message": f"User role updated to {role}"}
    
    
    @api_router.put("/admin/users/{user_id}/profile")
    async def update_user_profile_endpoint(
        user_id: str,
        profile_data: dict,
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Update user profile (name/email) - admin only, non-Google users only."""
        user = await get_current_user(request, db, session_token)
        await require_admin(user)
        
        target_user = await validate_target_user(db, user_id, user, "profile_update")
        
        # Check if user is a Google user
        if target_user.get("auth_provider") == "google":
            raise HTTPException(status_code=400, detail="Cannot modify Google user profiles")
        
        name = profile_data.get("name")
        email = profile_data.get("email")
        
        if not name and not email:
            raise HTTPException(status_code=400, detail="No profile data provided")
        
        await update_user_profile(db, user_id, name=name, email=email)
        
        return {
            "message": "Profile updated successfully",
            "name": name or target_user.get("name"),
            "email": email or target_user.get("email")
        }
    
    
    @api_router.put("/admin/users/{user_id}/suspend")
    async def suspend_user(
        user_id: str,
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Suspend a user (admin only)."""
        user = await get_current_user(request, db, session_token)
        await require_admin(user)
        
        target_user = await validate_target_user(db, user_id, user, "suspend")
        is_suspended = not target_user.get("is_suspended", False)
        
        await toggle_user_suspension(db, user_id, is_suspended)
        
        action_type = "account_suspended" if is_suspended else "account_unsuspended"
        await send_notification_safely(
            send_admin_action_notification,
            target_user.get("email"),
            target_user.get("name", "User"),
            action_type
        )
        
        return {"message": f"User {'suspended' if is_suspended else 'unsuspended'}", "is_suspended": is_suspended}
    
    
    @api_router.delete("/admin/users/{user_id}")
    async def delete_user(
        user_id: str,
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Delete a user (admin only)."""
        user = await get_current_user(request, db, session_token)
        await require_admin(user)
        
        target_user = await validate_target_user(db, user_id, user, "delete")
        
        # Send notification before deletion
        await send_notification_safely(
            send_admin_action_notification,
            target_user.get("email"),
            target_user.get("name", "User"),
            "account_deleted"
        )
        
        await delete_user_data(db, user_id)
        
        return {"message": "User deleted successfully"}
    
    
    @api_router.post("/admin/users/{user_id}/reset-password")
    async def admin_reset_password(
        user_id: str,
        new_password: str,
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Reset a user's password (admin only). Only works for JWT users."""
        user = await get_current_user(request, db, session_token)
        await require_admin(user)
        
        target_user = await validate_target_user(db, user_id, user, "password_reset")
        
        if target_user.get("auth_provider") == "google":
            raise HTTPException(status_code=400, detail="Cannot reset password for Google sign-in users")
        
        await reset_user_password(db, user_id, new_password)
        
        await send_notification_safely(
            send_admin_action_notification,
            target_user.get("email"),
            target_user.get("name", "User"),
            "password_reset"
        )
        
        return {"message": "Password reset successfully"}
    
    
    @api_router.get("/admin/stats")
    async def get_admin_stats(
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Get platform statistics (admin only)."""
        user = await get_current_user(request, db, session_token)
        await require_admin(user)
        
        total_users = await db.users.count_documents({})
        total_posts = await db.posts.count_documents({})
        total_comments = await db.comments.count_documents({})
        
        transactions = await db.payment_transactions.find(
            {"payment_status": "paid"},
            {"_id": 0, "amount": 1}
        ).to_list(length=10000)
        
        total_revenue = sum(t["amount"] for t in transactions)
        
        return StatsResponse(
            total_users=total_users,
            total_posts=total_posts,
            total_comments=total_comments,
            total_revenue=total_revenue
        )
