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
    const params = new URLSearchParams({ role });
    return fetchWithAuth(`/api/admin/users/${userId}/role?${params}`, {
      method: 'PUT',
    });
  },
  
  updateUserProfile: async (userId, data) => {
    return fetchWithAuth(`/api/admin/users/${userId}/profile`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
  },
  
  suspendUser: async (userId) => {
    return fetchWithAuth(`/api/admin/users/${userId}/suspend`, {
      method: 'PUT',
    });
  },
  
  deleteUser: async (userId) => {
    return fetchWithAuth(`/api/admin/users/${userId}`, {
      method: 'DELETE',
    });
  },
  
  resetUserPassword: async (userId, newPassword) => {
    const params = new URLSearchParams({ new_password: newPassword });
    return fetchWithAuth(`/api/admin/users/${userId}/reset-password?${params}`, {
      method: 'POST',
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

// Author Applications API
export const authorApi = {
  apply: async (applicationData) => {
    return fetchWithAuth('/api/authors/apply', {
      method: 'POST',
      body: JSON.stringify(applicationData),
    });
  },
  
  getMyApplication: async () => {
    return fetchWithAuth('/api/authors/my-application');
  },
  
  getApplications: async (status = null) => {
    const params = status ? `?status=${status}` : '';
    return fetchWithAuth(`/api/authors/applications${params}`);
  },
  
  reviewApplication: async (applicationId, action, notes = null) => {
    const params = new URLSearchParams({ action });
    if (notes) params.append('admin_notes', notes);
    return fetchWithAuth(`/api/authors/applications/${applicationId}/review?${params}`, {
      method: 'POST',
    });
  },
  
  getAuthors: async () => {
    const response = await fetch(`${API_URL}/api/authors`);
    if (!response.ok) throw new Error('Failed to fetch authors');
    return response.json();
  },
};

// Polls API
export const pollsApi = {
  getAll: async (standaloneOnly = true, activeOnly = true) => {
    const params = new URLSearchParams({ standalone_only: standaloneOnly, active_only: activeOnly });
    const response = await fetch(`${API_URL}/api/polls?${params}`);
    if (!response.ok) throw new Error('Failed to fetch polls');
    return response.json();
  },
  
  getById: async (pollId) => {
    return fetchWithAuth(`/api/polls/${pollId}`);
  },
  
  getByPost: async (postId) => {
    return fetchWithAuth(`/api/posts/${postId}/poll`);
  },
  
  create: async (pollData) => {
    return fetchWithAuth('/api/polls', {
      method: 'POST',
      body: JSON.stringify(pollData),
    });
  },
  
  vote: async (pollId, optionIds) => {
    return fetchWithAuth(`/api/polls/${pollId}/vote`, {
      method: 'POST',
      body: JSON.stringify({ option_ids: optionIds }),
    });
  },
  
  close: async (pollId) => {
    return fetchWithAuth(`/api/polls/${pollId}/close`, {
      method: 'POST',
    });
  },
  
  delete: async (pollId) => {
    return fetchWithAuth(`/api/polls/${pollId}`, {
      method: 'DELETE',
    });
  },
};

// Analytics API
export const analyticsApi = {
  trackView: async (postId) => {
    return fetch(`${API_URL}/api/analytics/track/view/${postId}`, {
      method: 'POST',
      credentials: 'include',
    });
  },
  
  trackShare: async (postId, platform) => {
    return fetch(`${API_URL}/api/analytics/track/share/${postId}?platform=${platform}`, {
      method: 'POST',
      credentials: 'include',
    });
  },
  
  getPostAnalytics: async (postId) => {
    return fetchWithAuth(`/api/analytics/posts/${postId}`);
  },
  
  getMyAnalytics: async () => {
    return fetchWithAuth('/api/analytics/my');
  },
  
  getAuthorAnalytics: async (authorId) => {
    return fetchWithAuth(`/api/analytics/author/${authorId}`);
  },
  
  getAdminAnalytics: async () => {
    return fetchWithAuth('/api/analytics/admin');
  },
};

// Moderation API
export const moderationApi = {
  getQueue: async () => {
    return fetchWithAuth('/api/moderation/queue');
  },
  
  reviewPost: async (postId, action, notes = null) => {
    const params = new URLSearchParams({ action });
    if (notes) params.append('notes', notes);
    return fetchWithAuth(`/api/moderation/posts/${postId}/review?${params}`, {
      method: 'POST',
    });
  },
};

// Social Media API
export const socialApi = {
  getPlatforms: async () => {
    return fetchWithAuth('/api/social/platforms');
  },
  
  postToSocial: async (postId, platforms = null) => {
    const body = platforms ? { platforms } : {};
    return fetchWithAuth(`/api/social/post/${postId}`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  
  getPostStatus: async (postId) => {
    return fetchWithAuth(`/api/social/status/${postId}`);
  },
  
  getCredentials: async () => {
    return fetchWithAuth('/api/settings/social-credentials');
  },
  
  updateCredentials: async (credentials) => {
    return fetchWithAuth('/api/settings/social-credentials', {
      method: 'PUT',
      body: JSON.stringify(credentials),
    });
  },
};

// Member Directory API
export const membersApi = {
  getDirectory: async () => {
    return fetchWithAuth('/api/members/directory');
  },
  
  updateSettings: async (showInDirectory, directoryBio = null, interests = null) => {
    const params = new URLSearchParams({ show_in_directory: showInDirectory });
    if (directoryBio !== null) params.append('directory_bio', directoryBio);
    if (interests !== null) params.append('interests', interests.join(','));
    return fetchWithAuth(`/api/members/directory/settings?${params}`, {
      method: 'PUT',
    });
  },
};

// Scheduled Posts API
export const scheduledApi = {
  getScheduled: async () => {
    return fetchWithAuth('/api/posts/scheduled');
  },
};

// Stripe Settings API
export const stripeSettingsApi = {
  get: async () => {
    return fetchWithAuth('/api/settings/stripe');
  },
  
  update: async (stripeApiKey) => {
    const params = new URLSearchParams({ stripe_api_key: stripeApiKey });
    return fetchWithAuth(`/api/settings/stripe?${params}`, {
      method: 'PUT',
    });
  },
};

// Audio Rants (TTS) API
export const audioApi = {
  getInfo: async (postId) => {
    const response = await fetch(`${API_URL}/api/posts/${postId}/audio/info`);
    if (!response.ok) throw new Error('Failed to get audio info');
    return response.json();
  },
  
  getAudioUrl: (postId, voice = 'nova', speed = 1.0) => {
    return `${API_URL}/api/posts/${postId}/audio?voice=${voice}&speed=${speed}`;
  },
};

// Deployment API
export const deploymentApi = {
  check: async () => {
    return fetchWithAuth('/api/deployment/check');
  },
  
  getConfig: async () => {
    return fetchWithAuth('/api/deployment/config');
  },
  
  prepareProduction: async (config) => {
    return fetchWithAuth('/api/deployment/prepare-production', {
      method: 'POST',
      body: JSON.stringify(config),
    });
  },
};

// Email Templates API
export const emailTemplatesApi = {
  getAll: async () => {
    return fetchWithAuth('/api/email-templates');
  },
  
  get: async (templateId) => {
    return fetchWithAuth(`/api/email-templates/${templateId}`);
  },
  
  update: async (templateId, updates) => {
    return fetchWithAuth(`/api/email-templates/${templateId}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  },
  
  reset: async (templateId) => {
    return fetchWithAuth(`/api/email-templates/${templateId}/reset`, {
      method: 'POST',
    });
  },
  
  preview: async (templateId) => {
    return fetchWithAuth(`/api/email-templates/${templateId}/preview`, {
      method: 'POST',
    });
  },
  
  sendTest: async (templateId, testEmail) => {
    const params = new URLSearchParams({ test_email: testEmail });
    return fetchWithAuth(`/api/email-templates/${templateId}/test?${params}`, {
      method: 'POST',
    });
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
