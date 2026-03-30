"""
Test Stripe Settings API and Favicon
Tests for iteration 7: Stripe API key configuration and favicon update
"""
import pytest
import requests
import os
import uuid
from datetime import datetime

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://design-hub-290.preview.emergentagent.com')

# Test session tokens - should be created by test setup or use env vars
ADMIN_SESSION_TOKEN = os.environ.get('TEST_ADMIN_SESSION_TOKEN', '')
USER_SESSION_TOKEN = os.environ.get('TEST_USER_SESSION_TOKEN', '')


class TestFavicon:
    """Test favicon is correctly set and accessible"""
    
    def test_favicon_svg_accessible(self):
        """Test that favicon.svg is accessible at the correct path"""
        response = requests.get(f"{BASE_URL}/favicon.svg")
        assert response.status_code == 200, f"Favicon not accessible: {response.status_code}"
        print("✓ Favicon.svg is accessible")
    
    def test_favicon_content_type(self):
        """Test that favicon has correct content type"""
        response = requests.get(f"{BASE_URL}/favicon.svg")
        assert response.status_code == 200
        content_type = response.headers.get('Content-Type', '')
        assert 'svg' in content_type.lower() or 'xml' in content_type.lower() or 'text' in content_type.lower(), \
            f"Unexpected content type: {content_type}"
        print(f"✓ Favicon content type: {content_type}")
    
    def test_favicon_contains_message_icon(self):
        """Test that favicon SVG contains the MessageSquare icon elements"""
        response = requests.get(f"{BASE_URL}/favicon.svg")
        assert response.status_code == 200
        content = response.text
        
        # Check for key SVG elements
        assert '<svg' in content, "Missing SVG tag"
        assert '#111827' in content, "Missing dark grey color (#111827)"
        assert 'rect' in content, "Missing rect element for rounded square"
        assert 'path' in content, "Missing path element for chat bubble"
        assert 'white' in content, "Missing white stroke for chat bubble"
        print("✓ Favicon contains MessageSquare icon elements")
    
    def test_index_html_references_favicon(self):
        """Test that index.html references the favicon.svg"""
        response = requests.get(f"{BASE_URL}/")
        assert response.status_code == 200
        content = response.text
        
        assert 'favicon.svg' in content, "index.html doesn't reference favicon.svg"
        assert 'rel="icon"' in content, "Missing rel='icon' attribute"
        print("✓ index.html correctly references favicon.svg")


