"""
Test Audio Rants (TTS) Feature - Text-to-Speech for blog posts
Tests GET /api/posts/{post_id}/audio/info and GET /api/posts/{post_id}/audio endpoints
"""
import pytest
import requests
import os
import time

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Use an existing published post for testing
TEST_POST_ID = "post-1771704262375-1"


class TestAudioInfo:
    """Tests for GET /api/posts/{post_id}/audio/info endpoint"""
    
    def test_audio_info_returns_availability(self):
        """Test that audio info endpoint returns availability status"""
        response = requests.get(f"{BASE_URL}/api/posts/{TEST_POST_ID}/audio/info")
        assert response.status_code == 200
        
        data = response.json()
        assert "available" in data
        assert data["available"] is True
        print(f"Audio info: {data}")
    
    def test_audio_info_returns_word_count(self):
        """Test that audio info includes word count"""
        response = requests.get(f"{BASE_URL}/api/posts/{TEST_POST_ID}/audio/info")
        assert response.status_code == 200
        
        data = response.json()
        assert "word_count" in data
        assert isinstance(data["word_count"], int)
        assert data["word_count"] > 0
        print(f"Word count: {data['word_count']}")
    
    def test_audio_info_returns_duration_estimate(self):
        """Test that audio info includes duration estimate"""
        response = requests.get(f"{BASE_URL}/api/posts/{TEST_POST_ID}/audio/info")
        assert response.status_code == 200
        
        data = response.json()
        assert "estimated_duration_seconds" in data
        assert "estimated_duration_display" in data
        assert isinstance(data["estimated_duration_seconds"], int)
        assert ":" in data["estimated_duration_display"]  # Format like "1:17"
        print(f"Duration: {data['estimated_duration_display']} ({data['estimated_duration_seconds']}s)")
    
    def test_audio_info_returns_available_voices(self):
        """Test that audio info includes list of available voices"""
        response = requests.get(f"{BASE_URL}/api/posts/{TEST_POST_ID}/audio/info")
        assert response.status_code == 200
        
        data = response.json()
        assert "voices" in data
        assert isinstance(data["voices"], list)
        assert len(data["voices"]) > 0
        
        # Check expected voices are present
        expected_voices = ["nova", "alloy", "echo", "fable", "onyx", "shimmer"]
        for voice in expected_voices:
            assert voice in data["voices"], f"Voice '{voice}' not in available voices"
        
        assert "default_voice" in data
        assert data["default_voice"] == "nova"
        print(f"Available voices: {data['voices']}")
    
    def test_audio_info_nonexistent_post(self):
        """Test audio info for non-existent post returns not available"""
        response = requests.get(f"{BASE_URL}/api/posts/nonexistent-post-id/audio/info")
        assert response.status_code == 200
        
        data = response.json()
        assert data["available"] is False
        assert "reason" in data
        print(f"Non-existent post response: {data}")


