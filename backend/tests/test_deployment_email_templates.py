# Test deployment and email templates APIs
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Admin credentials - use environment variables for security
ADMIN_EMAIL = os.environ.get('TEST_ADMIN_EMAIL', '')
ADMIN_PASSWORD = os.environ.get('TEST_ADMIN_PASSWORD', '')


class TestDeploymentAPI:
    """Test deployment readiness check API endpoints"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup session with admin authentication"""
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
        
        # Login as admin
        login_response = self.session.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}
        )
        if login_response.status_code != 200:
            pytest.skip(f"Admin login failed: {login_response.status_code}")
        
        # Store cookies for authenticated requests
        self.cookies = login_response.cookies
    
    def test_deployment_check_returns_status(self):
        """Test /api/deployment/check returns deployment readiness status"""
        response = self.session.get(
            f"{BASE_URL}/api/deployment/check",
            cookies=self.cookies
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        
        # Verify overall status exists
        assert "overall_status" in data, "Missing overall_status field"
        assert data["overall_status"] in ["ready", "warning", "error"], f"Invalid overall_status: {data['overall_status']}"
        
        # Verify checks object exists with required checks
        assert "checks" in data, "Missing checks field"
        checks = data["checks"]
        
        required_checks = ["database", "stripe", "email", "google_oauth"]
        for check in required_checks:
            assert check in checks, f"Missing check: {check}"
            assert "status" in checks[check], f"Missing status in {check}"
            assert "message" in checks[check], f"Missing message in {check}"
        
        # Verify ready_for_production field
        assert "ready_for_production" in data, "Missing ready_for_production field"
        assert isinstance(data["ready_for_production"], bool)
        
        # Verify issues and warnings arrays
        assert "issues" in data, "Missing issues field"
        assert "warnings" in data, "Missing warnings field"
        assert isinstance(data["issues"], list)
        assert isinstance(data["warnings"], list)
        
        print(f"Deployment check passed - Status: {data['overall_status']}")
    
    def test_deployment_config_returns_config(self):
        """Test /api/deployment/config returns configuration summary"""
        response = self.session.get(
            f"{BASE_URL}/api/deployment/config",
            cookies=self.cookies
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        
        # Verify config sections exist
        assert "stripe" in data, "Missing stripe config"
        assert "email" in data, "Missing email config"
        assert "oauth" in data, "Missing oauth config"
        
        # Verify stripe config structure
        assert "configured" in data["stripe"]
        assert "mode" in data["stripe"]
        
        print(f"Deployment config retrieved - Stripe mode: {data['stripe']['mode']}")
    
    def test_deployment_check_requires_auth(self):
        """Test deployment check requires authentication"""
        # Make request without cookies
        response = requests.get(f"{BASE_URL}/api/deployment/check")
        
        # Should return 401 or 403
        assert response.status_code in [401, 403], f"Expected 401/403, got {response.status_code}"


class TestEmailTemplatesAPI:
    """Test email templates CRUD API endpoints"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup session with admin authentication"""
        self.session = requests.Session()
        self.session.headers.update({"Content-Type": "application/json"})
        
        # Login as admin
        login_response = self.session.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}
        )
        if login_response.status_code != 200:
            pytest.skip(f"Admin login failed: {login_response.status_code}")
        
        self.cookies = login_response.cookies
    
    def test_get_all_templates_returns_8_templates(self):
        """Test /api/email-templates returns list of 8 email templates"""
        response = self.session.get(
            f"{BASE_URL}/api/email-templates",
            cookies=self.cookies
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        
        # Verify it's a list
        assert isinstance(data, list), "Expected list of templates"
        
        # Verify we have 8 templates
        assert len(data) == 8, f"Expected 8 templates, got {len(data)}"
        
        # Verify expected template IDs
        template_ids = [t["template_id"] for t in data]
        expected_ids = [
            "new_post", "password_reset", "account_suspended", 
            "account_unsuspended", "role_changed", "account_deleted",
            "welcome", "newsletter_welcome"
        ]
        
        for expected_id in expected_ids:
            assert expected_id in template_ids, f"Missing template: {expected_id}"
        
        # Verify template structure
        for template in data:
            assert "template_id" in template
            assert "name" in template
            assert "subject" in template
            assert "description" in template
            assert "header_color" in template
            assert "button_color" in template
            assert "footer_text" in template
        
        print(f"Retrieved {len(data)} email templates")
    
    def test_get_single_template_password_reset(self):
        """Test /api/email-templates/password_reset returns template details"""
        response = self.session.get(
            f"{BASE_URL}/api/email-templates/password_reset",
            cookies=self.cookies
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        
        # Verify template structure
        assert data["template_id"] == "password_reset"
        assert data["name"] == "Password reset"
        assert "subject" in data
        assert "variables" in data
        assert "header_color" in data
        assert "button_color" in data
        assert "footer_text" in data
        assert "enabled" in data
        
        # Verify customization options exist
        assert isinstance(data["variables"], list)
        assert len(data["variables"]) > 0
        
        print(f"Password reset template retrieved - Subject: {data['subject']}")
    
    def test_update_template_subject(self):
        """Test updating email template subject"""
        # First get the original template
        original_response = self.session.get(
            f"{BASE_URL}/api/email-templates/welcome",
            cookies=self.cookies
        )
        assert original_response.status_code == 200
        # Original template retrieved successfully
        
        # Update the template
        new_subject = "TEST: Welcome to {site_name}!"
        update_response = self.session.put(
            f"{BASE_URL}/api/email-templates/welcome",
            json={"subject": new_subject},
            cookies=self.cookies
        )
        
        assert update_response.status_code == 200, f"Expected 200, got {update_response.status_code}: {update_response.text}"
        
        updated = update_response.json()
        assert updated["subject"] == new_subject
        assert updated.get("customized") is True
        
        # Reset the template back to default
        reset_response = self.session.post(
            f"{BASE_URL}/api/email-templates/welcome/reset",
            cookies=self.cookies
        )
        assert reset_response.status_code == 200
        
        print("Template update and reset successful")
    
    def test_update_template_colors(self):
        """Test updating email template header_color and button_color"""
        # Update colors
        update_response = self.session.put(
            f"{BASE_URL}/api/email-templates/new_post",
            json={
                "header_color": "#FF5733",
                "button_color": "#33FF57"
            },
            cookies=self.cookies
        )
        
        assert update_response.status_code == 200, f"Expected 200, got {update_response.status_code}"
        
        updated = update_response.json()
        assert updated["header_color"] == "#FF5733"
        assert updated["button_color"] == "#33FF57"
        
        # Reset back to default
        self.session.post(
            f"{BASE_URL}/api/email-templates/new_post/reset",
            cookies=self.cookies
        )
        
        print("Template color update successful")
    
    def test_update_template_footer_text(self):
        """Test updating email template footer_text"""
        new_footer = "TEST footer text for {site_name}"
        
        update_response = self.session.put(
            f"{BASE_URL}/api/email-templates/newsletter_welcome",
            json={"footer_text": new_footer},
            cookies=self.cookies
        )
        
        assert update_response.status_code == 200
        
        updated = update_response.json()
        assert updated["footer_text"] == new_footer
        
        # Reset
        self.session.post(
            f"{BASE_URL}/api/email-templates/newsletter_welcome/reset",
            cookies=self.cookies
        )
        
        print("Template footer update successful")
    
    def test_preview_template(self):
        """Test template preview generation"""
        response = self.session.post(
            f"{BASE_URL}/api/email-templates/password_reset/preview",
            cookies=self.cookies
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        
        # Verify preview structure
        assert "subject" in data
        assert "html" in data
        assert "template" in data
        
        # Verify HTML contains expected elements
        assert "<html>" in data["html"]
        assert "email-container" in data["html"]
        
        print("Template preview generated successfully")
    
    def test_get_nonexistent_template_returns_404(self):
        """Test getting non-existent template returns 404"""
        response = self.session.get(
            f"{BASE_URL}/api/email-templates/nonexistent_template",
            cookies=self.cookies
        )
        
        assert response.status_code == 404
    
    def test_email_templates_requires_auth(self):
        """Test email templates API requires authentication"""
        response = requests.get(f"{BASE_URL}/api/email-templates")
        
        assert response.status_code in [401, 403], f"Expected 401/403, got {response.status_code}"


class TestAdminLogin:
    """Test admin login functionality"""
    
    def test_admin_login_success(self):
        """Test admin can login with correct credentials"""
        session = requests.Session()
        
        response = session.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}
        )
        
        assert response.status_code == 200, f"Admin login failed: {response.status_code} - {response.text}"
        
        data = response.json()
        assert "user" in data
        assert data["user"]["email"] == ADMIN_EMAIL
        assert data["user"]["role"] == "admin"
        
        print(f"Admin login successful - User: {data['user']['name']}")
    
    def test_admin_login_wrong_password(self):
        """Test login fails with wrong password"""
        response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": ADMIN_EMAIL, "password": "wrongpassword"}
        )
        
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
