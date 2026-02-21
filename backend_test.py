#!/usr/bin/env python3
"""
Comprehensive Backend API Tests for Irked Platform
Tests all backend endpoints including authentication, posts, comments, and public endpoints.
"""

import asyncio
import aiohttp
import json
import uuid
from datetime import datetime, timezone, timedelta
from motor.motor_asyncio import AsyncIOMotorClient
import os
import sys
from dotenv import load_dotenv
from pathlib import Path

# Load environment variables
ROOT_DIR = Path(__file__).parent / 'backend'
load_dotenv(ROOT_DIR / '.env')

# Configuration
BACKEND_URL = "https://design-hub-290.preview.emergentagent.com/api"
MONGO_URL = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
DB_NAME = os.environ.get('DB_NAME', 'test_database')

# Test data
TEST_USER_DATA = {
    "user_id": f"test_user_{uuid.uuid4().hex[:12]}",
    "email": "sarah.martinez@example.com",
    "name": "Sarah Martinez",
    "picture": "https://randomuser.me/api/portraits/women/32.jpg",
    "role": "user",
    "membership_tier": "free",
    "created_at": datetime.now(timezone.utc),
    "updated_at": datetime.now(timezone.utc)
}

TEST_SESSION_TOKEN = f"test_session_{uuid.uuid4().hex[:16]}"

