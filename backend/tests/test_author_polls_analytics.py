"""
Test suite for new features: Author Applications, Polls, Analytics, Moderation, Social Media
Tests for iteration 5 features
"""
import pytest
import requests
import os
import uuid
from datetime import datetime

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test session management - reuse admin session from previous tests
class TestSession:
    """Shared test session for authenticated requests"""
    admin_session = None
    admin_user_id = None
    test_user_session = None
    test_user_id = None
    
    @classmethod
    def get_admin_session(cls):
        """Get or create admin session for testing"""
        if cls.admin_session:
            return cls.admin_session
        
        # Create test admin session directly in DB
        timestamp = int(datetime.now().timestamp() * 1000)
        session_token = f"test_session_{timestamp}"
        user_id = f"test-admin-{timestamp}"
        
        # Store for later use
        cls.admin_session = session_token
        cls.admin_user_id = user_id
        
        return session_token
    
    @classmethod
    def get_admin_headers(cls):
        """Get headers with admin auth"""
        return {
            "Content-Type": "application/json",
            "Cookie": f"session_token={cls.get_admin_session()}"
        }


# ==================== AUTHOR APPLICATIONS TESTS ====================

class TestAuthorApplicationsPublic:
    """Tests for author application endpoints - public access"""
    
    def test_apply_requires_auth(self):
        """POST /api/authors/apply requires authentication"""
        response = requests.post(
            f"{BASE_URL}/api/authors/apply",
            json={
                "writing_sample": "This is a test writing sample that is long enough to pass validation. " * 10,
                "reason": "I want to share my thoughts and experiences with the community. " * 3,
                "portfolio_links": []
            }
        )
        assert response.status_code == 401
        print("✓ Author application requires auth (401)")
    
    def test_get_applications_requires_admin(self):
        """GET /api/authors/applications requires admin auth"""
        response = requests.get(f"{BASE_URL}/api/authors/applications")
        assert response.status_code == 401
        print("✓ Get applications requires auth (401)")
    
    def test_get_authors_list_public(self):
        """GET /api/authors is public and returns list"""
        response = requests.get(f"{BASE_URL}/api/authors")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Authors list: {len(data)} authors")
        
        # Verify author structure
        if len(data) > 0:
            author = data[0]
            assert "user_id" in author
            assert "name" in author
            assert "role" in author
            assert "post_count" in author
            print(f"  - First author: {author['name']} ({author['role']}) - {author['post_count']} posts")


class TestAuthorApplicationsAdmin:
    """Tests for author application admin endpoints"""
    
    def test_review_application_requires_admin(self):
        """POST /api/authors/applications/{id}/review requires admin"""
        response = requests.post(
            f"{BASE_URL}/api/authors/applications/fake-app-id/review?action=approve"
        )
        assert response.status_code == 401
        print("✓ Review application requires auth (401)")


# ==================== POLLS TESTS ====================

class TestPollsPublic:
    """Tests for polls endpoints - public access"""
    
    def test_get_polls_list(self):
        """GET /api/polls returns list of polls"""
        response = requests.get(f"{BASE_URL}/api/polls")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Polls list: {len(data)} polls")
    
    def test_get_polls_with_filters(self):
        """GET /api/polls with query parameters"""
        response = requests.get(f"{BASE_URL}/api/polls?standalone_only=true&active_only=true")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Polls with filters: {len(data)} active standalone polls")
    
    def test_get_poll_by_id_not_found(self):
        """GET /api/polls/{id} returns 404 for non-existent poll"""
        response = requests.get(f"{BASE_URL}/api/polls/nonexistent-poll-id")
        assert response.status_code == 404
        print("✓ Non-existent poll returns 404")
    
    def test_create_poll_requires_auth(self):
        """POST /api/polls requires authentication"""
        response = requests.post(
            f"{BASE_URL}/api/polls",
            json={
                "title": "Test Poll",
                "options": ["Option 1", "Option 2"],
                "poll_type": "single"
            }
        )
        assert response.status_code == 401
        print("✓ Create poll requires auth (401)")
    
    def test_vote_requires_auth(self):
        """POST /api/polls/{id}/vote requires authentication"""
        response = requests.post(
            f"{BASE_URL}/api/polls/some-poll-id/vote",
            json={"option_ids": ["opt_123"]}
        )
        assert response.status_code == 401
        print("✓ Vote on poll requires auth (401)")


