# Payment checkout helper functions
# Split from payment_admin_endpoints.py for better code organization

from datetime import datetime, timezone
import uuid
from fastapi import HTTPException, Request
from typing import Optional
from emergentintegrations.payments.stripe.checkout import (
    StripeCheckout,
    CheckoutSessionRequest
)


async def create_transaction_record(db, user_id: str, session_id: str, payment_type: str,
                                    amount: int, currency: str, tier: str = None,
                                    post_id: str = None, author_id: str = None,
                                    metadata: dict = None):
    """Create a payment transaction record in the database."""
    transaction_id = f"txn_{uuid.uuid4().hex[:12]}"
    now = datetime.now(timezone.utc)
    
    transaction_doc = {
        "transaction_id": transaction_id,
        "user_id": user_id,
        "session_id": session_id,
        "payment_type": payment_type,
        "amount": amount,
        "currency": currency,
        "tier": tier,
        "target_post_id": post_id,
        "target_author_id": author_id,
        "payment_status": "pending",
        "stripe_customer_id": None,
        "metadata": metadata or {},
        "created_at": now,
        "updated_at": now
    }
    
    await db.payment_transactions.insert_one(transaction_doc)
    return transaction_id


def get_checkout_urls(request: Request, success_path: str, cancel_path: str):
    """Get success and cancel URLs from the request origin."""
    origin_url = request.headers.get("origin", "")
    if not origin_url:
        raise HTTPException(status_code=400, detail="Origin header required")
    
    success_url = f"{origin_url}{success_path}"
    cancel_url = f"{origin_url}{cancel_path}"
    
    return success_url, cancel_url


def create_stripe_checkout_instance(request: Request, stripe_api_key: str):
    """Create a StripeCheckout instance with the webhook URL."""
    webhook_url = f"{request.base_url}api/webhook/stripe"
    return StripeCheckout(api_key=stripe_api_key, webhook_url=webhook_url)


async def process_subscription_payment(db, transaction: dict, tier: str):
    """Process a successful subscription payment - upgrade user membership."""
    await db.users.update_one(
        {"user_id": transaction["user_id"]},
        {"$set": {"membership_tier": tier}}
    )


async def update_transaction_status(db, session_id: str, status: str):
    """Update a transaction's payment status."""
    await db.payment_transactions.update_one(
        {"session_id": session_id},
        {"$set": {
            "payment_status": status,
            "updated_at": datetime.now(timezone.utc)
        }}
    )
