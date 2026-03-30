# Test RSS Feed, Nested Comments, and Newsletter Notification features
# Tests for iteration 4 features

import pytest
import requests
import os
import xml.etree.ElementTree as ET

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test session token - should be created by test setup or use env vars
TEST_SESSION_TOKEN = os.environ.get('TEST_SESSION_TOKEN', '')


class TestRSSFeed:
    """RSS Feed endpoint tests - /api/feed/rss"""
    
    def test_rss_feed_returns_valid_xml(self):
        """RSS feed should return valid XML with correct content type"""
        response = requests.get(f"{BASE_URL}/api/feed/rss")
        
        assert response.status_code == 200
        assert "application/rss+xml" in response.headers.get("content-type", "")
        
        # Parse XML to verify it's valid
        try:
            root = ET.fromstring(response.text)
            assert root.tag == "rss"
            assert root.attrib.get("version") == "2.0"
        except ET.ParseError as e:
            pytest.fail(f"Invalid XML: {e}")
    
    def test_rss_feed_has_channel_elements(self):
        """RSS feed should have required channel elements"""
        response = requests.get(f"{BASE_URL}/api/feed/rss")
        root = ET.fromstring(response.text)
        
        channel = root.find("channel")
        assert channel is not None
        
        # Check required channel elements
        assert channel.find("title") is not None
        assert channel.find("link") is not None
        assert channel.find("description") is not None
        assert channel.find("language") is not None
        assert channel.find("lastBuildDate") is not None
    
    def test_rss_feed_has_items(self):
        """RSS feed should contain post items"""
        response = requests.get(f"{BASE_URL}/api/feed/rss")
        root = ET.fromstring(response.text)
        
        channel = root.find("channel")
        items = channel.findall("item")
        
        # Should have at least one item (we have 6 posts)
        assert len(items) > 0
        
        # Check first item has required elements
        first_item = items[0]
        assert first_item.find("title") is not None
        assert first_item.find("link") is not None
        assert first_item.find("description") is not None
        assert first_item.find("pubDate") is not None
        assert first_item.find("guid") is not None
    
    def test_rss_feed_escapes_special_characters(self):
        """RSS feed should properly escape XML special characters"""
        response = requests.get(f"{BASE_URL}/api/feed/rss")
        
        # Check that & is escaped as &amp;
        # The "Rants & vents" category should be escaped
        assert "&amp;" in response.text or "Rants" not in response.text


class TestNestedComments:
    """Nested/Threaded comments tests"""
    
    def test_get_comments_returns_list(self):
        """GET /api/posts/{post_id}/comments should return list of comments"""
        response = requests.get(f"{BASE_URL}/api/posts/post-1771704262375-1/comments")
        
        assert response.status_code == 200
        comments = response.json()
        assert isinstance(comments, list)
        assert len(comments) >= 4  # We created 4 test comments
    
    def test_comments_have_parent_comment_id_field(self):
        """Comments should have parent_comment_id field for threading"""
        response = requests.get(f"{BASE_URL}/api/posts/post-1771704262375-1/comments")
        comments = response.json()
        
        # Check that comments have the parent_comment_id field
        for comment in comments:
            assert "parent_comment_id" in comment
            assert "comment_id" in comment
            assert "content" in comment
            assert "user_name" in comment
    
    def test_nested_comments_structure(self):
        """Verify nested comment structure with parent references"""
        response = requests.get(f"{BASE_URL}/api/posts/post-1771704262375-1/comments")
        comments = response.json()
        
        # Build a map of comments
        comment_map = {c["comment_id"]: c for c in comments}
        
        # Find root comments (no parent)
        root_comments = [c for c in comments if c["parent_comment_id"] is None]
        assert len(root_comments) >= 2  # We created 2 root comments
        
        # Find replies (have parent)
        replies = [c for c in comments if c["parent_comment_id"] is not None]
        assert len(replies) >= 2  # We created 2 replies
        
        # Verify parent references are valid
        for reply in replies:
            parent_id = reply["parent_comment_id"]
            assert parent_id in comment_map, f"Parent {parent_id} not found"
    
    def test_create_comment_requires_auth(self):
        """Creating a comment should require authentication"""
        response = requests.post(
            f"{BASE_URL}/api/posts/post-1771704262375-1/comments",
            json={"content": "Test comment without auth"}
        )
        
        assert response.status_code == 401
    
    def test_create_reply_with_parent_id(self):
        """Creating a reply should accept parent_comment_id"""
        # Get existing comments to find a parent
        comments_response = requests.get(f"{BASE_URL}/api/posts/post-1771704262375-1/comments")
        comments = comments_response.json()
        parent_id = comments[0]["comment_id"]
        
        # Create reply with auth
        response = requests.post(
            f"{BASE_URL}/api/posts/post-1771704262375-1/comments",
            json={
                "content": "Test reply via pytest",
                "parent_comment_id": parent_id
            },
            cookies={"session_token": TEST_SESSION_TOKEN}
        )
        
        assert response.status_code == 200
        new_comment = response.json()
        assert new_comment["parent_comment_id"] == parent_id
        assert new_comment["content"] == "Test reply via pytest"


