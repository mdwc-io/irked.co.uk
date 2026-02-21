#!/usr/bin/env python3
"""
Script to create an admin user for testing
Run this after first Google OAuth login to promote your user to admin
"""

import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
import os
from dotenv import load_dotenv
from pathlib import Path

# Load env
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
db_name = os.environ['DB_NAME']

async def make_admin(email: str):
    client = AsyncIOMotorClient(mongo_url)
    db = client[db_name]
    
    # Find user by email
    user = await db.users.find_one({"email": email})
    
    if not user:
        print(f"❌ User with email {email} not found")
        print("Please log in first via Google OAuth, then run this script")
        return
    
    # Update to admin
    result = await db.users.update_one(
        {"email": email},
        {"$set": {"role": "admin"}}
    )
    
    if result.modified_count > 0:
        print(f"✅ User {email} is now an admin!")
    else:
        print(f"ℹ️  User {email} was already an admin")
    
    client.close()

if __name__ == "__main__":
    import sys
    
    if len(sys.argv) < 2:
        print("Usage: python create_admin.py <email>")
        print("Example: python create_admin.py user@example.com")
        sys.exit(1)
    
    email = sys.argv[1]
    asyncio.run(make_admin(email))
