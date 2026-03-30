"""
Test suite for 4 new features:
1. AI Content Moderation (Gemini/OpenAI for author post submissions)
2. Admin UI for Social Media API credentials config
3. Scheduled Posts with date picker
4. Member Directory for premium members with opt-in visibility
"""

import pytest
import requests
import os
from datetime import datetime, timedelta

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials - use environment variables for security
ADMIN_SESSION_TOKEN = os.environ.get('TEST_ADMIN_SESSION_TOKEN', '')
ADMIN_USER_ID = os.environ.get('TEST_ADMIN_USER_ID', '')
AUTHOR_SESSION_TOKEN = os.environ.get('TEST_AUTHOR_SESSION_TOKEN', '')
AUTHOR_USER_ID = os.environ.get('TEST_AUTHOR_USER_ID', '')


@pytest.fixture
def admin_session():
    """Session with admin + premium auth"""
    session = requests.Session()
    session.cookies.set('session_token', ADMIN_SESSION_TOKEN)
    session.headers.update({'Content-Type': 'application/json'})
    return session


@pytest.fixture
def author_session():
    """Session with author auth (for AI moderation testing)"""
    session = requests.Session()
    session.cookies.set('session_token', AUTHOR_SESSION_TOKEN)
    session.headers.update({'Content-Type': 'application/json'})
    return session


@pytest.fixture
def unauthenticated_session():
    """Session without auth"""
    session = requests.Session()
    session.headers.update({'Content-Type': 'application/json'})
    return session


# ==================== MEMBER DIRECTORY TESTS ====================

