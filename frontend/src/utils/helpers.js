// Utility helper functions

/**
 * Calculate reading time based on word count
 * Average reading speed: 200-250 words per minute
 * @param {string} content - The text content
 * @returns {string} - Reading time in minutes (e.g., "3 min read")
 */
export const calculateReadingTime = (content) => {
  if (!content) return '1 min read';
  
  const wordsPerMinute = 200;
  const wordCount = content.trim().split(/\s+/).length;
  const minutes = Math.ceil(wordCount / wordsPerMinute);
  
  return `${minutes} min read`;
};

/**
 * Format a number for display (e.g., 1500 -> 1.5k)
 * @param {number} num - The number to format
 * @returns {string} - Formatted number
 */
export const formatNumber = (num) => {
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1) + 'm';
  }
  if (num >= 1000) {
    return (num / 1000).toFixed(1) + 'k';
  }
  return num.toString();
};

/**
 * Share URL helpers
 */
export const shareUrls = {
  twitter: (url, text) => {
    return `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
  },
  linkedin: (url, _title) => {
    return `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;
  },
  facebook: (url) => {
    return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
  }
};