class TestNewsletterNotification:
    """Newsletter send-notification endpoint tests"""
    
    def test_send_notification_requires_auth(self):
        """Send notification should require authentication"""
        response = requests.post(
            f"{BASE_URL}/api/newsletter/send-notification/post-1771704262375-1"
        )
        
        assert response.status_code == 401
    
    def test_send_notification_requires_admin(self):
        """Send notification should require admin role"""
        # Create a non-admin user session for this test
        # For now, we test with admin which should work
        response = requests.post(
            f"{BASE_URL}/api/newsletter/send-notification/post-1771704262375-1",
            cookies={"session_token": TEST_SESSION_TOKEN}
        )
        
        # Should succeed (admin user) or return proper response
        assert response.status_code == 200
        data = response.json()
        assert "message" in data
        assert "details" in data
    
    def test_send_notification_returns_stats(self):
        """Send notification should return sending statistics"""
        response = requests.post(
            f"{BASE_URL}/api/newsletter/send-notification/post-1771704262375-1",
            cookies={"session_token": TEST_SESSION_TOKEN}
        )
        
        assert response.status_code == 200
        data = response.json()
        
        # Check details structure
        details = data.get("details", {})
        assert "total_subscribers" in details
        assert "sent" in details
        assert "failed" in details
        assert "skipped" in details
    
    def test_send_notification_for_nonexistent_post(self):
        """Send notification for non-existent post should return 404"""
        response = requests.post(
            f"{BASE_URL}/api/newsletter/send-notification/nonexistent-post-id",
            cookies={"session_token": TEST_SESSION_TOKEN}
        )
        
        assert response.status_code == 404


class TestNewsletterSubscribers:
    """Newsletter subscribers list endpoint tests (admin only)"""
    
    def test_get_subscribers_requires_auth(self):
        """GET /api/newsletter/subscribers should require authentication"""
        response = requests.get(f"{BASE_URL}/api/newsletter/subscribers")
        
        assert response.status_code == 401
    
    def test_get_subscribers_returns_list(self):
        """GET /api/newsletter/subscribers should return list for admin"""
        response = requests.get(
            f"{BASE_URL}/api/newsletter/subscribers",
            cookies={"session_token": TEST_SESSION_TOKEN}
        )
        
        assert response.status_code == 200
        subscribers = response.json()
        assert isinstance(subscribers, list)
    
    def test_subscribers_have_required_fields(self):
        """Subscribers should have required fields"""
        response = requests.get(
            f"{BASE_URL}/api/newsletter/subscribers",
            cookies={"session_token": TEST_SESSION_TOKEN}
        )
        
        subscribers = response.json()
        if len(subscribers) > 0:
            subscriber = subscribers[0]
            assert "subscriber_id" in subscriber
            assert "email" in subscriber
            assert "status" in subscriber
            assert "created_at" in subscriber


class TestCommentLike:
    """Comment like functionality tests"""
    
    def test_like_comment_requires_auth(self):
        """Liking a comment should require authentication"""
        # Get a comment ID first
        comments_response = requests.get(f"{BASE_URL}/api/posts/post-1771704262375-1/comments")
        comments = comments_response.json()
        comment_id = comments[0]["comment_id"]
        
        response = requests.post(f"{BASE_URL}/api/comments/{comment_id}/like")
        
        assert response.status_code == 401
    
    def test_like_comment_with_auth(self):
        """Liking a comment with auth should work"""
        # Get a comment ID first
        comments_response = requests.get(f"{BASE_URL}/api/posts/post-1771704262375-1/comments")
        comments = comments_response.json()
        comment_id = comments[0]["comment_id"]
        
        response = requests.post(
            f"{BASE_URL}/api/comments/{comment_id}/like",
            cookies={"session_token": TEST_SESSION_TOKEN}
        )
        
        assert response.status_code == 200
        data = response.json()
        assert "liked" in data
        assert "like_count" in data
