// API Service for Irked
const API_URL = process.env.REACT_APP_BACKEND_URL;

// Helper for fetch with credentials
const fetchWithAuth = async (endpoint, options = {}) => {
  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });
  
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Request failed' }));
    throw new Error(error.detail || 'Request failed');
  }
  
  return response.json();
};

// Posts API
export const postsApi = {
  getAll: async (category = null, skip = 0, limit = 20) => {
    const params = new URLSearchParams({ skip, limit });
    if (category) params.append('category', category);
    return fetchWithAuth(`/api/posts?${params}`);
  },
  
  search: async (query, skip = 0, limit = 20) => {
    const params = new URLSearchParams({ q: query, skip, limit });
    const response = await fetch(`${API_URL}/api/posts/search?${params}`);
    if (!response.ok) throw new Error('Search failed');
    return response.json();
  },
  
  getById: async (postId) => {
    return fetchWithAuth(`/api/posts/${postId}`);
  },
  
  create: async (postData) => {
    return fetchWithAuth('/api/posts', {
      method: 'POST',
      body: JSON.stringify(postData),
    });
  },
  
  update: async (postId, postData) => {
    return fetchWithAuth(`/api/posts/${postId}`, {
      method: 'PUT',
      body: JSON.stringify(postData),
    });
  },
  
  delete: async (postId) => {
    return fetchWithAuth(`/api/posts/${postId}`, {
      method: 'DELETE',
    });
  },
  
  toggleLike: async (postId) => {
    return fetchWithAuth(`/api/posts/${postId}/like`, {
      method: 'POST',
    });
  },
  
  toggleBookmark: async (postId) => {
    return fetchWithAuth(`/api/posts/${postId}/bookmark`, {
      method: 'POST',
    });
  },
  
  getBookmarks: async () => {
    return fetchWithAuth('/api/posts/bookmarks/my');
  },
};

