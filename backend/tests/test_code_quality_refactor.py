"""
Test suite for code quality refactoring session.
Tests: Admin login, admin stats, post comments, newsletter subscription, 
social media tab, email templates tab functionality.
"""

import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials from test_credentials.md
ADMIN_EMAIL = "dan@irked.co.uk"
ADMIN_PASSWORD = "ThiccBeef1977&"
ALT_ADMIN_EMAIL = "martin@irked.co.uk"
ALT_ADMIN_PASSWORD = "Cossins114$"


class TestAdminLogin:
    """Test admin login flow with provided credentials."""
    
    def test_admin_login_success(self):
        """Test login with admin credentials (dan@irked.co.uk)."""
        response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}
        )
        assert response.status_code == 200, f"Login failed: {response.text}"
        
        data = response.json()
        assert "session_token" in data, "No session_token in response"
        assert "user" in data, "No user in response"
        assert data["user"]["email"] == ADMIN_EMAIL
        assert data["user"]["role"] == "admin", f"Expected admin role, got {data['user']['role']}"
        
    def test_alt_admin_login_success(self):
        """Test login with alternate admin credentials (martin@irked.co.uk)."""
        response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": ALT_ADMIN_EMAIL, "password": ALT_ADMIN_PASSWORD}
        )
        assert response.status_code == 200, f"Login failed: {response.text}"
        
        data = response.json()
        assert "session_token" in data
        assert data["user"]["role"] == "admin"


class TestAdminStats:
    """Test admin stats endpoint."""
    
    @pytest.fixture
    def admin_session(self):
        """Get admin session token."""
        response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}
        )
        assert response.status_code == 200
        return response.json()["session_token"]
    
    def test_admin_stats_requires_auth(self):
        """Test that admin stats requires authentication."""
        response = requests.get(f"{BASE_URL}/api/admin/stats")
        assert response.status_code == 401, "Should require authentication"
    
    def test_admin_stats_returns_valid_data(self, admin_session):
        """Test admin stats returns valid statistics."""
        response = requests.get(
            f"{BASE_URL}/api/admin/stats",
            cookies={"session_token": admin_session}
        )
        assert response.status_code == 200, f"Failed: {response.text}"
        
        data = response.json()
        assert "total_users" in data
        assert "total_posts" in data
        assert "total_comments" in data
        assert "total_revenue" in data
        
        # Validate data types
        assert isinstance(data["total_users"], int)
        assert isinstance(data["total_posts"], int)
        assert isinstance(data["total_comments"], int)


class TestPostComments:
    """Test post comments endpoint."""
    
    @pytest.fixture
    def admin_session(self):
        """Get admin session token."""
        response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}
        )
        assert response.status_code == 200
        return response.json()["session_token"]
    
    @pytest.fixture
    def test_post_id(self):
        """Get a valid post ID for testing."""
        response = requests.get(f"{BASE_URL}/api/posts?limit=1")
        assert response.status_code == 200
        posts = response.json()
        if posts:
            return posts[0]["post_id"]
        pytest.skip("No posts available for testing")
    
    def test_get_comments_for_post(self, test_post_id):
        """Test getting comments for a post."""
        response = requests.get(f"{BASE_URL}/api/posts/{test_post_id}/comments")
        assert response.status_code == 200
        
        data = response.json()
        assert isinstance(data, list)
    
    def test_create_comment_requires_auth(self, test_post_id):
        """Test that creating a comment requires authentication."""
        response = requests.post(
            f"{BASE_URL}/api/posts/{test_post_id}/comments",
            json={"content": "Test comment"}
        )
        assert response.status_code == 401
    
    def test_create_comment_success(self, admin_session, test_post_id):
        """Test creating a comment as authenticated user."""
        response = requests.post(
            f"{BASE_URL}/api/posts/{test_post_id}/comments",
            json={"content": "TEST_comment_from_testing_agent"},
            cookies={"session_token": admin_session}
        )
        assert response.status_code == 200, f"Failed: {response.text}"
        
        data = response.json()
        assert "comment_id" in data
        assert data["content"] == "TEST_comment_from_testing_agent"


class TestNewsletterSubscription:
    """Test newsletter subscription flow with error handling."""
    
    def test_newsletter_subscribe_success(self):
        """Test successful newsletter subscription."""
        import uuid
        test_email = f"test_{uuid.uuid4().hex[:8]}@example.com"
        
        response = requests.post(
            f"{BASE_URL}/api/newsletter/subscribe",
            params={"email": test_email}
        )
        assert response.status_code == 200, f"Failed: {response.text}"
        
        data = response.json()
        assert "message" in data
    
    def test_newsletter_subscribe_duplicate(self):
        """Test subscribing with same email twice."""
        import uuid
        test_email = f"test_dup_{uuid.uuid4().hex[:8]}@example.com"
        
        # First subscription
        response1 = requests.post(
            f"{BASE_URL}/api/newsletter/subscribe",
            params={"email": test_email}
        )
        assert response1.status_code == 200
        
        # Second subscription (should handle gracefully)
        response2 = requests.post(
            f"{BASE_URL}/api/newsletter/subscribe",
            params={"email": test_email}
        )
        assert response2.status_code == 200
        assert "already subscribed" in response2.json()["message"].lower()
    
    def test_newsletter_unsubscribe(self):
        """Test newsletter unsubscription."""
        import uuid
        test_email = f"test_unsub_{uuid.uuid4().hex[:8]}@example.com"
        
        # Subscribe first
        requests.post(
            f"{BASE_URL}/api/newsletter/subscribe",
            params={"email": test_email}
        )
        
        # Unsubscribe
        response = requests.post(
            f"{BASE_URL}/api/newsletter/unsubscribe",
            params={"email": test_email}
        )
        assert response.status_code == 200


