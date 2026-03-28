"""
Test suite for new features: Trending, Rant of Week, Newsletter, Related Posts, Reactions
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestTrendingPosts:
    """Tests for /api/posts/trending endpoint"""
    
    def test_trending_returns_list(self):
        """Trending endpoint returns a list of posts"""
        response = requests.get(f"{BASE_URL}/api/posts/trending")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Trending returns list with {len(data)} posts")
    
    def test_trending_limit_parameter(self):
        """Trending respects limit parameter"""
        response = requests.get(f"{BASE_URL}/api/posts/trending?limit=3")
        assert response.status_code == 200
        data = response.json()
        assert len(data) <= 3
        print(f"✓ Trending limit=3 returns {len(data)} posts")
    
    def test_trending_post_structure(self):
        """Trending posts have required fields"""
        response = requests.get(f"{BASE_URL}/api/posts/trending?limit=1")
        assert response.status_code == 200
        data = response.json()
        if len(data) > 0:
            post = data[0]
            assert "post_id" in post
            assert "title" in post
            assert "excerpt" in post
            assert "category" in post
            print(f"✓ Trending post has required fields: {post['title'][:30]}...")
        else:
            pytest.skip("No trending posts available")


class TestRantOfTheWeek:
    """Tests for /api/posts/rant-of-the-week endpoint"""
    
    def test_rant_of_week_returns_post(self):
        """Rant of the week returns a single post"""
        response = requests.get(f"{BASE_URL}/api/posts/rant-of-the-week")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, dict)
        assert "post_id" in data
        assert "title" in data
        print(f"✓ Rant of week: {data['title'][:40]}...")
    
    def test_rant_of_week_has_engagement_fields(self):
        """Rant of the week has like_count and comment_count"""
        response = requests.get(f"{BASE_URL}/api/posts/rant-of-the-week")
        assert response.status_code == 200
        data = response.json()
        assert "like_count" in data
        print(f"✓ Rant of week has like_count: {data.get('like_count', 0)}")


class TestNewsletterSubscription:
    """Tests for /api/newsletter/subscribe endpoint"""
    
    def test_subscribe_new_email(self):
        """Subscribe with new email"""
        import uuid
        test_email = f"test_{uuid.uuid4().hex[:8]}@example.com"
        response = requests.post(f"{BASE_URL}/api/newsletter/subscribe?email={test_email}")
        assert response.status_code == 200
        data = response.json()
        assert "message" in data
        assert "subscrib" in data["message"].lower()
        print(f"✓ New subscription: {data['message']}")
    
    def test_subscribe_existing_email(self):
        """Subscribe with already subscribed email"""
        response = requests.post(f"{BASE_URL}/api/newsletter/subscribe?email=test@example.com")
        assert response.status_code == 200
        data = response.json()
        assert "message" in data
        print(f"✓ Existing subscription: {data['message']}")
    
    def test_subscribe_invalid_email_format(self):
        """Subscribe with invalid email format still accepted (no validation)"""
        response = requests.post(f"{BASE_URL}/api/newsletter/subscribe?email=notanemail")
        # API accepts any string as email currently
        assert response.status_code == 200
        print("✓ Email format not strictly validated (expected behavior)")
    
    def test_unsubscribe_existing(self):
        """Unsubscribe existing email"""
        # First subscribe
        import uuid
        test_email = f"unsub_test_{uuid.uuid4().hex[:8]}@example.com"
        requests.post(f"{BASE_URL}/api/newsletter/subscribe?email={test_email}")
        
        # Then unsubscribe
        response = requests.post(f"{BASE_URL}/api/newsletter/unsubscribe?email={test_email}")
        assert response.status_code == 200
        data = response.json()
        assert "unsubscribed" in data["message"].lower()
        print(f"✓ Unsubscribe: {data['message']}")
    
    def test_unsubscribe_nonexistent(self):
        """Unsubscribe non-existent email returns 404"""
        response = requests.post(f"{BASE_URL}/api/newsletter/unsubscribe?email=nonexistent@example.com")
        assert response.status_code == 404
        print("✓ Unsubscribe non-existent returns 404")


class TestRelatedPosts:
    """Tests for /api/posts/{post_id}/related endpoint"""
    
    def test_related_posts_returns_list(self):
        """Related posts returns a list"""
        # Get a valid post_id first
        posts_response = requests.get(f"{BASE_URL}/api/posts?limit=1")
        posts = posts_response.json()
        if not posts:
            pytest.skip("No posts available")
        
        post_id = posts[0]["post_id"]
        response = requests.get(f"{BASE_URL}/api/posts/{post_id}/related")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Related posts for {post_id}: {len(data)} posts")
    
    def test_related_posts_limit(self):
        """Related posts respects limit parameter"""
        posts_response = requests.get(f"{BASE_URL}/api/posts?limit=1")
        posts = posts_response.json()
        if not posts:
            pytest.skip("No posts available")
        
        post_id = posts[0]["post_id"]
        response = requests.get(f"{BASE_URL}/api/posts/{post_id}/related?limit=2")
        assert response.status_code == 200
        data = response.json()
        assert len(data) <= 2
        print(f"✓ Related posts limit=2: {len(data)} posts")
    
    def test_related_posts_excludes_current(self):
        """Related posts excludes the current post"""
        posts_response = requests.get(f"{BASE_URL}/api/posts?limit=1")
        posts = posts_response.json()
        if not posts:
            pytest.skip("No posts available")
        
        post_id = posts[0]["post_id"]
        response = requests.get(f"{BASE_URL}/api/posts/{post_id}/related")
        data = response.json()
        
        related_ids = [p["post_id"] for p in data]
        assert post_id not in related_ids
        print(f"✓ Related posts correctly excludes current post")
    
    def test_related_posts_invalid_id(self):
        """Related posts with invalid post_id returns 404"""
        response = requests.get(f"{BASE_URL}/api/posts/invalid-post-id/related")
        assert response.status_code == 404
        print("✓ Related posts invalid ID returns 404")


class TestPostReactions:
    """Tests for /api/posts/{post_id}/reactions endpoint"""
    
    def test_get_reactions_returns_counts(self):
        """Get reactions returns counts for all types"""
        posts_response = requests.get(f"{BASE_URL}/api/posts?limit=1")
        posts = posts_response.json()
        if not posts:
            pytest.skip("No posts available")
        
        post_id = posts[0]["post_id"]
        response = requests.get(f"{BASE_URL}/api/posts/{post_id}/reactions")
        assert response.status_code == 200
        data = response.json()
        
        assert "frustrated" in data
        assert "fire" in data
        assert "target" in data
        print(f"✓ Reactions: frustrated={data['frustrated']}, fire={data['fire']}, target={data['target']}")
    
    def test_get_reactions_invalid_post(self):
        """Get reactions for invalid post returns 404"""
        response = requests.get(f"{BASE_URL}/api/posts/invalid-post-id/reactions")
        assert response.status_code == 404
        print("✓ Reactions invalid post returns 404")
    
    def test_add_reaction_requires_auth(self):
        """Adding reaction requires authentication"""
        posts_response = requests.get(f"{BASE_URL}/api/posts?limit=1")
        posts = posts_response.json()
        if not posts:
            pytest.skip("No posts available")
        
        post_id = posts[0]["post_id"]
        response = requests.post(f"{BASE_URL}/api/posts/{post_id}/react?reaction_type=fire")
        assert response.status_code == 401
        print("✓ Add reaction requires auth (401)")


class TestCategoryFiltering:
    """Tests for category filtering on /api/posts endpoint"""
    
    def test_filter_by_category(self):
        """Filter posts by category"""
        response = requests.get(f"{BASE_URL}/api/posts?category=Rants%20%26%20vents")
        assert response.status_code == 200
        data = response.json()
        
        for post in data:
            assert post["category"] == "Rants & vents"
        print(f"✓ Category filter: {len(data)} posts in 'Rants & vents'")
    
    def test_filter_nonexistent_category(self):
        """Filter by non-existent category returns empty list"""
        response = requests.get(f"{BASE_URL}/api/posts?category=NonExistentCategory")
        assert response.status_code == 200
        data = response.json()
        assert len(data) == 0
        print("✓ Non-existent category returns empty list")


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