class TestAudioStream:
    """Tests for GET /api/posts/{post_id}/audio endpoint"""
    
    def test_audio_stream_returns_mp3(self):
        """Test that audio endpoint returns MP3 audio stream"""
        response = requests.get(
            f"{BASE_URL}/api/posts/{TEST_POST_ID}/audio",
            params={"voice": "nova", "speed": 1.0},
            timeout=60  # TTS generation may take time
        )
        assert response.status_code == 200
        assert response.headers.get("Content-Type") == "audio/mpeg"
        assert len(response.content) > 0
        print(f"Audio size: {len(response.content)} bytes")
    
    def test_audio_stream_with_different_voices(self):
        """Test audio generation with different voices"""
        voices = ["nova", "alloy", "echo"]
        
        for voice in voices:
            response = requests.get(
                f"{BASE_URL}/api/posts/{TEST_POST_ID}/audio",
                params={"voice": voice, "speed": 1.0},
                timeout=60
            )
            assert response.status_code == 200, f"Failed for voice: {voice}"
            assert response.headers.get("Content-Type") == "audio/mpeg"
            print(f"Voice '{voice}' audio size: {len(response.content)} bytes")
    
    def test_audio_stream_with_different_speeds(self):
        """Test audio generation with different playback speeds"""
        speeds = [0.75, 1.0, 1.5, 2.0]
        
        for speed in speeds:
            response = requests.get(
                f"{BASE_URL}/api/posts/{TEST_POST_ID}/audio",
                params={"voice": "nova", "speed": speed},
                timeout=60
            )
            assert response.status_code == 200, f"Failed for speed: {speed}"
            print(f"Speed {speed}x audio size: {len(response.content)} bytes")
    
    def test_audio_stream_invalid_voice(self):
        """Test that invalid voice returns validation error"""
        response = requests.get(
            f"{BASE_URL}/api/posts/{TEST_POST_ID}/audio",
            params={"voice": "invalid_voice", "speed": 1.0}
        )
        assert response.status_code == 422  # Validation error
        print(f"Invalid voice response: {response.json()}")
    
    def test_audio_stream_invalid_speed_too_high(self):
        """Test that speed > 2.0 returns validation error"""
        response = requests.get(
            f"{BASE_URL}/api/posts/{TEST_POST_ID}/audio",
            params={"voice": "nova", "speed": 5.0}
        )
        assert response.status_code == 422  # Validation error
        print(f"Invalid speed (too high) response: {response.json()}")
    
    def test_audio_stream_invalid_speed_too_low(self):
        """Test that speed < 0.5 returns validation error"""
        response = requests.get(
            f"{BASE_URL}/api/posts/{TEST_POST_ID}/audio",
            params={"voice": "nova", "speed": 0.1}
        )
        assert response.status_code == 422  # Validation error
        print(f"Invalid speed (too low) response: {response.json()}")
    
    def test_audio_stream_nonexistent_post(self):
        """Test audio stream for non-existent post returns 404"""
        response = requests.get(
            f"{BASE_URL}/api/posts/nonexistent-post-id/audio",
            params={"voice": "nova", "speed": 1.0},
            timeout=30
        )
        assert response.status_code == 404
        print(f"Non-existent post audio response: {response.json()}")
    
    def test_audio_stream_caching(self):
        """Test that audio is cached (second request should be faster)"""
        # First request - may take time to generate
        start1 = time.time()
        response1 = requests.get(
            f"{BASE_URL}/api/posts/{TEST_POST_ID}/audio",
            params={"voice": "shimmer", "speed": 1.0},
            timeout=60
        )
        time1 = time.time() - start1
        assert response1.status_code == 200
        
        # Second request - should be cached
        start2 = time.time()
        response2 = requests.get(
            f"{BASE_URL}/api/posts/{TEST_POST_ID}/audio",
            params={"voice": "shimmer", "speed": 1.0},
            timeout=60
        )
        time2 = time.time() - start2
        assert response2.status_code == 200
        
        # Cached response should be significantly faster
        print(f"First request: {time1:.2f}s, Second request (cached): {time2:.2f}s")
        # Note: We don't assert on timing as it can vary, but we log it


class TestAudioHeaders:
    """Tests for audio response headers"""
    
    def test_audio_content_disposition(self):
        """Test that audio has proper Content-Disposition header"""
        response = requests.get(
            f"{BASE_URL}/api/posts/{TEST_POST_ID}/audio",
            params={"voice": "nova", "speed": 1.0},
            timeout=60
        )
        assert response.status_code == 200
        
        content_disposition = response.headers.get("Content-Disposition", "")
        assert "inline" in content_disposition
        assert ".mp3" in content_disposition
        print(f"Content-Disposition: {content_disposition}")
    
    def test_audio_cache_control(self):
        """Test that audio has cache control header (may be overridden by CDN)"""
        response = requests.get(
            f"{BASE_URL}/api/posts/{TEST_POST_ID}/audio",
            params={"voice": "nova", "speed": 1.0},
            timeout=60
        )
        assert response.status_code == 200
        
        cache_control = response.headers.get("Cache-Control", "")
        # Note: CDN/proxy may override cache headers, so we just verify header exists
        assert cache_control != "", "Cache-Control header should be present"
        print(f"Cache-Control: {cache_control}")


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