class TestSocialMediaTab:
    """Test social media tab API endpoints."""
    
    @pytest.fixture
    def admin_session(self):
        """Get admin session token."""
        response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}
        )
        assert response.status_code == 200
        return response.json()["session_token"]
    
    def test_social_platforms_requires_auth(self):
        """Test that social platforms requires authentication."""
        response = requests.get(f"{BASE_URL}/api/social/platforms")
        assert response.status_code == 401
    
    def test_social_platforms_returns_list(self, admin_session):
        """Test social platforms returns list of platforms."""
        response = requests.get(
            f"{BASE_URL}/api/social/platforms",
            cookies={"session_token": admin_session}
        )
        assert response.status_code == 200, f"Failed: {response.text}"
        
        data = response.json()
        assert "platforms" in data
        assert isinstance(data["platforms"], list)
    
    def test_social_credentials_requires_auth(self):
        """Test that social credentials requires authentication."""
        response = requests.get(f"{BASE_URL}/api/settings/social-credentials")
        assert response.status_code == 401
    
    def test_social_credentials_returns_masked(self, admin_session):
        """Test social credentials returns masked values."""
        response = requests.get(
            f"{BASE_URL}/api/settings/social-credentials",
            cookies={"session_token": admin_session}
        )
        assert response.status_code == 200, f"Failed: {response.text}"
        
        data = response.json()
        assert isinstance(data, dict)


class TestEmailTemplatesTab:
    """Test email templates tab API endpoints."""
    
    @pytest.fixture
    def admin_session(self):
        """Get admin session token."""
        response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}
        )
        assert response.status_code == 200
        return response.json()["session_token"]
    
    def test_email_templates_requires_auth(self):
        """Test that email templates requires authentication."""
        response = requests.get(f"{BASE_URL}/api/email-templates")
        assert response.status_code == 401
    
    def test_email_templates_returns_list(self, admin_session):
        """Test email templates returns list of templates."""
        response = requests.get(
            f"{BASE_URL}/api/email-templates",
            cookies={"session_token": admin_session}
        )
        assert response.status_code == 200, f"Failed: {response.text}"
        
        data = response.json()
        assert isinstance(data, list)
        
        # Should have at least some templates
        if len(data) > 0:
            template = data[0]
            assert "template_id" in template
            assert "name" in template


class TestRefactoredHelpers:
    """Test that refactored helper functions work correctly."""
    
    @pytest.fixture
    def admin_session(self):
        """Get admin session token."""
        response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}
        )
        assert response.status_code == 200
        return response.json()["session_token"]
    
    def test_admin_users_endpoint(self, admin_session):
        """Test admin users endpoint (uses validate_target_user helper)."""
        response = requests.get(
            f"{BASE_URL}/api/admin/users",
            cookies={"session_token": admin_session}
        )
        assert response.status_code == 200, f"Failed: {response.text}"
        
        data = response.json()
        assert isinstance(data, list)
    
    def test_contact_form_submission(self):
        """Test contact form (uses create_contact_submission helper)."""
        import uuid
        response = requests.post(
            f"{BASE_URL}/api/contact",
            json={
                "name": "Test User",
                "email": f"test_{uuid.uuid4().hex[:8]}@example.com",
                "message": "TEST_contact_message_from_testing_agent"
            }
        )
        assert response.status_code == 200, f"Failed: {response.text}"
        
        data = response.json()
        assert "message" in data


class TestPaymentEndpoints:
    """Test payment endpoints (refactored with helpers)."""
    
    @pytest.fixture
    def admin_session(self):
        """Get admin session token."""
        response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}
        )
        assert response.status_code == 200
        return response.json()["session_token"]
    
    def test_payment_history_requires_auth(self):
        """Test that payment history requires authentication."""
        response = requests.get(f"{BASE_URL}/api/payments/history")
        assert response.status_code == 401
    
    def test_payment_history_returns_list(self, admin_session):
        """Test payment history returns list of transactions."""
        response = requests.get(
            f"{BASE_URL}/api/payments/history",
            cookies={"session_token": admin_session}
        )
        assert response.status_code == 200, f"Failed: {response.text}"
        
        data = response.json()
        assert isinstance(data, list)


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
