# Backend API Tests for Irked.co.uk
# Tests: Health check, Posts API, Contact API, Auth endpoints

import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestHealthAndPosts:
    """Tests for public endpoints - Posts API"""
    
    def test_health_posts_endpoint(self):
        """Test GET /api/posts returns 200"""
        response = requests.get(f"{BASE_URL}/api/posts")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        assert isinstance(data, list), "Posts should return a list"
        print(f"Posts endpoint returned {len(data)} posts")
    
    def test_posts_with_pagination(self):
        """Test posts pagination parameters"""
        response = requests.get(f"{BASE_URL}/api/posts?skip=0&limit=5")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        assert isinstance(data, list), "Posts should return a list"
        assert len(data) <= 5, "Limit should be respected"
    
    def test_posts_with_category_filter(self):
        """Test posts category filter"""
        response = requests.get(f"{BASE_URL}/api/posts?category=Life observations")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        assert isinstance(data, list), "Posts should return a list"


class TestAuthEndpoints:
    """Tests for auth endpoints"""
    
    def test_auth_me_without_session(self):
        """Test GET /api/auth/me without session returns 401"""
        response = requests.get(f"{BASE_URL}/api/auth/me")
        # Should return 401 when not authenticated
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
    
    def test_logout_without_session(self):
        """Test POST /api/auth/logout without session"""
        response = requests.post(f"{BASE_URL}/api/auth/logout")
        # Should return 401 when not authenticated
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"


class TestContactAPI:
    """Tests for contact form submission"""
    
    def test_contact_form_submission(self):
        """Test POST /api/contact with valid data"""
        contact_data = {
            "name": "TEST_User",
            "email": "test@example.com",
            "message": "This is a test message from automated testing"
        }
        response = requests.post(
            f"{BASE_URL}/api/contact",
            json=contact_data,
            headers={"Content-Type": "application/json"}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        assert "message" in data, "Response should contain message"
        print(f"Contact form response: {data}")
    
    def test_contact_form_missing_fields(self):
        """Test POST /api/contact with missing fields"""
        contact_data = {
            "name": "TEST_User"
            # Missing email and message
        }
        response = requests.post(
            f"{BASE_URL}/api/contact",
            json=contact_data,
            headers={"Content-Type": "application/json"}
        )
        # Should return 422 for validation error
        assert response.status_code == 422, f"Expected 422, got {response.status_code}"


class TestPostsProtectedEndpoints:
    """Tests for protected post endpoints (require auth)"""
    
    def test_post_creation_requires_auth(self):
        """Test POST /api/posts requires authentication"""
        post_data = {
            "title": "TEST_Post Title",
            "excerpt": "Test excerpt",
            "content": "Test content",
            "category": "Life observations",
            "is_premium": False
        }
        response = requests.post(
            f"{BASE_URL}/api/posts",
            json=post_data,
            headers={"Content-Type": "application/json"}
        )
        # Should return 401 (unauthorized) or 422 (validation before auth check)
        assert response.status_code in [401, 422], f"Expected 401 or 422, got {response.status_code}"
    
    def test_get_single_post_not_found(self):
        """Test GET /api/posts/{post_id} for non-existent post"""
        response = requests.get(f"{BASE_URL}/api/posts/non_existent_post_id")
        assert response.status_code == 404, f"Expected 404, got {response.status_code}"
    
    def test_like_post_requires_auth(self):
        """Test POST /api/posts/{post_id}/like requires auth"""
        response = requests.post(f"{BASE_URL}/api/posts/some_post_id/like")
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
    
    def test_bookmark_post_requires_auth(self):
        """Test POST /api/posts/{post_id}/bookmark requires auth"""
        response = requests.post(f"{BASE_URL}/api/posts/some_post_id/bookmark")
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"


class TestCommentsEndpoints:
    """Tests for comments endpoints"""
    
    def test_get_comments_empty_post(self):
        """Test GET /api/posts/{post_id}/comments for post without comments"""
        response = requests.get(f"{BASE_URL}/api/posts/test_post_id/comments")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        assert isinstance(data, list), "Comments should return a list"
    
    def test_create_comment_requires_auth(self):
        """Test POST /api/posts/{post_id}/comments requires auth"""
        comment_data = {"content": "Test comment"}
        response = requests.post(
            f"{BASE_URL}/api/posts/some_post_id/comments",
            json=comment_data,
            headers={"Content-Type": "application/json"}
        )
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"


class TestUserEndpoints:
    """Tests for user profile endpoints"""
    
    def test_get_user_profile_not_found(self):
        """Test GET /api/users/{user_id} for non-existent user"""
        response = requests.get(f"{BASE_URL}/api/users/non_existent_user_id")
        assert response.status_code == 404, f"Expected 404, got {response.status_code}"
    
    def test_get_user_posts(self):
        """Test GET /api/users/{user_id}/posts"""
        response = requests.get(f"{BASE_URL}/api/users/some_user_id/posts")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        assert isinstance(data, list), "User posts should return a list"


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
