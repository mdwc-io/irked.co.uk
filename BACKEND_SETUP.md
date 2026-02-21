# Backend Testing & Setup Guide

## ✅ Backend Status
The backend is now running with all endpoints implemented:
- Authentication (Google OAuth via Emergent)
- Posts CRUD with likes, bookmarks
- Comments with nested replies
- User profiles & membership tiers
- Stripe payments (subscriptions & tips)
- Admin panel
- Contact form submissions

## 🔧 First-Time Setup

### 1. Create Your Admin Account
After logging in for the first time via Google OAuth:

```bash
cd /app/backend
python create_admin.py your-email@example.com
```

### 2. Test Backend APIs

#### Check backend is running:
```bash
curl http://localhost:8001/api/posts
```

#### Test authentication (after login):
```bash
curl -H "Authorization: Bearer YOUR_SESSION_TOKEN" \
  http://localhost:8001/api/auth/me
```

## 📋 API Endpoints Summary

### Authentication
- `POST /api/auth/session?session_id={id}` - Exchange OAuth session
- `GET /api/auth/me` - Get current user
- `POST /api/auth/logout` - Logout

### Posts
- `GET /api/posts` - List posts (supports ?category= filter)
- `GET /api/posts/{id}` - Get single post
- `POST /api/posts` - Create post (auth required)
- `PUT /api/posts/{id}` - Update post (owner/admin)
- `DELETE /api/posts/{id}` - Delete post (owner/admin)
- `POST /api/posts/{id}/like` - Toggle like
- `POST /api/posts/{id}/bookmark` - Toggle bookmark
- `GET /api/posts/bookmarks/my` - Get my bookmarks

### Comments
- `GET /api/posts/{id}/comments` - Get all comments
- `POST /api/posts/{id}/comments` - Create comment
- `PUT /api/comments/{id}` - Update comment
- `DELETE /api/comments/{id}` - Delete comment
- `POST /api/comments/{id}/like` - Toggle like

### Users
- `GET /api/users/{id}` - Get user profile
- `GET /api/users/{id}/posts` - Get user's posts
- `PUT /api/users/me` - Update own profile

### Payments
- `POST /api/payments/subscription` - Create subscription checkout
- `POST /api/payments/tip` - Create tip checkout
- `GET /api/payments/status/{session_id}` - Check payment status
- `GET /api/payments/history` - Get payment history
- `POST /api/webhook/stripe` - Stripe webhook handler

### Admin (admin only)
- `GET /api/admin/users` - List all users
- `PUT /api/admin/users/{id}/role` - Update user role
- `GET /api/admin/stats` - Platform statistics
- `GET /api/contact/submissions` - Contact form submissions

### Contact
- `POST /api/contact` - Submit contact form

## 🎯 Membership Tiers

### Free (default)
- Read posts (except premium)
- Comment on posts
- Like & bookmark
- Create up to 3 posts

### Supporter (£3/month)
- Unlimited post creation
- Supporter badge
- All free features

### Premium (£8/month)
- Access premium content
- Premium badge
- All supporter features

## 💳 Payment Packages

### Subscriptions
- **Supporter**: £3.00/month
- **Premium**: £8.00/month

### Tips
- **Small**: £2.00
- **Medium**: £5.00
- **Large**: £10.00

## 🔐 Authentication Flow

1. User clicks login → Redirected to: `https://auth.emergentagent.com/?redirect={YOUR_URL}/dashboard`
2. After OAuth → Redirected back with `session_id` in URL fragment
3. Frontend calls `POST /api/auth/session?session_id={id}`
4. Backend sets httpOnly cookie with `session_token`
5. All subsequent requests use this cookie automatically

## 🧪 Manual Testing Examples

### Create a post:
```bash
curl -X POST http://localhost:8001/api/posts \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "title": "My first rant",
    "excerpt": "This is what annoys me today",
    "content": "Full content here...",
    "category": "Rants & vents",
    "is_premium": false
  }'
```

### Submit contact form:
```bash
curl -X POST http://localhost:8001/api/contact \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "email": "john@example.com",
    "message": "I have a question about..."
  }'
```

## 📊 Database Collections

All MongoDB collections are auto-created on first use:
- `users` - User accounts
- `user_sessions` - Active sessions
- `posts` - Blog posts/rants
- `comments` - Post comments
- `post_likes` - Post likes
- `comment_likes` - Comment likes
- `bookmarks` - Bookmarked posts
- `contact_submissions` - Contact form entries
- `payment_transactions` - Payment records

## 🐛 Troubleshooting

### Backend not starting:
```bash
sudo supervisorctl status backend
tail -f /var/log/supervisor/backend.err.log
```

### Check MongoDB:
```bash
mongosh
use test_database
db.users.find().pretty()
```

### Restart backend:
```bash
sudo supervisorctl restart backend
```

## 🚀 Next Steps

1. **Frontend Integration**: Update frontend to use real APIs
2. **OAuth Setup**: Configure Google OAuth redirect URLs
3. **Testing**: Use the testing agent to verify all endpoints
4. **Admin Setup**: Make your account an admin user
5. **Content**: Start creating posts!

All API contracts are documented in `/app/contracts.md`