// Comments API
export const commentsApi = {
  getByPost: async (postId) => {
    return fetchWithAuth(`/api/posts/${postId}/comments`);
  },
  
  create: async (postId, content, parentCommentId = null) => {
    return fetchWithAuth(`/api/posts/${postId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ content, parent_comment_id: parentCommentId }),
    });
  },
  
  update: async (commentId, content) => {
    return fetchWithAuth(`/api/comments/${commentId}`, {
      method: 'PUT',
      body: JSON.stringify({ content }),
    });
  },
  
  delete: async (commentId) => {
    return fetchWithAuth(`/api/comments/${commentId}`, {
      method: 'DELETE',
    });
  },
  
  toggleLike: async (commentId) => {
    return fetchWithAuth(`/api/comments/${commentId}/like`, {
      method: 'POST',
    });
  },
};

// Users API
export const usersApi = {
  getProfile: async (userId) => {
    return fetchWithAuth(`/api/users/${userId}`);
  },
  
  getPosts: async (userId, skip = 0, limit = 20) => {
    return fetchWithAuth(`/api/users/${userId}/posts?skip=${skip}&limit=${limit}`);
  },
  
  updateProfile: async (name, picture) => {
    const params = new URLSearchParams();
    if (name) params.append('name', name);
    if (picture) params.append('picture', picture);
    return fetchWithAuth(`/api/users/me?${params}`, {
      method: 'PUT',
    });
  },
};

// Contact API
export const contactApi = {
  submit: async (name, email, message) => {
    return fetchWithAuth('/api/contact', {
      method: 'POST',
      body: JSON.stringify({ name, email, message }),
    });
  },
};

// Payments API
export const paymentsApi = {
  createSubscription: async (tier) => {
    const response = await fetch(`${API_URL}/api/payments/subscription`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tier }),
    });
    if (!response.ok) throw new Error('Payment failed');
    const data = await response.json();
    return { checkout_url: data.url, session_id: data.session_id };
  },
  
  createTip: async (amount, postId = null) => {
    const response = await fetch(`${API_URL}/api/payments/tip`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount, post_id: postId }),
    });
    if (!response.ok) throw new Error('Payment failed');
    const data = await response.json();
    return { checkout_url: data.url, session_id: data.session_id };
  },
  
  getStatus: async (sessionId) => {
    return fetchWithAuth(`/api/payments/status/${sessionId}`);
  },
  
  getHistory: async () => {
    return fetchWithAuth('/api/payments/history');
  },
};

// Admin API
export const adminApi = {
  getUsers: async () => {
    return fetchWithAuth('/api/admin/users');
  },
  
  updateUserRole: async (userId, role) => {
    return fetchWithAuth(`/api/admin/users/${userId}/role`, {
      method: 'PUT',
      body: JSON.stringify({ role }),
    });
  },
  
  getStats: async () => {
    return fetchWithAuth('/api/admin/stats');
  },
  
  getContactSubmissions: async () => {
    return fetchWithAuth('/api/contact/submissions');
  },
};

// Site Settings API
export const settingsApi = {
  get: async () => {
    const response = await fetch(`${API_URL}/api/settings`);
    if (!response.ok) throw new Error('Failed to fetch settings');
    return response.json();
  },
  
  update: async (updates) => {
    return fetchWithAuth('/api/settings', {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  },
  
  getDynamicStats: async () => {
    const response = await fetch(`${API_URL}/api/settings/stats`);
    if (!response.ok) throw new Error('Failed to fetch stats');
    return response.json();
  },
};

// Newsletter API
export const newsletterApi = {
  subscribe: async (email, name = null) => {
    const params = new URLSearchParams({ email });
    if (name) params.append('name', name);
    const response = await fetch(`${API_URL}/api/newsletter/subscribe?${params}`, {
      method: 'POST',
    });
    if (!response.ok) throw new Error('Subscription failed');
    return response.json();
  },
  
  unsubscribe: async (email) => {
    const params = new URLSearchParams({ email });
    const response = await fetch(`${API_URL}/api/newsletter/unsubscribe?${params}`, {
      method: 'POST',
    });
    if (!response.ok) throw new Error('Unsubscribe failed');
    return response.json();
  },
};

// Trending & Related Posts API
export const discoverApi = {
  getTrending: async (limit = 5) => {
    const response = await fetch(`${API_URL}/api/posts/trending?limit=${limit}`);
    if (!response.ok) throw new Error('Failed to fetch trending');
    return response.json();
  },
  
  getRelated: async (postId, limit = 3) => {
    const response = await fetch(`${API_URL}/api/posts/${postId}/related?limit=${limit}`);
    if (!response.ok) throw new Error('Failed to fetch related');
    return response.json();
  },
  
  getRantOfTheWeek: async () => {
    const response = await fetch(`${API_URL}/api/posts/rant-of-the-week`);
    if (!response.ok) throw new Error('Failed to fetch rant of the week');
    return response.json();
  },
};

// Reactions API
export const reactionsApi = {
  toggle: async (postId, reactionType) => {
    return fetchWithAuth(`/api/posts/${postId}/react?reaction_type=${reactionType}`, {
      method: 'POST',
    });
  },
  
  get: async (postId) => {
    const response = await fetch(`${API_URL}/api/posts/${postId}/reactions`);
    if (!response.ok) throw new Error('Failed to fetch reactions');
    return response.json();
  },
  
  getMine: async (postId) => {
    return fetchWithAuth(`/api/posts/${postId}/my-reactions`);
  },
};

// Static data (categories and hero don't need API)
export const staticData = {
  hero: {
    title: "Sometimes you just need to",
    highlight: "vent",
    description: "Irked is where we share our unfiltered thoughts, frustrations, and observations about the world around us. A space for honest expression and authentic voices.",
  },
  categories: [
    {
      id: 1,
      title: "Rants & vents",
      description: "Unfiltered thoughts about the things that really get under our skin. From daily annoyances to bigger societal issues.",
      tags: ["Daily frustrations", "Social commentary", "Pet peeves", "Honest opinions"]
    },
    {
      id: 2,
      title: "Life observations",
      description: "Random musings and observations about life, people, and the weird world we live in.",
      tags: ["Human behaviour", "Everyday absurdities", "Life lessons", "Random thoughts"]
    },
    {
      id: 3,
      title: "Unpopular opinions",
      description: "The thoughts that might be controversial but need to be said. No sugar-coating here.",
      tags: ["Contrarian views", "Uncomfortable truths", "Hot takes", "Devil's advocate"]
    },
    {
      id: 4,
      title: "Personal stories",
      description: "Real experiences, struggles, and moments that shaped our perspective on things.",
      tags: ["Personal growth", "Life experiences", "Lessons learnt", "Authentic moments"]
    }
  ],
  contact: {
    title: "Let's talk",
    subtitle: "Have something on your mind? Want to contribute? Or just need to vent to someone who gets it?",
  },
};
