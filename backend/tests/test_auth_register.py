"""
Test authentication endpoints: login and registration
Tests for iteration 12 - Email/password login and signup functionality
"""
import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestAuthLogin:
    """Test email/password login functionality"""
    
    def test_login_with_valid_admin_credentials(self):
        """Test login with martin@irked.co.uk / Cossins114$"""
        response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={
                "email": "martin@irked.co.uk",
                "password": "Cossins114$"
            }
        )
        print(f"Login response status: {response.status_code}")
        print(f"Login response: {response.text[:500] if response.text else 'empty'}")
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "user" in data, "Response should contain 'user'"
        assert "session_token" in data, "Response should contain 'session_token'"
        assert data["user"]["email"] == "martin@irked.co.uk"
        assert data["user"]["role"] == "admin"
        print(f"✓ Login successful for admin user: {data['user']['name']}")
    
    def test_login_with_invalid_password(self):
        """Test login fails with wrong password"""
        response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={
                "email": "martin@irked.co.uk",
                "password": "wrongpassword"
            }
        )
        print(f"Invalid password response: {response.status_code}")
        
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        data = response.json()
        assert "detail" in data
        print(f"✓ Login correctly rejected with invalid password")
    
    def test_login_with_nonexistent_email(self):
        """Test login fails with non-existent email"""
        response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={
                "email": "nonexistent@example.com",
                "password": "anypassword"
            }
        )
        print(f"Non-existent email response: {response.status_code}")
        
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
        print(f"✓ Login correctly rejected for non-existent email")


class TestAuthRegister:
    """Test user registration functionality"""
    
    def test_register_new_user(self):
        """Test registering a new user with email/password"""
        unique_email = f"test_user_{uuid.uuid4().hex[:8]}@example.com"
        
        response = requests.post(
            f"{BASE_URL}/api/auth/register",
            json={
                "email": unique_email,
                "password": "TestPassword123!",
                "name": "Test User"
            }
        )
        print(f"Register response status: {response.status_code}")
        print(f"Register response: {response.text[:500] if response.text else 'empty'}")
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "user" in data, "Response should contain 'user'"
        assert "session_token" in data, "Response should contain 'session_token'"
        assert data["user"]["email"] == unique_email
        assert data["user"]["name"] == "Test User"
        assert data["user"]["role"] == "user"
        assert data["user"]["membership_tier"] == "free"
        print(f"✓ Registration successful for: {unique_email}")
        
        # Verify we can login with the new account
        login_response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={
                "email": unique_email,
                "password": "TestPassword123!"
            }
        )
        assert login_response.status_code == 200, "Should be able to login with new account"
        print(f"✓ Login with new account successful")
    
    def test_register_duplicate_email(self):
        """Test registration fails with existing email"""
        response = requests.post(
            f"{BASE_URL}/api/auth/register",
            json={
                "email": "martin@irked.co.uk",  # Already exists
                "password": "TestPassword123!",
                "name": "Duplicate User"
            }
        )
        print(f"Duplicate email response: {response.status_code}")
        
        assert response.status_code == 400, f"Expected 400, got {response.status_code}"
        data = response.json()
        assert "detail" in data
        assert "already exists" in data["detail"].lower()
        print(f"✓ Registration correctly rejected for duplicate email")
    
    def test_register_short_password(self):
        """Test registration fails with password < 8 characters"""
        unique_email = f"test_short_{uuid.uuid4().hex[:8]}@example.com"
        
        response = requests.post(
            f"{BASE_URL}/api/auth/register",
            json={
                "email": unique_email,
                "password": "short",  # Less than 8 chars
                "name": "Short Password User"
            }
        )
        print(f"Short password response: {response.status_code}")
        
        assert response.status_code == 400, f"Expected 400, got {response.status_code}"
        data = response.json()
        assert "detail" in data
        assert "8 characters" in data["detail"].lower()
        print(f"✓ Registration correctly rejected for short password")


class TestAuthSession:
    """Test session management after login"""
    
    def test_get_me_with_session(self):
        """Test /api/auth/me returns user info with valid session"""
        # First login
        login_response = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={
                "email": "martin@irked.co.uk",
                "password": "Cossins114$"
            }
        )
        assert login_response.status_code == 200
        session_token = login_response.json()["session_token"]
        
        # Get user info
        me_response = requests.get(
            f"{BASE_URL}/api/auth/me",
            headers={"Authorization": f"Bearer {session_token}"}
        )
        print(f"Get me response: {me_response.status_code}")
        
        assert me_response.status_code == 200
        data = me_response.json()
        assert data["email"] == "martin@irked.co.uk"
        print(f"✓ Session token works correctly")
    
    def test_get_me_without_session(self):
        """Test /api/auth/me fails without session"""
        response = requests.get(f"{BASE_URL}/api/auth/me")
        print(f"Get me without session: {response.status_code}")
        
        assert response.status_code == 401
        print(f"✓ Correctly requires authentication")


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