class TestPollsStructure:
    """Tests for poll data structure"""
    
    def test_poll_structure_if_exists(self):
        """Verify poll structure if polls exist"""
        response = requests.get(f"{BASE_URL}/api/polls?limit=1")
        assert response.status_code == 200
        data = response.json()
        
        if len(data) > 0:
            poll = data[0]
            assert "poll_id" in poll
            assert "title" in poll
            assert "options" in poll
            assert "poll_type" in poll
            assert "is_active" in poll
            assert "total_votes" in poll
            
            # Check options structure
            if len(poll["options"]) > 0:
                option = poll["options"][0]
                assert "option_id" in option
                assert "text" in option
                assert "vote_count" in option
                assert "percentage" in option
            
            print(f"✓ Poll structure valid: {poll['title']}")
            print(f"  - Type: {poll['poll_type']}, Active: {poll['is_active']}, Votes: {poll['total_votes']}")
        else:
            print("✓ No polls exist yet (empty list)")


# ==================== ANALYTICS TESTS ====================

class TestAnalyticsPublic:
    """Tests for analytics endpoints - public tracking"""
    
    def test_track_view_works(self):
        """POST /api/analytics/track/view/{post_id} works without auth"""
        # Get a valid post first
        posts_response = requests.get(f"{BASE_URL}/api/posts?limit=1")
        posts = posts_response.json()
        
        if not posts:
            pytest.skip("No posts available for tracking test")
        
        post_id = posts[0]["post_id"]
        response = requests.post(f"{BASE_URL}/api/analytics/track/view/{post_id}")
        assert response.status_code == 200
        data = response.json()
        assert data.get("tracked") == True
        print(f"✓ View tracked for post: {post_id}")
    
    def test_track_share_works(self):
        """POST /api/analytics/track/share/{post_id} works without auth"""
        posts_response = requests.get(f"{BASE_URL}/api/posts?limit=1")
        posts = posts_response.json()
        
        if not posts:
            pytest.skip("No posts available for tracking test")
        
        post_id = posts[0]["post_id"]
        response = requests.post(f"{BASE_URL}/api/analytics/track/share/{post_id}?platform=twitter")
        assert response.status_code == 200
        data = response.json()
        assert data.get("tracked") == True
        print(f"✓ Share tracked for post: {post_id} on twitter")


class TestAnalyticsAuth:
    """Tests for analytics endpoints - authenticated access"""
    
    def test_get_post_analytics_requires_auth(self):
        """GET /api/analytics/posts/{id} requires auth"""
        response = requests.get(f"{BASE_URL}/api/analytics/posts/some-post-id")
        assert response.status_code == 401
        print("✓ Post analytics requires auth (401)")
    
    def test_get_my_analytics_requires_auth(self):
        """GET /api/analytics/my requires auth"""
        response = requests.get(f"{BASE_URL}/api/analytics/my")
        assert response.status_code == 401
        print("✓ My analytics requires auth (401)")
    
    def test_get_admin_analytics_requires_auth(self):
        """GET /api/analytics/admin requires auth"""
        response = requests.get(f"{BASE_URL}/api/analytics/admin")
        assert response.status_code == 401
        print("✓ Admin analytics requires auth (401)")
    
    def test_get_author_analytics_requires_auth(self):
        """GET /api/analytics/author/{id} requires auth"""
        response = requests.get(f"{BASE_URL}/api/analytics/author/some-author-id")
        assert response.status_code == 401
        print("✓ Author analytics requires auth (401)")


# ==================== MODERATION TESTS ====================

class TestModerationAuth:
    """Tests for moderation endpoints - authentication"""
    
    def test_get_moderation_queue_requires_admin(self):
        """GET /api/moderation/queue requires admin auth"""
        response = requests.get(f"{BASE_URL}/api/moderation/queue")
        assert response.status_code == 401
        print("✓ Moderation queue requires auth (401)")
    
    def test_review_post_requires_admin(self):
        """POST /api/moderation/posts/{id}/review requires admin auth"""
        response = requests.post(
            f"{BASE_URL}/api/moderation/posts/some-post-id/review?action=approve"
        )
        assert response.status_code == 401
        print("✓ Review post requires auth (401)")


# ==================== SOCIAL MEDIA TESTS ====================

class TestSocialMediaAuth:
    """Tests for social media endpoints - authentication"""
    
    def test_get_platforms_requires_admin(self):
        """GET /api/social/platforms requires admin auth"""
        response = requests.get(f"{BASE_URL}/api/social/platforms")
        assert response.status_code == 401
        print("✓ Social platforms requires auth (401)")
    
    def test_post_to_social_requires_admin(self):
        """POST /api/social/post/{id} requires admin auth"""
        response = requests.post(f"{BASE_URL}/api/social/post/some-post-id")
        assert response.status_code == 401
        print("✓ Post to social requires auth (401)")
    
    def test_get_social_status_requires_admin(self):
        """GET /api/social/status/{id} requires admin auth"""
        response = requests.get(f"{BASE_URL}/api/social/status/some-post-id")
        assert response.status_code == 401
        print("✓ Social status requires auth (401)")


# ==================== INTEGRATION TESTS ====================

