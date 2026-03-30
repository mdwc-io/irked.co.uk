# Comment and reaction helper functions
# Split from additional_endpoints.py for better code organization

from datetime import datetime, timezone
import uuid


async def create_comment_document(user: dict, post_id: str, content: str, parent_id: str = None):
    """Create a comment document for insertion."""
    comment_id = f"comment_{uuid.uuid4().hex[:12]}"
    now = datetime.now(timezone.utc)
    
    return {
        "comment_id": comment_id,
        "post_id": post_id,
        "user_id": user["user_id"],
        "user_name": user["name"],
        "user_picture": user["picture"],
        "content": content,
        "parent_comment_id": parent_id,
        "like_count": 0,
        "created_at": now,
        "updated_at": now
    }


async def toggle_like(db, collection_name: str, item_id: str, item_id_field: str, user_id: str, count_field: str = "like_count"):
    """Toggle a like on an item (post, comment, etc.)."""
    likes_collection = db[f"{collection_name}_likes"]
    items_collection = db[collection_name]
    
    existing_like = await likes_collection.find_one({
        "user_id": user_id,
        item_id_field: item_id
    })
    
    item = await items_collection.find_one({item_id_field: item_id}, {"_id": 0, count_field: 1})
    current_count = item.get(count_field, 0)
    
    if existing_like:
        await likes_collection.delete_one({"user_id": user_id, item_id_field: item_id})
        await items_collection.update_one({item_id_field: item_id}, {"$inc": {count_field: -1}})
        return {"liked": False, "like_count": current_count - 1}
    else:
        await likes_collection.insert_one({
            "user_id": user_id,
            item_id_field: item_id,
            "created_at": datetime.now(timezone.utc)
        })
        await items_collection.update_one({item_id_field: item_id}, {"$inc": {count_field: 1}})
        return {"liked": True, "like_count": current_count + 1}


async def create_contact_submission(db, name: str, email: str, message: str):
    """Create a contact form submission."""
    submission_id = f"contact_{uuid.uuid4().hex[:12]}"
    
    submission_doc = {
        "submission_id": submission_id,
        "name": name,
        "email": email,
        "message": message,
        "status": "new",
        "created_at": datetime.now(timezone.utc)
    }
    
    await db.contact_submissions.insert_one(submission_doc)
    return submission_id


async def create_newsletter_subscriber(db, email: str, name: str = None):
    """Create or reactivate a newsletter subscriber."""
    email_lower = email.lower()
    existing = await db.newsletter_subscribers.find_one({"email": email_lower})
    
    if existing:
        if existing.get("status") == "unsubscribed":
            await db.newsletter_subscribers.update_one(
                {"email": email_lower},
                {"$set": {"status": "subscribed", "updated_at": datetime.now(timezone.utc)}}
            )
            return "resubscribed"
        return "already_subscribed"
    
    subscriber_doc = {
        "subscriber_id": f"sub_{uuid.uuid4().hex[:12]}",
        "email": email_lower,
        "name": name,
        "status": "subscribed",
        "created_at": datetime.now(timezone.utc),
        "updated_at": datetime.now(timezone.utc)
    }
    
    await db.newsletter_subscribers.insert_one(subscriber_doc)
    return "subscribed"


async def toggle_post_reaction(db, post_id: str, user_id: str, reaction_type: str):
    """Toggle a reaction on a post (frustrated, fire, target)."""
    valid_reactions = ["frustrated", "fire", "target"]
    if reaction_type not in valid_reactions:
        return None, f"Invalid reaction. Use: {valid_reactions}"
    
    existing = await db.post_reactions.find_one({
        "user_id": user_id,
        "post_id": post_id,
        "reaction_type": reaction_type
    })
    
    if existing:
        # Remove reaction
        await db.post_reactions.delete_one({
            "user_id": user_id,
            "post_id": post_id,
            "reaction_type": reaction_type
        })
        await db.posts.update_one(
            {"post_id": post_id},
            {"$inc": {f"reactions.{reaction_type}": -1}}
        )
        added = False
    else:
        # Add reaction
        await db.post_reactions.insert_one({
            "user_id": user_id,
            "post_id": post_id,
            "reaction_type": reaction_type,
            "created_at": datetime.now(timezone.utc)
        })
        await db.posts.update_one(
            {"post_id": post_id},
            {"$inc": {f"reactions.{reaction_type}": 1}}
        )
        added = True
    
    return added, None
