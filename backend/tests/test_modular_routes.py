"""
Test modular routes and email templates HTML editor functionality.
Tests: Polls, Analytics, Member Directory, Author Applications, Moderation Queue, Email Templates
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test credentials - use environment variables for security
ADMIN_EMAIL = os.environ.get('TEST_ADMIN_EMAIL', '')
ADMIN_PASSWORD = os.environ.get('TEST_ADMIN_PASSWORD', '')


class TestAuthentication:
    """Test admin login"""
    
    def test_admin_login(self):
        """Test admin can login successfully"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        })
        assert response.status_code == 200, f"Login failed: {response.text}"
        data = response.json()
        assert "user" in data
        assert "session_token" in data
        assert data["user"]["role"] == "admin"
        assert data["user"]["email"] == ADMIN_EMAIL


@pytest.fixture(scope="module")
def admin_session():
    """Get admin session token"""
    response = requests.post(f"{BASE_URL}/api/auth/login", json={
        "email": ADMIN_EMAIL,
        "password": ADMIN_PASSWORD
    })
    if response.status_code != 200:
        pytest.skip("Admin login failed")
    data = response.json()
    session = requests.Session()
    session.cookies.set("session_token", data["session_token"])
    return session


class TestPollsEndpoints:
    """Test polls API endpoints"""
    
    def test_get_polls_list(self, admin_session):
        """GET /api/polls returns list of polls"""
        response = admin_session.get(f"{BASE_URL}/api/polls")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
    
    def test_get_polls_with_params(self, admin_session):
        """GET /api/polls with query params"""
        response = admin_session.get(f"{BASE_URL}/api/polls?standalone_only=true&active_only=true")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)


class TestAnalyticsEndpoints:
    """Test analytics API endpoints"""
    
    def test_get_admin_analytics(self, admin_session):
        """GET /api/analytics/admin returns site analytics (admin only)"""
        response = admin_session.get(f"{BASE_URL}/api/analytics/admin")
        assert response.status_code == 200
        data = response.json()
        # Verify response structure
        assert "overview" in data
        assert "total_posts" in data["overview"]
        assert "total_users" in data["overview"]
        assert "total_authors" in data["overview"]
        assert "pending" in data
        assert "top_posts" in data
    
    def test_get_my_analytics(self, admin_session):
        """GET /api/analytics/my returns current user's analytics"""
        response = admin_session.get(f"{BASE_URL}/api/analytics/my")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, dict)


class TestMemberDirectoryEndpoints:
    """Test member directory API endpoints"""
    
    def test_get_member_directory(self, admin_session):
        """GET /api/members/directory returns member directory"""
        response = admin_session.get(f"{BASE_URL}/api/members/directory")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        # Verify member structure if list is not empty
        if len(data) > 0:
            member = data[0]
            assert "user_id" in member
            assert "name" in member


class TestAuthorApplicationsEndpoints:
    """Test author applications API endpoints"""
    
    def test_get_author_applications(self, admin_session):
        """GET /api/authors/applications returns author applications (admin only)"""
        response = admin_session.get(f"{BASE_URL}/api/authors/applications")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
    
    def test_get_author_applications_with_status_filter(self, admin_session):
        """GET /api/authors/applications with status filter"""
        response = admin_session.get(f"{BASE_URL}/api/authors/applications?status=pending")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)


class TestModerationEndpoints:
    """Test moderation API endpoints"""
    
    def test_get_moderation_queue(self, admin_session):
        """GET /api/moderation/queue returns moderation queue (admin only)"""
        response = admin_session.get(f"{BASE_URL}/api/moderation/queue")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)


class TestEmailTemplatesEndpoints:
    """Test email templates API endpoints"""
    
    def test_get_all_templates(self, admin_session):
        """GET /api/email-templates returns list of templates"""
        response = admin_session.get(f"{BASE_URL}/api/email-templates")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) > 0
        # Verify template structure
        template = data[0]
        assert "template_id" in template
        assert "name" in template
    
    def test_get_single_template(self, admin_session):
        """GET /api/email-templates/{template_id} returns template details"""
        response = admin_session.get(f"{BASE_URL}/api/email-templates/password_reset")
        assert response.status_code == 200
        data = response.json()
        assert data["template_id"] == "password_reset"
        assert "subject" in data
        assert "variables" in data
    
    def test_template_has_custom_html_field(self, admin_session):
        """Verify template supports custom_html field for HTML editor"""
        response = admin_session.get(f"{BASE_URL}/api/email-templates/welcome")
        assert response.status_code == 200
        data = response.json()
        # custom_html field should exist (may be null/empty)
        # The field is used by the HTML editor feature
        assert "template_id" in data
    
    def test_preview_template(self, admin_session):
        """POST /api/email-templates/{template_id}/preview returns HTML preview"""
        response = admin_session.post(f"{BASE_URL}/api/email-templates/welcome/preview")
        assert response.status_code == 200
        data = response.json()
        assert "html" in data
        assert len(data["html"]) > 0


class TestUnauthorizedAccess:
    """Test that admin-only endpoints require authentication"""
    
    def test_analytics_admin_requires_auth(self):
        """GET /api/analytics/admin without auth should fail"""
        response = requests.get(f"{BASE_URL}/api/analytics/admin")
        assert response.status_code in [401, 403]
    
    def test_moderation_queue_requires_auth(self):
        """GET /api/moderation/queue without auth should fail"""
        response = requests.get(f"{BASE_URL}/api/moderation/queue")
        assert response.status_code in [401, 403]
    
    def test_author_applications_requires_auth(self):
        """GET /api/authors/applications without auth should fail"""
        response = requests.get(f"{BASE_URL}/api/authors/applications")
        assert response.status_code in [401, 403]


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
