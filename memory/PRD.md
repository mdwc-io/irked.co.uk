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
- Comprehensive footer with newsletter signup
- All headings and buttons in sentence case
- Language/region: English (United Kingdom)
- **Hover Styles:**
  - Navigation links: Dark Gold (#B8860B) background + white text
  - Buttons: Mid-grey (#4B5563) static → Black (#111827) on hover
  - Logo: Black static → Dark Gold (#B8860B) on hover

### Functionality
- User authentication via Google Sign-in (Emergent OAuth)
- Admin-only post creation
- Registered users can comment, react, share, and save posts
- Stripe payment system for tiered memberships and one-time tips
- Site Settings system for dynamic author persona configuration

## Architecture

### Frontend (React + TailwindCSS)
```
/app/frontend/src/
├── components/
│   ├── Header.jsx          # Sticky nav with search
│   ├── Footer.jsx          # With newsletter signup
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
├── server.py               # Main app + posts/settings endpoints
├── auth.py                 # Emergent Google OAuth2
├── models.py               # Pydantic models
├── additional_endpoints.py # Comments, users, reactions, newsletter
└── payment_admin_endpoints.py
```

### Key API Endpoints
**Authentication:**
- `POST /api/auth/session` - Session exchange after OAuth
- `GET /api/auth/me` - Current user profile

**Posts:**
- `GET /api/posts` - Fetch published posts (supports ?category filter)
- `GET /api/posts/search?q=query` - Search posts
- `GET /api/posts/trending` - Trending posts (most liked)
- `GET /api/posts/rant-of-the-week` - Most engaged post
- `GET /api/posts/{post_id}` - Single post
- `GET /api/posts/{post_id}/related` - Related posts
- `POST /api/posts` - Create post (Admin only)

**Interactions:**
- `POST /api/posts/{post_id}/like` - Like/unlike
- `POST /api/posts/{post_id}/bookmark` - Bookmark/unbookmark
- `POST /api/posts/{post_id}/react` - Quick reactions (😤 🔥 🎯)
- `POST /api/posts/{post_id}/comments` - Add comment

**Newsletter:**
- `POST /api/newsletter/subscribe` - Subscribe to newsletter
- `POST /api/newsletter/unsubscribe` - Unsubscribe

**Settings:**
- `GET /api/settings` - Get site settings
- `PUT /api/settings` - Update settings (Admin only)

**Payments:**
- `POST /api/payments/subscription` - Stripe subscription checkout
- `POST /api/payments/tip` - Stripe tip checkout

### Database Schema
- **users**: `{user_id, email, name, picture, role, membership_tier}`
- **posts**: `{post_id, title, excerpt, content, category, author_id, is_published, is_premium, like_count, reactions}`
- **comments**: `{comment_id, post_id, user_id, content, parent_comment_id}`
- **site_settings**: `{settings_id, site_name, tagline, author, social_links, stats}`
- **newsletter_subscribers**: `{subscriber_id, email, name, status, created_at}`
- **post_reactions**: `{user_id, post_id, reaction_type, created_at}`
- **payments**: `{transaction_id, user_id, session_id, amount, payment_status}`

## Implementation Status

### Completed ✅ (28 March 2025)
- [x] Full frontend-backend integration
- [x] Google OAuth via Emergent Platform
- [x] Stripe payments (subscriptions + tips)
- [x] Admin Dashboard with post management
- [x] Site Settings system (dynamic author persona)
- [x] Search functionality (header button + ⌘K shortcut)
- [x] Reading time estimates (on cards + post pages)
- [x] Share buttons (Twitter, LinkedIn, Copy link)
- [x] **Category filtering** (click badge → filtered posts)
- [x] **Trending posts sidebar** (top 5 most liked)
- [x] **Rant of the Week** (most engaged post)
- [x] **Newsletter signup** (sidebar + footer forms)
- [x] **Related posts** ("You might also like" on post pages)
- [x] **Reading progress bar** (gold bar at top of posts)
- [x] **Quick reactions** (😤 🔥 🎯 on posts)
- [x] Post likes, bookmarks, comments
- [x] 6 sample posts in database

### Future/Backlog 📦 (P2-P3)
- [ ] Nested/threaded comment replies
- [ ] Email notifications for new posts
- [ ] RSS feed
- [ ] Analytics dashboard
- [ ] Multiple author support
- [ ] Audio rants (text-to-speech)
- [ ] Community polls
- [ ] Member directory (premium feature)

## 3rd Party Integrations
- **Google Sign-In**: Working via Emergent Platform OAuth
- **Stripe**: Working with test key `sk_test_emergent`

## Test Reports
- `/app/test_reports/iteration_1.json` - Initial backend testing
- `/app/test_reports/iteration_2.json` - Search, reading time, share features
- `/app/test_reports/iteration_3.json` - Category, trending, newsletter, reactions (100% pass, 42 tests)

## Reference Documents
- `/app/contracts.md` - API documentation
- `/app/design_guidelines.md` - UI/UX specifications
