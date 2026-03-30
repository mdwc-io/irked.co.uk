# Payment and Admin endpoints
# Part 2 of additional endpoints

from fastapi import APIRouter, HTTPException, Request, Cookie
from datetime import datetime, timezone
import uuid
from typing import Optional
from models import SubscriptionCheckout, TipCheckout, StatsResponse
from auth import get_current_user, require_admin
from email_service import send_admin_action_notification
from emergentintegrations.payments.stripe.checkout import (
    StripeCheckout,
    CheckoutSessionRequest
)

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
        
        # Get origin from request
        origin_url = request.headers.get("origin", "")
        if not origin_url:
            raise HTTPException(status_code=400, detail="Origin header required")
        
        # REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
        success_url = f"{origin_url}/payment/success?session_id={{CHECKOUT_SESSION_ID}}"
        cancel_url = f"{origin_url}/payment/cancel"
        
        # Initialize Stripe
        webhook_url = f"{request.base_url}api/webhook/stripe"
        stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=webhook_url)
        
        # Create checkout session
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
        
        # Create transaction record
        transaction_id = f"txn_{uuid.uuid4().hex[:12]}"
        transaction_doc = {
            "transaction_id": transaction_id,
            "user_id": user["user_id"],
            "session_id": session.session_id,
            "payment_type": "subscription",
            "amount": package["amount"],
            "currency": package["currency"],
            "tier": package["tier"],
            "target_post_id": None,
            "target_author_id": None,
            "payment_status": "pending",
            "stripe_customer_id": None,
            "metadata": checkout_request.metadata,
            "created_at": datetime.now(timezone.utc),
            "updated_at": datetime.now(timezone.utc)
        }
        
        await db.payment_transactions.insert_one(transaction_doc)
        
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
        
        # Get post and author
        post = await db.posts.find_one({"post_id": tip_data.post_id}, {"_id": 0})
        if not post:
            raise HTTPException(status_code=404, detail="Post not found")
        
        # Get origin from request
        origin_url = request.headers.get("origin", "")
        if not origin_url:
            raise HTTPException(status_code=400, detail="Origin header required")
        
        success_url = f"{origin_url}/payment/success?session_id={{CHECKOUT_SESSION_ID}}"
        cancel_url = f"{origin_url}/post/{tip_data.post_id}"
        
        # Initialize Stripe
        webhook_url = f"{request.base_url}api/webhook/stripe"
        stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=webhook_url)
        
        # Create checkout session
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
        
        # Create transaction record
        transaction_id = f"txn_{uuid.uuid4().hex[:12]}"
        transaction_doc = {
            "transaction_id": transaction_id,
            "user_id": user["user_id"],
            "session_id": session.session_id,
            "payment_type": "tip",
            "amount": package["amount"],
            "currency": package["currency"],
            "tier": None,
            "target_post_id": tip_data.post_id,
            "target_author_id": post["author_id"],
            "payment_status": "pending",
            "stripe_customer_id": None,
            "metadata": checkout_request.metadata,
            "created_at": datetime.now(timezone.utc),
            "updated_at": datetime.now(timezone.utc)
        }
        
        await db.payment_transactions.insert_one(transaction_doc)
        
        return {"url": session.url, "session_id": session.session_id}
    
    
    @api_router.get("/payments/status/{session_id}")
    async def get_payment_status(session_id: str, request: Request):
        """Check payment status."""
        # Find transaction
        transaction = await db.payment_transactions.find_one(
            {"session_id": session_id},
            {"_id": 0}
        )
        
        if not transaction:
            raise HTTPException(status_code=404, detail="Transaction not found")
        
        # If already processed, return cached status
        if transaction["payment_status"] in ["paid", "failed", "expired"]:
            return transaction
        
        # Check with Stripe
        webhook_url = f"{request.base_url}api/webhook/stripe"
        stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=webhook_url)
        
        checkout_status = await stripe_checkout.get_checkout_status(session_id)
        
        # Update transaction
        update_data = {
            "payment_status": checkout_status.payment_status,
            "updated_at": datetime.now(timezone.utc)
        }
        
        # If paid and not already processed, upgrade user
        if checkout_status.payment_status == "paid" and transaction["payment_status"] != "paid":
            if transaction["payment_type"] == "subscription":
                await db.users.update_one(
                    {"user_id": transaction["user_id"]},
                    {"$set": {"membership_tier": transaction["tier"]}}
                )
        
        await db.payment_transactions.update_one(
            {"session_id": session_id},
            {"$set": update_data}
        )
        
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
            
            webhook_url = f"{request.base_url}api/webhook/stripe"
            stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=webhook_url)
            
            webhook_response = await stripe_checkout.handle_webhook(body, signature)
            
            # Update transaction based on webhook
            if webhook_response.event_type in ["checkout.session.completed", "payment_intent.succeeded"]:
                transaction = await db.payment_transactions.find_one(
                    {"session_id": webhook_response.session_id},
                    {"_id": 0}
                )
                
                if transaction and transaction["payment_status"] != "paid":
                    # Update transaction
                    await db.payment_transactions.update_one(
                        {"session_id": webhook_response.session_id},
                        {"$set": {
                            "payment_status": "paid",
                            "updated_at": datetime.now(timezone.utc)
                        }}
                    )
                    
                    # Process payment (upgrade membership, etc.)
                    if transaction["payment_type"] == "subscription":
                        await db.users.update_one(
                            {"user_id": transaction["user_id"]},
                            {"$set": {"membership_tier": transaction["tier"]}}
                        )
            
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
    async def update_user_role(
        user_id: str,
        role: str,
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Update user role (admin only)."""
        user = await get_current_user(request, db, session_token)
        await require_admin(user)
        
        if role not in ["user", "author", "admin"]:
            raise HTTPException(status_code=400, detail="Invalid role")
        
        target_user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
        if not target_user:
            raise HTTPException(status_code=404, detail="User not found")
        
        old_role = target_user.get("role", "user")
        
        await db.users.update_one(
            {"user_id": user_id},
            {"$set": {"role": role, "updated_at": datetime.now(timezone.utc)}}
        )
        
        # Send email notification if role changed
        if old_role != role:
            try:
                await send_admin_action_notification(
                    target_user.get("email"),
                    target_user.get("name", "User"),
                    "role_changed",
                    {"new_role": role, "old_role": old_role}
                )
            except Exception as e:
                logger.error(f"Failed to send role change notification: {e}")
        
        return {"message": f"User role updated to {role}"}
    
    
    @api_router.put("/admin/users/{user_id}/suspend")
    async def suspend_user(
        user_id: str,
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Suspend a user (admin only)."""
        user = await get_current_user(request, db, session_token)
        await require_admin(user)
        
        # Prevent self-suspension
        if user["user_id"] == user_id:
            raise HTTPException(status_code=400, detail="Cannot suspend yourself")
        
        target_user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
        if not target_user:
            raise HTTPException(status_code=404, detail="User not found")
        
        # Toggle suspension
        is_suspended = not target_user.get("is_suspended", False)
        
        await db.users.update_one(
            {"user_id": user_id},
            {"$set": {"is_suspended": is_suspended, "updated_at": datetime.now(timezone.utc)}}
        )
        
        # Invalidate user sessions if suspending
        if is_suspended:
            await db.user_sessions.delete_many({"user_id": user_id})
        
        # Send email notification
        try:
            action_type = "account_suspended" if is_suspended else "account_unsuspended"
            await send_admin_action_notification(
                target_user.get("email"),
                target_user.get("name", "User"),
                action_type
            )
        except Exception as e:
            logger.error(f"Failed to send suspension notification: {e}")
        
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
        
        # Prevent self-deletion
        if user["user_id"] == user_id:
            raise HTTPException(status_code=400, detail="Cannot delete yourself")
        
        target_user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
        if not target_user:
            raise HTTPException(status_code=404, detail="User not found")
        
        # Prevent deleting other admins
        if target_user.get("role") == "admin":
            raise HTTPException(status_code=400, detail="Cannot delete other administrators")
        
        # Send email notification before deletion
        try:
            await send_admin_action_notification(
                target_user.get("email"),
                target_user.get("name", "User"),
                "account_deleted"
            )
        except Exception as e:
            logger.error(f"Failed to send deletion notification: {e}")
        
        # Delete user and related data
        await db.users.delete_one({"user_id": user_id})
        await db.user_sessions.delete_many({"user_id": user_id})
        await db.bookmarks.delete_many({"user_id": user_id})
        await db.post_likes.delete_many({"user_id": user_id})
        
        # Anonymize comments instead of deleting
        await db.comments.update_many(
            {"author_id": user_id},
            {"$set": {"author_id": "deleted", "author_name": "Deleted User"}}
        )
        
        return {"message": "User deleted successfully"}
    
    
    @api_router.post("/admin/users/{user_id}/reset-password")
    async def admin_reset_password(
        user_id: str,
        new_password: str,
        request: Request,
        session_token: Optional[str] = Cookie(None)
    ):
        """Reset a user's password (admin only). Only works for JWT users."""
        from passlib.context import CryptContext
        pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
        
        user = await get_current_user(request, db, session_token)
        await require_admin(user)
        
        target_user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
        if not target_user:
            raise HTTPException(status_code=404, detail="User not found")
        
        # Check if user uses password auth
        if target_user.get("auth_provider") == "google":
            raise HTTPException(status_code=400, detail="Cannot reset password for Google sign-in users")
        
        # Validate new password
        if len(new_password) < 8:
            raise HTTPException(status_code=400, detail="Password must be at least 8 characters")
        
        # Hash and update password
        hashed_password = pwd_context.hash(new_password)
        
        await db.users.update_one(
            {"user_id": user_id},
            {"$set": {"password_hash": hashed_password, "updated_at": datetime.now(timezone.utc)}}
        )
        
        # Invalidate existing sessions to force re-login
        await db.user_sessions.delete_many({"user_id": user_id})
        
        # Send email notification
        try:
            await send_admin_action_notification(
                target_user.get("email"),
                target_user.get("name", "User"),
                "password_reset"
            )
        except Exception as e:
            logger.error(f"Failed to send password reset notification: {e}")
        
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
        
        # Calculate total revenue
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
