# Irked.co.uk - Product Requirements Document

## Original Problem Statement
Rebuild irked.co.uk with a clean and pleasing design aesthetic, featuring user authentication, content management, and payment functionality.

## Core Requirements

### UI/UX
- Clean, modern design with specific typography:
  - "Merriweather" (serif) for logo text and body content
  - "Inter" (sans-serif) for functional UI elements
- Rainbow colour animation on "vent" text in hero section
- Sticky header with right-aligned navigation + search button (⌘K)
- Comprehensive footer with newsletter signup and RSS feed
- All headings and buttons in sentence case
- Language/region: English (United Kingdom)
- **Hover Styles:**
  - Navigation links: Dark Gold (#B8860B) background + white text
  - Buttons: Mid-grey (#4B5563) static → Black (#111827) on hover

### Functionality
- User authentication via Google Sign-in (Emergent OAuth)
- Admin-only post creation with email notifications
- Registered users can comment (threaded), react, share, and save posts
- Stripe payment system for tiered memberships and one-time tips
- Site Settings system for dynamic author persona configuration

## Architecture

### Frontend (React + TailwindCSS)
```
/app/frontend/src/
├── components/
│   ├── Header.jsx          # Sticky nav with search
│   ├── Footer.jsx          # With newsletter & RSS
│   ├── SearchModal.jsx     # Global search (⌘K)
│   ├── HeroSection.jsx     # Rainbow "vent" animation
│   ├── PostsSection.jsx    # Post cards + category filtering
│   ├── AuthorSection.jsx   # Dynamic author persona
│   ├── TrendingPosts.jsx   # Trending sidebar
│   ├── RantOfTheWeek.jsx   # Featured post card
│   ├── NewsletterSignup.jsx# Email subscription
│   ├── RelatedPosts.jsx    # Related posts grid
│   ├── ReadingProgress.jsx # Scroll progress bar
│   ├── QuickReactions.jsx  # 😤 🔥 🎯 reactions
│   ├── CommentThread.jsx   # Nested/threaded comments
│   └── ui/                 # Shadcn components
├── pages/
│   ├── HomePage.jsx        # With sidebar layout
│   ├── PostPage.jsx        # With reactions, related posts
│   ├── AdminPage.jsx       # Posts + Site Settings
│   ├── ProfilePage.jsx
│   └── PaymentPages.jsx
├── services/
│   └── api.js              # Centralised API calls
└── utils/
    └── helpers.js          # Reading time, share URLs
```

### Backend (FastAPI + MongoDB)
```
/app/backend/
├── server.py               # Main app + RSS feed + posts
├── auth.py                 # Emergent Google OAuth2
├── models.py               # Pydantic models
├── additional_endpoints.py # Comments, users, reactions, newsletter
├── email_service.py        # Resend email notifications
└── payment_admin_endpoints.py
```

### Key API Endpoints
**Posts:**
- `GET /api/posts` - Fetch posts (supports ?category filter)
- `GET /api/posts/search?q=query` - Search posts
- `GET /api/posts/trending` - Trending posts
- `GET /api/posts/rant-of-the-week` - Most engaged post
- `GET /api/posts/{post_id}/related` - Related posts
- `POST /api/posts` - Create post (Admin) + auto-notify subscribers

**Comments (Threaded):**
- `POST /api/posts/{post_id}/comments` - Add comment (supports parent_comment_id)
- `GET /api/posts/{post_id}/comments` - Get threaded comments

**Newsletter & Email:**
- `POST /api/newsletter/subscribe` - Subscribe to newsletter
- `POST /api/newsletter/unsubscribe` - Unsubscribe
- `POST /api/newsletter/send-notification/{post_id}` - Manual notification (Admin)
- `GET /api/newsletter/subscribers` - List subscribers (Admin)

**RSS Feed:**
- `GET /api/feed/rss` - RSS 2.0 XML feed of recent posts

**Reactions:**
- `POST /api/posts/{post_id}/react` - Quick reactions (😤 🔥 🎯)

### Database Schema
- **users**: `{user_id, email, name, picture, role, membership_tier}`
- **posts**: `{post_id, title, excerpt, content, category, author_id, is_published, reactions}`
- **comments**: `{comment_id, post_id, user_id, content, parent_comment_id, like_count}`
- **site_settings**: `{settings_id, site_name, tagline, author, social_links}`
- **newsletter_subscribers**: `{subscriber_id, email, name, status, created_at}`
- **post_reactions**: `{user_id, post_id, reaction_type}`

## Implementation Status

### Completed ✅ (28 March 2025)
- [x] Full frontend-backend integration
- [x] Google OAuth via Emergent Platform
- [x] Stripe payments (subscriptions + tips)
- [x] Admin Dashboard with post management
- [x] Site Settings system (dynamic author persona)
- [x] Search functionality (⌘K shortcut)
- [x] Reading time estimates
- [x] Share buttons (Twitter, LinkedIn, Copy link)
- [x] Category filtering
- [x] Trending posts sidebar
- [x] Rant of the Week
- [x] Newsletter signup
- [x] Related posts
- [x] Reading progress bar
- [x] Quick reactions (😤 🔥 🎯)
- [x] **Nested/threaded comment replies**
- [x] **RSS feed** (/api/feed/rss)
- [x] **Email notifications via Resend** (auto on publish)

### Future/Backlog 📦 (P2-P3)
- [ ] Analytics dashboard
- [ ] Multiple author support
- [ ] Audio rants (text-to-speech)
- [ ] Community polls
- [ ] Member directory (premium feature)
- [ ] Social media auto-posting

## 3rd Party Integrations
- **Google Sign-In**: Working via Emergent Platform OAuth
- **Stripe**: Working with test key
- **Resend**: Email notifications (requires RESEND_API_KEY in .env)

## Environment Variables Required
```
# Backend .env
MONGO_URL=mongodb://...
DB_NAME=irked
SITE_URL=https://irked.co.uk
RESEND_API_KEY=re_xxx (optional - graceful fallback if missing)
SENDER_EMAIL=hello@irked.co.uk
SITE_NAME=Irked
```

## Test Reports
- `/app/test_reports/iteration_1.json` - Initial backend
- `/app/test_reports/iteration_2.json` - Search, reading time, share
- `/app/test_reports/iteration_3.json` - Category, trending, newsletter, reactions
- `/app/test_reports/iteration_4.json` - RSS, threaded comments, email (60/60 tests)