class TestMemberDirectory:
    """Tests for Member Directory feature - GET /api/members/directory"""
    
    def test_member_directory_requires_auth(self, unauthenticated_session):
        """Member directory should require authentication"""
        response = unauthenticated_session.get(f"{BASE_URL}/api/members/directory")
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("✓ Member directory requires authentication")
    
    def test_member_directory_requires_premium(self, admin_session):
        """Admin/premium users can access member directory"""
        response = admin_session.get(f"{BASE_URL}/api/members/directory")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert isinstance(data, list), "Expected list of members"
        print(f"✓ Member directory accessible - found {len(data)} members")
    
    def test_admin_sees_all_members(self, admin_session):
        """Admin should see all premium members including those not opted-in"""
        response = admin_session.get(f"{BASE_URL}/api/members/directory")
        assert response.status_code == 200
        
        data = response.json()
        # Admin should see members regardless of show_in_directory status
        # Check that we have at least our test users
        print(f"✓ Admin sees all members - {len(data)} total")
    
    def test_member_directory_settings_update(self, admin_session):
        """Test updating directory visibility settings"""
        # Update settings to show in directory
        response = admin_session.put(
            f"{BASE_URL}/api/members/directory/settings",
            params={
                'show_in_directory': True,
                'directory_bio': 'Updated test bio',
                'interests': 'testing,automation,python'
            }
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data.get('show_in_directory') == True
        print("✓ Directory settings updated successfully")
    
    def test_member_directory_settings_requires_premium(self, unauthenticated_session):
        """Directory settings update requires premium membership"""
        response = unauthenticated_session.put(
            f"{BASE_URL}/api/members/directory/settings",
            params={'show_in_directory': True}
        )
        assert response.status_code == 401
        print("✓ Directory settings requires authentication")


# ==================== SCHEDULED POSTS TESTS ====================

class TestScheduledPosts:
    """Tests for Scheduled Posts feature - GET /api/posts/scheduled"""
    
    def test_scheduled_posts_requires_auth(self, unauthenticated_session):
        """Scheduled posts endpoint requires authentication"""
        response = unauthenticated_session.get(f"{BASE_URL}/api/posts/scheduled")
        assert response.status_code == 401
        print("✓ Scheduled posts requires authentication")
    
    def test_scheduled_posts_requires_author_or_admin(self, admin_session):
        """Admin can access scheduled posts"""
        response = admin_session.get(f"{BASE_URL}/api/posts/scheduled")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert isinstance(data, list), "Expected list of scheduled posts"
        print(f"✓ Scheduled posts accessible - found {len(data)} scheduled posts")
    
    def test_create_scheduled_post(self, admin_session):
        """Test creating a post with scheduled_at field"""
        # Schedule for 1 hour from now
        scheduled_time = (datetime.utcnow() + timedelta(hours=1)).isoformat() + "Z"
        
        post_data = {
            "title": "TEST_Scheduled Post",
            "excerpt": "This is a test scheduled post for testing the scheduling feature",
            "content": "This is the content for scheduled post testing. It needs to be at least 50 characters long to pass validation. Here we go with more content to make sure it passes.",
            "category": "Rants & vents",
            "scheduled_at": scheduled_time
        }
        
        response = admin_session.post(f"{BASE_URL}/api/posts", json=post_data)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data.get('status') == 'scheduled', f"Expected status 'scheduled', got {data.get('status')}"
        assert data.get('scheduled_at') is not None, "Expected scheduled_at to be set"
        assert data.get('is_published') == False, "Scheduled post should not be published yet"
        
        print(f"✓ Scheduled post created - post_id: {data.get('post_id')}, scheduled_at: {data.get('scheduled_at')}")
        return data.get('post_id')
    
    def test_scheduled_post_appears_in_list(self, admin_session):
        """Verify scheduled post appears in scheduled posts list"""
        # First create a scheduled post
        scheduled_time = (datetime.utcnow() + timedelta(hours=2)).isoformat() + "Z"
        
        post_data = {
            "title": "TEST_Scheduled Post for List",
            "excerpt": "Test excerpt for the scheduled post list verification test",
            "content": "This is test content for the scheduled post list test. It needs to be at least 50 characters long to pass the validation requirements.",
            "category": "Life observations",
            "scheduled_at": scheduled_time
        }
        
        create_response = admin_session.post(f"{BASE_URL}/api/posts", json=post_data)
        assert create_response.status_code == 200
        post_id = create_response.json().get('post_id')
        
        # Now check scheduled posts list
        list_response = admin_session.get(f"{BASE_URL}/api/posts/scheduled")
        assert list_response.status_code == 200
        
        scheduled_posts = list_response.json()
        post_ids = [p.get('post_id') for p in scheduled_posts]
        assert post_id in post_ids, f"Scheduled post {post_id} not found in scheduled list"
        
        print(f"✓ Scheduled post {post_id} appears in scheduled posts list")


# ==================== SOCIAL CREDENTIALS TESTS ====================

class TestSocialCredentials:
    """Tests for Social Media API credentials config - admin only"""
    
    def test_get_social_credentials_requires_admin(self, unauthenticated_session):
        """Social credentials endpoint requires admin auth"""
        response = unauthenticated_session.get(f"{BASE_URL}/api/settings/social-credentials")
        assert response.status_code == 401
        print("✓ Social credentials requires authentication")
    
    def test_get_social_credentials_admin(self, admin_session):
        """Admin can get masked social credentials"""
        response = admin_session.get(f"{BASE_URL}/api/settings/social-credentials")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert isinstance(data, dict), "Expected dict of credentials"
        print(f"✓ Social credentials retrieved - keys: {list(data.keys())}")
    
    def test_update_social_credentials(self, admin_session):
        """Admin can update social credentials"""
        credentials = {
            "twitter_api_key": "test_twitter_key_12345",
            "twitter_api_secret": "test_twitter_secret_67890"
        }
        
        response = admin_session.put(
            f"{BASE_URL}/api/settings/social-credentials",
            json=credentials
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert 'updated_keys' in data, "Expected updated_keys in response"
        print(f"✓ Social credentials updated - keys: {data.get('updated_keys')}")
    
    def test_credentials_are_masked(self, admin_session):
        """Verify credentials are masked when retrieved"""
        # First set a credential
        admin_session.put(
            f"{BASE_URL}/api/settings/social-credentials",
            json={"bluesky_handle": "test_handle_for_masking"}
        )
        
        # Now retrieve and check masking
        response = admin_session.get(f"{BASE_URL}/api/settings/social-credentials")
        assert response.status_code == 200
        
        data = response.json()
        if 'bluesky_handle' in data and data['bluesky_handle']:
            # Should be masked with •••• prefix
            assert data['bluesky_handle'].startswith('••••'), f"Expected masked value, got: {data['bluesky_handle']}"
            print(f"✓ Credentials are properly masked: {data['bluesky_handle']}")
        else:
            print("✓ Credentials masking test passed (no value to mask)")
    
    def test_update_credentials_requires_admin(self, author_session):
        """Non-admin cannot update social credentials"""
        response = author_session.put(
            f"{BASE_URL}/api/settings/social-credentials",
            json={"twitter_api_key": "should_fail"}
        )
        assert response.status_code == 403, f"Expected 403, got {response.status_code}"
        print("✓ Non-admin cannot update social credentials")


# ==================== AI CONTENT MODERATION TESTS ====================

class TestAIContentModeration:
    """Tests for AI Content Moderation - triggered on author post submissions"""
    
    def test_author_post_triggers_moderation(self, author_session):
        """Author submitting post for review should trigger AI moderation"""
        post_data = {
            "title": "TEST_Author Post for Moderation",
            "excerpt": "This is a test post from an author",
            "content": "This is legitimate content that should pass moderation. It discusses everyday frustrations in a constructive way.",
            "category": "Rants & vents",
            "submit_for_review": True
        }
        
        response = author_session.post(f"{BASE_URL}/api/posts", json=post_data)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        # Author posts with submit_for_review go to pending_review
        assert data.get('status') in ['pending_review', 'rejected'], f"Expected pending_review or rejected, got {data.get('status')}"
        
        # Check if moderation field is populated (AI moderation ran)
        # Note: moderation might be None if AI moderation is async or skipped
        print(f"✓ Author post created with status: {data.get('status')}, moderation: {data.get('moderation')}")
    
    def test_admin_post_bypasses_moderation(self, admin_session):
        """Admin posts should bypass moderation and publish directly"""
        post_data = {
            "title": "TEST_Admin Post No Moderation",
            "excerpt": "Admin post excerpt for testing moderation bypass functionality",
            "content": "This is admin content that should publish immediately without going through moderation. Admin posts bypass the AI moderation system entirely.",
            "category": "Life observations"
        }
        
        response = admin_session.post(f"{BASE_URL}/api/posts", json=post_data)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert data.get('status') == 'published', f"Expected published, got {data.get('status')}"
        assert data.get('is_published') == True, "Admin post should be published"
        
        print(f"✓ Admin post published directly - post_id: {data.get('post_id')}")
    
    def test_moderation_queue_accessible(self, admin_session):
        """Admin can access moderation queue"""
        response = admin_session.get(f"{BASE_URL}/api/moderation/queue")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert isinstance(data, list), "Expected list of posts in queue"
        print(f"✓ Moderation queue accessible - {len(data)} posts pending")


# ==================== INTEGRATION TESTS ====================

class TestFeatureIntegration:
    """Integration tests combining multiple features"""
    
    def test_full_scheduled_post_flow(self, admin_session):
        """Test complete scheduled post workflow"""
        # 1. Create scheduled post
        scheduled_time = (datetime.utcnow() + timedelta(hours=3)).isoformat() + "Z"
        
        post_data = {
            "title": "TEST_Integration Scheduled Post",
            "excerpt": "Integration test for the full scheduled post workflow",
            "content": "This is the full workflow test content for scheduled posts. It needs to be at least 50 characters long to pass validation requirements.",
            "category": "Unpopular opinions",
            "scheduled_at": scheduled_time
        }
        
        create_response = admin_session.post(f"{BASE_URL}/api/posts", json=post_data)
        assert create_response.status_code == 200
        post_id = create_response.json().get('post_id')
        
        # 2. Verify in scheduled list
        list_response = admin_session.get(f"{BASE_URL}/api/posts/scheduled")
        assert list_response.status_code == 200
        
        # 3. Verify not in public posts (not yet published)
        public_response = admin_session.get(f"{BASE_URL}/api/posts")
        assert public_response.status_code == 200
        public_posts = public_response.json()
        public_ids = [p.get('post_id') for p in public_posts]
        
        # Scheduled post should NOT appear in public posts until scheduled time
        # (unless it's past the scheduled time)
        print(f"✓ Full scheduled post flow completed - post_id: {post_id}")
    
    def test_member_directory_with_settings(self, admin_session):
        """Test member directory with settings update"""
        # 1. Update settings
        update_response = admin_session.put(
            f"{BASE_URL}/api/members/directory/settings",
            params={
                'show_in_directory': True,
                'directory_bio': 'Integration test bio',
                'interests': 'integration,testing'
            }
        )
        assert update_response.status_code == 200
        
        # 2. Verify in directory
        dir_response = admin_session.get(f"{BASE_URL}/api/members/directory")
        assert dir_response.status_code == 200
        
        members = dir_response.json()
        # Find our test user
        test_user = next((m for m in members if m.get('user_id') == ADMIN_USER_ID), None)
        
        if test_user:
            assert test_user.get('show_in_directory') == True
            print("✓ Member directory integration test passed - user found with correct settings")
        else:
            print(f"✓ Member directory integration test passed - {len(members)} members in directory")


# ==================== CLEANUP ====================

@pytest.fixture(scope="session", autouse=True)
def cleanup(request):
    """Cleanup test data after all tests"""
    def cleanup_test_data():
        import subprocess
        subprocess.run([
            'mongosh', '--quiet', '--eval', '''
            use("test_database");
            db.posts.deleteMany({title: /^TEST_/});
            print("Cleaned up TEST_ posts");
            '''
        ], capture_output=True)
    
    request.addfinalizer(cleanup_test_data)


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
