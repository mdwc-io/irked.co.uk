"""
Test suite for migrated backend routes.
Tests all endpoints that were migrated from feature_endpoints.py to modular routes in /app/backend/routes/

Endpoints tested:
- /api/authors - Author listing and applications
- /api/polls - Polls CRUD
- /api/analytics/admin - Admin analytics
- /api/social/platforms - Social media platforms
- /api/moderation/queue - Moderation queue
- /api/members/directory - Member directory
- /api/settings - Site settings
- /api/settings/stripe - Stripe settings
- /api/settings/social-credentials - Social credentials
"""

import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials - use environment variables for security
ADMIN_EMAIL = os.environ.get('TEST_ADMIN_EMAIL', '')
ADMIN_PASSWORD = os.environ.get('TEST_ADMIN_PASSWORD', '')


class TestAuthLogin:
    """Test admin login functionality"""
    
    def test_admin_login_success(self):
        """Test admin login with valid credentials"""
        response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}
        )
        assert response.status_code == 200, f"Login failed: {response.text}"
        data = response.json()
        assert "session_token" in data, "No session_token in response"
        assert "user" in data, "No user in response"
        assert data["user"]["role"] == "admin", "User is not admin"
        assert data["user"]["email"] == ADMIN_EMAIL


@pytest.fixture(scope="module")
def admin_session():
    """Get admin session token for authenticated requests"""
    response = requests.post(
        f"{BASE_URL}/api/auth/login",
        json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}
    )
    if response.status_code != 200:
        pytest.skip(f"Admin login failed: {response.text}")
    
    data = response.json()
    session = requests.Session()
    session.cookies.set("session_token", data["session_token"])
    return session


class TestAuthorsRoutes:
    """Test /api/authors endpoints"""
    
    def test_get_all_authors(self):
        """GET /api/authors - Get all authors (public endpoint)"""
        response = requests.get(f"{BASE_URL}/api/authors")
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        assert isinstance(data, list), "Response should be a list"
        # Verify structure if authors exist
        if len(data) > 0:
            author = data[0]
            assert "user_id" in author
            assert "name" in author
    
    def test_get_author_applications_requires_auth(self):
        """GET /api/authors/applications - Should require admin auth"""
        response = requests.get(f"{BASE_URL}/api/authors/applications")
        assert response.status_code == 401, "Should require authentication"
    
    def test_get_author_applications_admin(self, admin_session):
        """GET /api/authors/applications - Admin can view applications"""
        response = admin_session.get(f"{BASE_URL}/api/authors/applications")
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        assert isinstance(data, list), "Response should be a list"


class TestPollsRoutes:
    """Test /api/polls endpoints"""
    
    def test_get_polls(self):
        """GET /api/polls - Get all polls (public endpoint)"""
        response = requests.get(f"{BASE_URL}/api/polls")
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        assert isinstance(data, list), "Response should be a list"


class TestAnalyticsRoutes:
    """Test /api/analytics endpoints"""
    
    def test_admin_analytics_requires_auth(self):
        """GET /api/analytics/admin - Should require admin auth"""
        response = requests.get(f"{BASE_URL}/api/analytics/admin")
        assert response.status_code == 401, "Should require authentication"
    
    def test_admin_analytics(self, admin_session):
        """GET /api/analytics/admin - Admin can view site analytics"""
        response = admin_session.get(f"{BASE_URL}/api/analytics/admin")
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        # Verify analytics structure
        assert "overview" in data or "total_posts" in data or isinstance(data, dict), "Should return analytics data"


class TestSocialRoutes:
    """Test /api/social endpoints"""
    
    def test_social_platforms_requires_auth(self):
        """GET /api/social/platforms - Should require admin auth"""
        response = requests.get(f"{BASE_URL}/api/social/platforms")
        assert response.status_code == 401, "Should require authentication"
    
    def test_social_platforms_admin(self, admin_session):
        """GET /api/social/platforms - Admin can view social platforms"""
        response = admin_session.get(f"{BASE_URL}/api/social/platforms")
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        assert "platforms" in data, "Response should contain platforms"
        assert isinstance(data["platforms"], list), "Platforms should be a list"


class TestModerationRoutes:
    """Test /api/moderation endpoints"""
    
    def test_moderation_queue_requires_auth(self):
        """GET /api/moderation/queue - Should require admin auth"""
        response = requests.get(f"{BASE_URL}/api/moderation/queue")
        assert response.status_code == 401, "Should require authentication"
    
    def test_moderation_queue_admin(self, admin_session):
        """GET /api/moderation/queue - Admin can view moderation queue"""
        response = admin_session.get(f"{BASE_URL}/api/moderation/queue")
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        assert isinstance(data, list), "Response should be a list"


class TestDirectoryRoutes:
    """Test /api/members/directory endpoints"""
    
    def test_directory_requires_auth(self):
        """GET /api/members/directory - Should require premium/admin auth"""
        response = requests.get(f"{BASE_URL}/api/members/directory")
        assert response.status_code == 401, "Should require authentication"
    
    def test_directory_admin(self, admin_session):
        """GET /api/members/directory - Admin can view member directory"""
        response = admin_session.get(f"{BASE_URL}/api/members/directory")
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        assert isinstance(data, list), "Response should be a list"


class TestSettingsRoutes:
    """Test /api/settings endpoints"""
    
    def test_get_settings_public(self):
        """GET /api/settings - Public endpoint for site settings"""
        response = requests.get(f"{BASE_URL}/api/settings")
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        # Verify settings structure
        assert "site_name" in data or "settings_id" in data, "Should return site settings"
    
    def test_stripe_settings_requires_auth(self):
        """GET /api/settings/stripe - Should require admin auth"""
        response = requests.get(f"{BASE_URL}/api/settings/stripe")
        assert response.status_code == 401, "Should require authentication"
    
    def test_stripe_settings_admin(self, admin_session):
        """GET /api/settings/stripe - Admin can view Stripe settings"""
        response = admin_session.get(f"{BASE_URL}/api/settings/stripe")
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        assert "is_configured" in data, "Should return Stripe configuration status"
    
    def test_social_credentials_requires_auth(self):
        """GET /api/settings/social-credentials - Should require admin auth"""
        response = requests.get(f"{BASE_URL}/api/settings/social-credentials")
        assert response.status_code == 401, "Should require authentication"
    
    def test_social_credentials_admin(self, admin_session):
        """GET /api/settings/social-credentials - Admin can view social credentials"""
        response = admin_session.get(f"{BASE_URL}/api/settings/social-credentials")
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        assert isinstance(data, dict), "Should return credentials dict"


class TestEmailTemplatesRoutes:
    """Test /api/email-templates endpoints"""
    
    def test_get_email_templates_requires_auth(self):
        """GET /api/email-templates - Should require admin auth"""
        response = requests.get(f"{BASE_URL}/api/email-templates")
        assert response.status_code == 401, "Should require authentication"
    
    def test_get_email_templates_admin(self, admin_session):
        """GET /api/email-templates - Admin can view email templates"""
        response = admin_session.get(f"{BASE_URL}/api/email-templates")
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        assert isinstance(data, list), "Response should be a list of templates"


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
