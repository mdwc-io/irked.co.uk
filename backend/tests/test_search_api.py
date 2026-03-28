# Backend API Tests for Search Functionality
# Tests: Search endpoint /api/posts/search

import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')


class TestSearchAPI:
    """Tests for the search endpoint /api/posts/search"""
    
    def test_search_endpoint_exists(self):
        """Test GET /api/posts/search returns 200 with valid query"""
        response = requests.get(f"{BASE_URL}/api/posts/search?q=test")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        assert isinstance(data, list), "Search should return a list"
        print(f"Search endpoint returned {len(data)} results for 'test'")
    
    def test_search_returns_matching_posts(self):
        """Test search returns posts matching the query 'work'"""
        response = requests.get(f"{BASE_URL}/api/posts/search?q=work")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        assert isinstance(data, list), "Search should return a list"
        assert len(data) == 3, f"Expected 3 results for 'work', got {len(data)}"
        
        # Verify each result contains 'work' in title, excerpt, or content
        for post in data:
            has_match = (
                'work' in post.get('title', '').lower() or
                'work' in post.get('excerpt', '').lower() or
                'work' in post.get('content', '').lower()
            )
            assert has_match, f"Post '{post.get('title')}' doesn't contain 'work'"
        print(f"Search for 'work' returned {len(data)} matching posts")
    
    def test_search_case_insensitive(self):
        """Test search is case insensitive"""
        response_lower = requests.get(f"{BASE_URL}/api/posts/search?q=parking")
        response_upper = requests.get(f"{BASE_URL}/api/posts/search?q=PARKING")
        
        assert response_lower.status_code == 200
        assert response_upper.status_code == 200
        
        data_lower = response_lower.json()
        data_upper = response_upper.json()
        
        assert len(data_lower) == len(data_upper), "Case insensitive search should return same results"
        print(f"Case insensitive search working: {len(data_lower)} results")
    
    def test_search_no_results(self):
        """Test search returns empty list for non-matching query"""
        response = requests.get(f"{BASE_URL}/api/posts/search?q=xyznonexistent123")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        assert isinstance(data, list), "Search should return a list"
        assert len(data) == 0, f"Expected 0 results, got {len(data)}"
        print("Search correctly returns empty list for non-matching query")
    
    def test_search_requires_query_param(self):
        """Test search requires 'q' query parameter"""
        response = requests.get(f"{BASE_URL}/api/posts/search")
        # Should return 422 (validation error) when q is missing
        assert response.status_code == 422, f"Expected 422, got {response.status_code}"
        print("Search correctly requires 'q' parameter")
    
    def test_search_pagination(self):
        """Test search supports skip and limit parameters"""
        # First get all results
        response_all = requests.get(f"{BASE_URL}/api/posts/search?q=the&limit=100")
        assert response_all.status_code == 200
        all_results = response_all.json()
        
        # Then get with limit
        response_limited = requests.get(f"{BASE_URL}/api/posts/search?q=the&limit=2")
        assert response_limited.status_code == 200
        limited_results = response_limited.json()
        
        assert len(limited_results) <= 2, f"Limit not respected: got {len(limited_results)}"
        print(f"Pagination working: {len(all_results)} total, {len(limited_results)} with limit=2")
    
    def test_search_result_structure(self):
        """Test search results have expected fields"""
        response = requests.get(f"{BASE_URL}/api/posts/search?q=parking")
        assert response.status_code == 200
        data = response.json()
        
        if len(data) > 0:
            post = data[0]
            # Check required fields for search results
            required_fields = ['post_id', 'title', 'excerpt', 'content', 'category']
            for field in required_fields:
                assert field in post, f"Missing field '{field}' in search result"
            print(f"Search result has all required fields: {required_fields}")
        else:
            pytest.skip("No results to verify structure")
    
    def test_search_only_published_posts(self):
        """Test search only returns published posts"""
        response = requests.get(f"{BASE_URL}/api/posts/search?q=the")
        assert response.status_code == 200
        data = response.json()
        
        for post in data:
            assert post.get('is_published', True), f"Unpublished post in results: {post.get('title')}"
        print(f"All {len(data)} search results are published posts")


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