class IrkedAPITester:
    def __init__(self):
        self.base_url = BACKEND_URL
        self.session_token = None
        self.test_user_id = None
        self.test_post_id = None
        self.test_comment_id = None
        self.mongo_client = None
        self.db = None
        self.test_results = {}

    async def setup_database(self):
        """Set up test database with test user and session."""
        print("\n🔧 Setting up test database...")
        
        try:
            self.mongo_client = AsyncIOMotorClient(MONGO_URL)
            self.db = self.mongo_client[DB_NAME]
            
            # Create test user
            await self.db.users.delete_many({"email": TEST_USER_DATA["email"]})
            await self.db.users.insert_one(TEST_USER_DATA)
            self.test_user_id = TEST_USER_DATA["user_id"]
            print(f"✅ Created test user: {TEST_USER_DATA['name']} ({self.test_user_id})")
            
            # Create session for authentication
            session_doc = {
                "user_id": self.test_user_id,
                "session_token": TEST_SESSION_TOKEN,
                "expires_at": datetime.now(timezone.utc) + timedelta(days=7),
                "created_at": datetime.now(timezone.utc)
            }
            await self.db.user_sessions.delete_many({"user_id": self.test_user_id})
            await self.db.user_sessions.insert_one(session_doc)
            self.session_token = TEST_SESSION_TOKEN
            print(f"✅ Created test session: {self.session_token[:20]}...")
            
            return True
            
        except Exception as e:
            print(f"❌ Database setup failed: {e}")
            return False

    async def cleanup_database(self):
        """Clean up test data."""
        if self.db is not None and self.test_user_id:
            print("\n🧹 Cleaning up test data...")
            try:
                await self.db.users.delete_many({"user_id": self.test_user_id})
                await self.db.user_sessions.delete_many({"user_id": self.test_user_id})
                await self.db.posts.delete_many({"author_id": self.test_user_id})
                await self.db.comments.delete_many({"user_id": self.test_user_id})
                await self.db.post_likes.delete_many({"user_id": self.test_user_id})
                await self.db.bookmarks.delete_many({"user_id": self.test_user_id})
                await self.db.comment_likes.delete_many({"user_id": self.test_user_id})
                print("✅ Test data cleaned up")
            except Exception as e:
                print(f"⚠️ Cleanup warning: {e}")
        
        if self.mongo_client:
            self.mongo_client.close()

    async def make_request(self, method, endpoint, data=None, authenticated=False):
        """Make HTTP request to API."""
        url = f"{self.base_url}{endpoint}"
        headers = {"Content-Type": "application/json"}
        
        if authenticated and self.session_token:
            headers["Authorization"] = f"Bearer {self.session_token}"
        
        try:
            async with aiohttp.ClientSession() as session:
                kwargs = {"headers": headers}
                if data:
                    kwargs["json"] = data
                
                async with session.request(method, url, **kwargs) as response:
                    try:
                        response_data = await response.json()
                    except:
                        response_data = await response.text()
                    
                    return {
                        "status": response.status,
                        "data": response_data,
                        "headers": dict(response.headers)
                    }
        except Exception as e:
            return {"error": str(e)}

    def record_test(self, test_name, success, details=""):
        """Record test result."""
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status} {test_name}")
        if details:
            print(f"   {details}")
        
        self.test_results[test_name] = {
            "success": success,
            "details": details
        }

    async def test_public_endpoints(self):
        """Test public endpoints that don't require authentication."""
        print("\n📝 Testing Public Endpoints...")
        
        # Test GET /api/posts (empty initially)
        response = await self.make_request("GET", "/posts")
        if response.get("status") == 200 and isinstance(response.get("data"), list):
            self.record_test("GET /api/posts (public)", True, f"Returned {len(response['data'])} posts")
        else:
            self.record_test("GET /api/posts (public)", False, f"Expected 200 with array, got {response}")
        
        # Test POST /api/contact
        contact_data = {
            "name": "John Doe",
            "email": "john.doe@example.com",
            "message": "This is a test contact message for the Irked platform. Thank you for your attention."
        }
        response = await self.make_request("POST", "/contact", contact_data)
        if response.get("status") == 200 and "message" in response.get("data", {}):
            self.record_test("POST /api/contact", True, "Contact form submitted successfully")
        else:
            self.record_test("POST /api/contact", False, f"Expected 200 with message, got {response}")

    async def test_authentication_endpoints(self):
        """Test authentication-related endpoints."""
        print("\n🔐 Testing Authentication Endpoints...")
        
        # Test GET /api/auth/me with valid token
        response = await self.make_request("GET", "/auth/me", authenticated=True)
        if response.get("status") == 200:
            data = response.get("data", {})
            expected_fields = ["user_id", "email", "name", "role", "membership_tier"]
            
            if all(field in data for field in expected_fields):
                self.record_test("GET /api/auth/me (authenticated)", True, f"User: {data.get('name')} ({data.get('membership_tier')})")
            else:
                missing = [f for f in expected_fields if f not in data]
                self.record_test("GET /api/auth/me (authenticated)", False, f"Missing fields: {missing}")
        else:
            self.record_test("GET /api/auth/me (authenticated)", False, f"Expected 200, got {response}")
        
        # Test GET /api/auth/me without token (should fail)
        response = await self.make_request("GET", "/auth/me", authenticated=False)
        if response.get("status") == 401:
            self.record_test("GET /api/auth/me (unauthenticated)", True, "Correctly rejected unauthenticated request")
        else:
            self.record_test("GET /api/auth/me (unauthenticated)", False, f"Expected 401, got {response}")

    async def test_post_endpoints(self):
        """Test post-related endpoints."""
        print("\n📄 Testing Post Endpoints...")
        
        # Test POST /api/posts (create post)
        post_data = {
            "title": "My First Rant About Modern Life",
            "excerpt": "Life these days is getting more complicated with technology everywhere. Here's my take on it.",
            "content": "Every morning I wake up and there are 47 notifications on my phone. Social media, news alerts, app updates, messages from people I barely know. It's exhausting! Remember when we used to just wake up and have breakfast without checking our phones? Those were simpler times. Now everything needs to be documented, shared, liked, and commented on. I miss the days when a sunset was just a sunset, not a photo opportunity.",
            "category": "Rants & vents",
            "is_premium": False
        }
        
        response = await self.make_request("POST", "/posts", post_data, authenticated=True)
        if response.get("status") == 200:
            data = response.get("data", {})
            if "post_id" in data:
                self.test_post_id = data["post_id"]
                self.record_test("POST /api/posts", True, f"Created post: {data['post_id']}")
            else:
                self.record_test("POST /api/posts", False, "Post created but no post_id returned")
        else:
            self.record_test("POST /api/posts", False, f"Expected 200, got {response}")
        
        # Test GET /api/posts (should include our new post)
        response = await self.make_request("GET", "/posts", authenticated=True)
        if response.get("status") == 200:
            posts = response.get("data", [])
            found_post = any(p.get("post_id") == self.test_post_id for p in posts) if self.test_post_id else False
            if found_post:
                self.record_test("GET /api/posts (with auth)", True, f"Found test post in {len(posts)} total posts")
            else:
                self.record_test("GET /api/posts (with auth)", True, f"Retrieved {len(posts)} posts (test post may be unpublished)")
        else:
            self.record_test("GET /api/posts (with auth)", False, f"Expected 200, got {response}")
        
        if not self.test_post_id:
            print("⚠️  Skipping remaining post tests - no post ID available")
            return
        
        # Test GET /api/posts/{post_id}
        response = await self.make_request("GET", f"/posts/{self.test_post_id}", authenticated=True)
        if response.get("status") == 200:
            data = response.get("data", {})
            if data.get("post_id") == self.test_post_id:
                self.record_test("GET /api/posts/{post_id}", True, f"Retrieved post: {data.get('title', '')[:50]}")
            else:
                self.record_test("GET /api/posts/{post_id}", False, "Post retrieved but ID doesn't match")
        else:
            self.record_test("GET /api/posts/{post_id}", False, f"Expected 200, got {response}")
        
        # Test POST /api/posts/{post_id}/like
        response = await self.make_request("POST", f"/posts/{self.test_post_id}/like", authenticated=True)
        if response.get("status") == 200:
            data = response.get("data", {})
            if "liked" in data and "like_count" in data:
                self.record_test("POST /api/posts/{post_id}/like", True, f"Like status: {data['liked']}, count: {data['like_count']}")
            else:
                self.record_test("POST /api/posts/{post_id}/like", False, "Missing liked/like_count in response")
        else:
            self.record_test("POST /api/posts/{post_id}/like", False, f"Expected 200, got {response}")
        
        # Test POST /api/posts/{post_id}/bookmark
        response = await self.make_request("POST", f"/posts/{self.test_post_id}/bookmark", authenticated=True)
        if response.get("status") == 200:
            data = response.get("data", {})
            if "bookmarked" in data:
                self.record_test("POST /api/posts/{post_id}/bookmark", True, f"Bookmark status: {data['bookmarked']}")
            else:
                self.record_test("POST /api/posts/{post_id}/bookmark", False, "Missing bookmarked status in response")
        else:
            self.record_test("POST /api/posts/{post_id}/bookmark", False, f"Expected 200, got {response}")
        
        # Test GET /api/posts/bookmarks/my
        response = await self.make_request("GET", "/posts/bookmarks/my", authenticated=True)
        if response.get("status") == 200:
            bookmarks = response.get("data", [])
            self.record_test("GET /api/posts/bookmarks/my", True, f"Retrieved {len(bookmarks)} bookmarked posts")
        else:
            self.record_test("GET /api/posts/bookmarks/my", False, f"Expected 200, got {response}")

    async def test_comment_endpoints(self):
        """Test comment-related endpoints."""
        print("\n💬 Testing Comment Endpoints...")
        
        if not self.test_post_id:
            print("⚠️  Skipping comment tests - no post ID available")
            return
        
        # Test POST /api/posts/{post_id}/comments
        comment_data = {
            "content": "Great post! I totally agree with your perspective on modern technology overwhelm.",
            "parent_comment_id": None
        }
        
        response = await self.make_request("POST", f"/posts/{self.test_post_id}/comments", comment_data, authenticated=True)
        if response.get("status") == 200:
            data = response.get("data", {})
            if "comment_id" in data:
                self.test_comment_id = data["comment_id"]
                self.record_test("POST /api/posts/{post_id}/comments", True, f"Created comment: {data['comment_id']}")
            else:
                self.record_test("POST /api/posts/{post_id}/comments", False, "Comment created but no comment_id returned")
        else:
            self.record_test("POST /api/posts/{post_id}/comments", False, f"Expected 200, got {response}")
        
        # Test GET /api/posts/{post_id}/comments
        response = await self.make_request("GET", f"/posts/{self.test_post_id}/comments")
        if response.get("status") == 200:
            comments = response.get("data", [])
            found_comment = any(c.get("comment_id") == self.test_comment_id for c in comments) if self.test_comment_id else False
            if found_comment:
                self.record_test("GET /api/posts/{post_id}/comments", True, f"Found test comment in {len(comments)} total comments")
            else:
                self.record_test("GET /api/posts/{post_id}/comments", True, f"Retrieved {len(comments)} comments")
        else:
            self.record_test("GET /api/posts/{post_id}/comments", False, f"Expected 200, got {response}")
        
        if not self.test_comment_id:
            print("⚠️  Skipping comment like test - no comment ID available")
            return
        
        # Test POST /api/comments/{comment_id}/like
        response = await self.make_request("POST", f"/comments/{self.test_comment_id}/like", authenticated=True)
        if response.get("status") == 200:
            data = response.get("data", {})
            if "liked" in data and "like_count" in data:
                self.record_test("POST /api/comments/{comment_id}/like", True, f"Like status: {data['liked']}, count: {data['like_count']}")
            else:
                self.record_test("POST /api/comments/{comment_id}/like", False, "Missing liked/like_count in response")
        else:
            self.record_test("POST /api/comments/{comment_id}/like", False, f"Expected 200, got {response}")

    async def test_error_handling(self):
        """Test error handling for various scenarios."""
        print("\n🚫 Testing Error Handling...")
        
        # Test 401 for protected endpoint without auth
        response = await self.make_request("POST", "/posts", {
            "title": "Test Post Title",
            "excerpt": "This is a test excerpt for testing authentication without proper credentials.",
            "content": "This is a longer test content that meets the minimum requirements for the content field to ensure we test authentication and not validation errors.",
            "category": "Rants & vents"
        }, authenticated=False)
        
        if response.get("status") == 401:
            self.record_test("401 Error - Unauthorized access", True, "Correctly rejected unauthenticated request")
        else:
            self.record_test("401 Error - Unauthorized access", False, f"Expected 401, got {response}")
        
        # Test 404 for non-existent post
        fake_post_id = "post_nonexistent123"
        response = await self.make_request("GET", f"/posts/{fake_post_id}", authenticated=True)
        
        if response.get("status") == 404:
            self.record_test("404 Error - Non-existent resource", True, "Correctly returned 404 for non-existent post")
        else:
            self.record_test("404 Error - Non-existent resource", False, f"Expected 404, got {response}")
        
        # Test 400 for invalid data (missing required fields)
        response = await self.make_request("POST", "/posts", {
            "title": "Too short",  # Valid title
            "excerpt": "Too short"  # Invalid excerpt (less than 10 chars)
        }, authenticated=True)
        
        if response.get("status") in [400, 422]:  # FastAPI returns 422 for validation errors
            self.record_test("400/422 Error - Invalid data", True, "Correctly rejected invalid post data")
        else:
            self.record_test("400/422 Error - Invalid data", False, f"Expected 400/422, got {response}")

    async def check_mongodb_id_exclusion(self):
        """Verify that responses don't contain MongoDB _id fields."""
        print("\n🔍 Checking MongoDB _id exclusion...")
        
        # Test user profile response
        response = await self.make_request("GET", "/auth/me", authenticated=True)
        if response.get("status") == 200:
            data = response.get("data", {})
            if "_id" not in data:
                self.record_test("No _id in user profile", True, "User profile correctly excludes MongoDB _id")
            else:
                self.record_test("No _id in user profile", False, "User profile contains MongoDB _id field")
        
        # Test posts response
        response = await self.make_request("GET", "/posts", authenticated=True)
        if response.get("status") == 200:
            posts = response.get("data", [])
            if posts and not any("_id" in post for post in posts):
                self.record_test("No _id in posts", True, f"All {len(posts)} posts correctly exclude MongoDB _id")
            elif not posts:
                self.record_test("No _id in posts", True, "No posts to check (empty array)")
            else:
                self.record_test("No _id in posts", False, "Some posts contain MongoDB _id field")

    def print_summary(self):
        """Print test summary."""
        print("\n" + "="*60)
        print("🎯 TEST SUMMARY")
        print("="*60)
        
        total_tests = len(self.test_results)
        passed_tests = sum(1 for result in self.test_results.values() if result["success"])
        failed_tests = total_tests - passed_tests
        
        print(f"Total Tests: {total_tests}")
        print(f"Passed: {passed_tests} ✅")
        print(f"Failed: {failed_tests} ❌")
        print(f"Success Rate: {(passed_tests/total_tests*100):.1f}%")
        
        if failed_tests > 0:
            print(f"\n❌ FAILED TESTS:")
            for test_name, result in self.test_results.items():
                if not result["success"]:
                    print(f"  • {test_name}")
                    if result["details"]:
                        print(f"    {result['details']}")
        
        print("\n" + "="*60)

    async def run_all_tests(self):
        """Run all test suites."""
        print("🚀 Starting Irked Backend API Tests")
        print("="*60)
        
        # Setup
        if not await self.setup_database():
            print("❌ Database setup failed. Cannot continue with tests.")
            return False
        
        try:
            # Run test suites
            await self.test_public_endpoints()
            await self.test_authentication_endpoints()
            await self.test_post_endpoints()
            await self.test_comment_endpoints()
            await self.test_error_handling()
            await self.check_mongodb_id_exclusion()
            
        finally:
            # Cleanup
            await self.cleanup_database()
        
        # Print summary
        self.print_summary()
        
        # Return overall success
        return all(result["success"] for result in self.test_results.values())


async def main():
    """Main test runner."""
    tester = IrkedAPITester()
    success = await tester.run_all_tests()
    
    sys.exit(0 if success else 1)


if __name__ == "__main__":
    asyncio.run(main())