# Irked Backend API Contracts

## Database Collections

### 1. users
```python
{
    "user_id": str,  # Custom UUID (e.g., "user_a1b2c3d4e5f6")
    "email": str,
    "name": str,
    "picture": str,
    "role": str,  # "user" | "admin"
    "membership_tier": str,  # "free" | "supporter" | "premium"
    "stripe_customer_id": str | None,
    "created_at": datetime,
    "updated_at": datetime
}
```

### 2. user_sessions
```python
{
    "user_id": str,
    "session_token": str,
    "expires_at": datetime,  # 7 days from creation
    "created_at": datetime
}
```

### 3. posts
```python
{
    "post_id": str,  # Custom UUID
    "title": str,
    "excerpt": str,
    "content": str,  # Markdown
    "category": str,  # "Rants & vents" | "Life observations" | "Unpopular opinions" | "Personal stories"
    "author_id": str,  # user_id
    "author_name": str,
    "author_picture": str,
    "is_published": bool,
    "is_premium": bool,  # Premium content flag
    "view_count": int,
    "like_count": int,
    "created_at": datetime,
    "updated_at": datetime,
    "published_at": datetime | None
}
```

### 4. comments
```python
{
    "comment_id": str,
    "post_id": str,
    "user_id": str,
    "user_name": str,
    "user_picture": str,
    "content": str,
    "parent_comment_id": str | None,  # For nested replies
    "like_count": int,
    "created_at": datetime,
    "updated_at": datetime
}
```

### 5. post_likes
```python
{
    "user_id": str,
    "post_id": str,
    "created_at": datetime
}
# Composite unique index on (user_id, post_id)
```

### 6. comment_likes
```python
{
    "user_id": str,
    "comment_id": str,
    "created_at": datetime
}
# Composite unique index on (user_id, comment_id)
```

### 7. bookmarks
```python
{
    "user_id": str,
    "post_id": str,
    "created_at": datetime
}
# Composite unique index on (user_id, post_id)
```

### 8. contact_submissions
```python
{
    "submission_id": str,
    "name": str,
    "email": str,
    "message": str,
    "status": str,  # "new" | "read" | "replied"
    "created_at": datetime
}
```

### 9. payment_transactions
```python
{
    "transaction_id": str,
    "user_id": str | None,
    "session_id": str,  # Stripe checkout session ID
    "payment_type": str,  # "subscription" | "tip"
    "amount": float,
    "currency": str,
    "tier": str | None,  # For subscriptions: "supporter" | "premium"
    "target_post_id": str | None,  # For tips
    "target_author_id": str | None,  # For tips
    "payment_status": str,  # "pending" | "paid" | "failed" | "expired"
    "stripe_customer_id": str | None,
    "metadata": dict,
    "created_at": datetime,
    "updated_at": datetime
}
```

## API Endpoints

### Authentication
- `GET /api/auth/session` - Exchange session_id for session_token (after OAuth)
- `GET /api/auth/me` - Get current user info
- `POST /api/auth/logout` - Logout and clear session

### Posts
- `GET /api/posts` - List all published posts (paginated, filtered by category)
- `GET /api/posts/{post_id}` - Get single post with comments
- `POST /api/posts` - Create new post (auth required, admin only for publish)
- `PUT /api/posts/{post_id}` - Update post (auth required, own posts or admin)
- `DELETE /api/posts/{post_id}` - Delete post (auth required, own posts or admin)
- `POST /api/posts/{post_id}/like` - Like/unlike post (auth required)
- `POST /api/posts/{post_id}/bookmark` - Bookmark/unbookmark post (auth required)
- `GET /api/posts/bookmarks` - Get user's bookmarked posts (auth required)

### Comments
- `GET /api/posts/{post_id}/comments` - Get all comments for a post
- `POST /api/posts/{post_id}/comments` - Create comment (auth required)
- `PUT /api/comments/{comment_id}` - Update comment (auth required, own comment)
- `DELETE /api/comments/{comment_id}` - Delete comment (auth required, own comment or admin)
- `POST /api/comments/{comment_id}/like` - Like/unlike comment (auth required)

### User
- `GET /api/users/{user_id}` - Get user profile
- `GET /api/users/{user_id}/posts` - Get user's posts
- `PUT /api/users/me` - Update own profile (auth required)

### Contact
- `POST /api/contact` - Submit contact form
- `GET /api/contact/submissions` - Get all submissions (admin only)

### Payments
- `POST /api/payments/subscription` - Create subscription checkout
- `POST /api/payments/tip` - Create tip checkout
- `GET /api/payments/status/{session_id}` - Check payment status
- `POST /api/webhook/stripe` - Stripe webhook handler
- `GET /api/payments/history` - Get user's payment history (auth required)

### Admin
- `GET /api/admin/users` - List all users (admin only)
- `PUT /api/admin/users/{user_id}/role` - Update user role (admin only)
- `GET /api/admin/stats` - Get platform statistics (admin only)

## Membership Tiers & Permissions

### Free Tier
- Read all posts (except premium)
- Comment on posts
- Like posts/comments
- Bookmark posts

### Supporter (£3/month)
- All free features
- Create unlimited posts
- Supporter badge
- Priority support

### Premium (£8/month)
- All supporter features
- Access premium content
- Ad-free experience
- Early access to new features
- Premium badge

## Payment Packages

### Subscriptions
```python
SUBSCRIPTION_PACKAGES = {
    "supporter": {
        "amount": 3.00,
        "currency": "gbp",
        "interval": "month",
        "tier": "supporter"
    },
    "premium": {
        "amount": 8.00,
        "currency": "gbp",
        "interval": "month",
        "tier": "premium"
    }
}
```

### Tips
```python
TIP_PACKAGES = {
    "small": {"amount": 2.00, "currency": "gbp"},
    "medium": {"amount": 5.00, "currency": "gbp"},
    "large": {"amount": 10.00, "currency": "gbp"}
}
```

## Frontend Integration Points

### Mock Data to Replace
All data currently in `/app/frontend/src/mock.js` will be replaced with real API calls:
- `mockData.hero` → Static content
- `mockData.categories` → `GET /api/posts?category={name}`
- `mockData.author` → `GET /api/users/{user_id}`
- `mockData.posts` → `GET /api/posts`
- Contact form → `POST /api/contact`

### New Pages/Components Needed
1. **Login Page** (`/login`) - OAuth flow initiation
2. **Dashboard** (`/dashboard`) - User's posts, bookmarks, profile
3. **Post Detail Page** (`/post/{id}`) - Full post with comments
4. **Create/Edit Post** (`/post/new`, `/post/{id}/edit`)
5. **User Profile** (`/user/{id}`)
6. **Admin Panel** (`/admin`) - User management, stats
7. **Membership Page** (`/membership`) - Subscription options
8. **Payment Success/Cancel** (`/payment/success`, `/payment/cancel`)

### Authentication Flow
1. User clicks "Get in touch" or "Login"
2. Redirect to Emergent Auth: `https://auth.emergentagent.com/?redirect={window.location.origin}/dashboard`
3. After OAuth, redirect to `/dashboard#session_id={session_id}`
4. Frontend detects `session_id`, calls `POST /api/auth/session`
5. Backend exchanges session_id, sets httpOnly cookie, returns user data
6. Frontend stores user context, redirects to dashboard

### Protected Routes
All authenticated routes should check `/api/auth/me` on mount to verify session validity.