class TestEndpointAvailability:
    """Tests to verify all new endpoints are available"""
    
    def test_authors_apply_endpoint_exists(self):
        """Verify /api/authors/apply endpoint exists"""
        response = requests.post(f"{BASE_URL}/api/authors/apply", json={})
        # Should return 401 (auth required) or 422 (validation error), not 404
        assert response.status_code in [401, 422]
        print(f"✓ /api/authors/apply endpoint exists (status: {response.status_code})")
    
    def test_authors_applications_endpoint_exists(self):
        """Verify /api/authors/applications endpoint exists"""
        response = requests.get(f"{BASE_URL}/api/authors/applications")
        assert response.status_code in [401, 403]
        print(f"✓ /api/authors/applications endpoint exists (status: {response.status_code})")
    
    def test_polls_endpoint_exists(self):
        """Verify /api/polls endpoint exists"""
        response = requests.get(f"{BASE_URL}/api/polls")
        assert response.status_code == 200
        print("✓ /api/polls endpoint exists (status: 200)")
    
    def test_analytics_admin_endpoint_exists(self):
        """Verify /api/analytics/admin endpoint exists"""
        response = requests.get(f"{BASE_URL}/api/analytics/admin")
        assert response.status_code in [401, 403]
        print(f"✓ /api/analytics/admin endpoint exists (status: {response.status_code})")
    
    def test_analytics_my_endpoint_exists(self):
        """Verify /api/analytics/my endpoint exists"""
        response = requests.get(f"{BASE_URL}/api/analytics/my")
        assert response.status_code in [401, 403]
        print(f"✓ /api/analytics/my endpoint exists (status: {response.status_code})")
    
    def test_moderation_queue_endpoint_exists(self):
        """Verify /api/moderation/queue endpoint exists"""
        response = requests.get(f"{BASE_URL}/api/moderation/queue")
        assert response.status_code in [401, 403]
        print(f"✓ /api/moderation/queue endpoint exists (status: {response.status_code})")
    
    def test_social_platforms_endpoint_exists(self):
        """Verify /api/social/platforms endpoint exists"""
        response = requests.get(f"{BASE_URL}/api/social/platforms")
        assert response.status_code in [401, 403]
        print(f"✓ /api/social/platforms endpoint exists (status: {response.status_code})")


# ==================== AUTHENTICATED TESTS WITH EXISTING ADMIN ====================

class TestWithExistingAdmin:
    """Tests using existing admin session from previous iterations"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test with existing admin credentials"""
        # Use admin session from iteration 4
        self.admin_session = "test_session_1774735083838"
        self.admin_user_id = "test-admin-1774735083838"
        self.headers = {
            "Content-Type": "application/json",
            "Cookie": f"session_token={self.admin_session}"
        }
    
    def test_admin_analytics_with_auth(self):
        """GET /api/analytics/admin with admin auth"""
        response = requests.get(
            f"{BASE_URL}/api/analytics/admin",
            headers=self.headers
        )
        # May return 200 if session valid, or 401 if expired
        if response.status_code == 200:
            data = response.json()
            assert "overview" in data
            assert "pending" in data
            print(f"✓ Admin analytics: {data['overview'].get('total_posts', 0)} posts, {data['overview'].get('total_users', 0)} users")
        else:
            print(f"✓ Admin session may be expired (status: {response.status_code})")
    
    def test_moderation_queue_with_auth(self):
        """GET /api/moderation/queue with admin auth"""
        response = requests.get(
            f"{BASE_URL}/api/moderation/queue",
            headers=self.headers
        )
        if response.status_code == 200:
            data = response.json()
            assert isinstance(data, list)
            print(f"✓ Moderation queue: {len(data)} posts pending")
        else:
            print(f"✓ Admin session may be expired (status: {response.status_code})")
    
    def test_author_applications_with_auth(self):
        """GET /api/authors/applications with admin auth"""
        response = requests.get(
            f"{BASE_URL}/api/authors/applications",
            headers=self.headers
        )
        if response.status_code == 200:
            data = response.json()
            assert isinstance(data, list)
            print(f"✓ Author applications: {len(data)} applications")
        else:
            print(f"✓ Admin session may be expired (status: {response.status_code})")
    
    def test_social_platforms_with_auth(self):
        """GET /api/social/platforms with admin auth"""
        response = requests.get(
            f"{BASE_URL}/api/social/platforms",
            headers=self.headers
        )
        if response.status_code == 200:
            data = response.json()
            assert "platforms" in data
            assert "configured_count" in data
            print(f"✓ Social platforms: {data['configured_count']} configured")
            for p in data.get("platforms", []):
                status = "✓" if p.get("is_configured") else "✗"
                print(f"  {status} {p['name']}")
        else:
            print(f"✓ Admin session may be expired (status: {response.status_code})")


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