class TestStripeSettingsAPI:
    """Test Stripe settings API endpoints (admin only)"""
    
    def test_get_stripe_settings_unauthenticated(self):
        """Test GET /api/settings/stripe requires authentication"""
        response = requests.get(f"{BASE_URL}/api/settings/stripe")
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("✓ GET /api/settings/stripe requires authentication (401)")
    
    def test_put_stripe_settings_unauthenticated(self):
        """Test PUT /api/settings/stripe requires authentication"""
        response = requests.put(
            f"{BASE_URL}/api/settings/stripe",
            params={"stripe_api_key": "sk_test_123"}
        )
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print("✓ PUT /api/settings/stripe requires authentication (401)")
    
    def test_get_stripe_settings_with_admin(self):
        """Test GET /api/settings/stripe with admin user"""
        response = requests.get(
            f"{BASE_URL}/api/settings/stripe",
            cookies={"session_token": ADMIN_SESSION_TOKEN}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        assert "stripe_api_key" in data, "Missing stripe_api_key in response"
        assert "is_configured" in data, "Missing is_configured in response"
        assert "is_live" in data, "Missing is_live in response"
        print(f"✓ GET /api/settings/stripe returns: {data}")
    
    def test_put_stripe_settings_invalid_key_format(self):
        """Test PUT /api/settings/stripe validates key format"""
        response = requests.put(
            f"{BASE_URL}/api/settings/stripe",
            params={"stripe_api_key": "invalid_key_123"},
            cookies={"session_token": ADMIN_SESSION_TOKEN}
        )
        assert response.status_code == 400, f"Expected 400, got {response.status_code}"
        data = response.json()
        assert "Invalid" in data.get("detail", ""), f"Expected validation error, got: {data}"
        print("✓ PUT /api/settings/stripe validates key format (400)")
    
    def test_put_stripe_settings_valid_test_key(self):
        """Test PUT /api/settings/stripe with valid test key"""
        response = requests.put(
            f"{BASE_URL}/api/settings/stripe",
            params={"stripe_api_key": "sk_test_iteration7_test"},
            cookies={"session_token": ADMIN_SESSION_TOKEN}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        assert data.get("updated") is True, f"Expected updated=True, got: {data}"
        assert data.get("is_live") is False, f"Expected is_live=False for test key, got: {data}"
        print(f"✓ PUT /api/settings/stripe with valid test key: {data}")
    
    def test_put_stripe_settings_valid_live_key(self):
        """Test PUT /api/settings/stripe with valid live key format"""
        response = requests.put(
            f"{BASE_URL}/api/settings/stripe",
            params={"stripe_api_key": "sk_live_iteration7_test"},
            cookies={"session_token": ADMIN_SESSION_TOKEN}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        assert data.get("updated") is True, f"Expected updated=True, got: {data}"
        assert data.get("is_live") is True, f"Expected is_live=True for live key, got: {data}"
        print(f"✓ PUT /api/settings/stripe with valid live key: {data}")
    
    def test_stripe_key_masked_in_response(self):
        """Test that Stripe key is masked in GET response"""
        # First set a key
        requests.put(
            f"{BASE_URL}/api/settings/stripe",
            params={"stripe_api_key": "sk_test_masking_test_12345"},
            cookies={"session_token": ADMIN_SESSION_TOKEN}
        )
        
        # Then get it back
        response = requests.get(
            f"{BASE_URL}/api/settings/stripe",
            cookies={"session_token": ADMIN_SESSION_TOKEN}
        )
        assert response.status_code == 200
        data = response.json()
        
        # Key should be masked with •••• and show last 4 chars
        key = data.get("stripe_api_key", "")
        assert "••••" in key, f"Key should be masked, got: {key}"
        assert key.endswith("2345"), f"Key should show last 4 chars, got: {key}"
        print(f"✓ Stripe key is masked: {key}")


class TestStripeSettingsNonAdmin:
    """Test Stripe settings with non-admin user"""
    
    def test_non_admin_cannot_get_stripe_settings(self):
        """Test that non-admin users cannot access Stripe settings"""
        response = requests.get(
            f"{BASE_URL}/api/settings/stripe",
            cookies={"session_token": USER_SESSION_TOKEN}
        )
        assert response.status_code == 403, f"Expected 403 for non-admin, got {response.status_code}"
        print("✓ Non-admin cannot GET Stripe settings (403)")
    
    def test_non_admin_cannot_update_stripe_settings(self):
        """Test that non-admin users cannot update Stripe settings"""
        response = requests.put(
            f"{BASE_URL}/api/settings/stripe",
            params={"stripe_api_key": "sk_test_123"},
            cookies={"session_token": USER_SESSION_TOKEN}
        )
        assert response.status_code == 403, f"Expected 403 for non-admin, got {response.status_code}"
        print("✓ Non-admin cannot PUT Stripe settings (403)")


class TestStripeEndpointStructure:
    """Test Stripe endpoint response structure"""
    
    def test_stripe_get_endpoint_exists(self):
        """Test that GET /api/settings/stripe endpoint exists"""
        response = requests.get(f"{BASE_URL}/api/settings/stripe")
        assert response.status_code != 404, "Stripe GET endpoint not found"
        print(f"✓ GET /api/settings/stripe endpoint exists (returns {response.status_code})")
    
    def test_stripe_put_endpoint_exists(self):
        """Test that PUT /api/settings/stripe endpoint exists"""
        response = requests.put(
            f"{BASE_URL}/api/settings/stripe",
            params={"stripe_api_key": "sk_test_123"}
        )
        assert response.status_code != 404, "Stripe PUT endpoint not found"
        print(f"✓ PUT /api/settings/stripe endpoint exists (returns {response.status_code})")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
