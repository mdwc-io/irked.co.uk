# Irked.co.uk - Product Requirements Document

## Original Problem Statement
Rebuild irked.co.uk with a clean and pleasing design aesthetic, featuring user authentication, content management, and payment functionality.

## Core Requirements

### UI/UX
- Clean, modern design with specific typography:
  - "Merriweather" (serif) for logo text and body content
  - "Inter" (sans-serif) for functional UI elements
- Rainbow colour animation on "vent" text in hero section
- Sticky header with right-aligned navigation
- Comprehensive footer
- All headings and buttons in sentence case
- Language/region: English (United Kingdom)
- **Hover Styles (Finalised 21 Feb 2025):**
  - Navigation links: Dark Gold (#B8860B) background + white text
  - Buttons: Mid-grey (#4B5563) static → Black (#111827) on hover
  - Logo: Black static → Dark Gold (#B8860B) on hover (both icon and text)
  - Dark Gold accent highlights throughout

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
│   ├── Header.jsx          # Sticky nav with search button
│   ├── Footer.jsx          # Comprehensive footer
│   ├── SearchModal.jsx     # Global search modal
│   ├── HeroSection.jsx     # Rainbow "vent" animation
│   ├── PostsSection.jsx    # Post cards with reading time
│   ├── AuthorSection.jsx   # Dynamic author persona
│   ├── CategoriesSection.jsx
│   ├── ContactSection.jsx
│   ├── ContributeSection.jsx
│   ├── CookieBanner.jsx
│   └── ui/                 # Shadcn components
├── pages/
│   ├── HomePage.jsx
│   ├── PostPage.jsx        # Share buttons, reading time
│   ├── AdminPage.jsx       # Posts + Site Settings tabs
│   ├── ProfilePage.jsx
│   ├── Dashboard.jsx
│   └── PaymentPages.jsx
├── services/
│   └── api.js              # Centralised API calls
├── utils/
│   └── helpers.js          # Reading time, share URLs
├── context/
│   └── AuthContext.jsx
└── App.js
```

### Backend (FastAPI + MongoDB)
```
/app/backend/
├── server.py               # Main FastAPI app + settings endpoints
├── auth.py                 # Emergent Google OAuth2
├── models.py               # Pydantic models
├── additional_endpoints.py # Comments, users, contact
└── payment_admin_endpoints.py
```

### Key API Endpoints
- `POST /api/auth/session` - Session exchange after OAuth
- `GET /api/auth/me` - Current user profile
- `GET /api/posts` - Fetch published posts
- `GET /api/posts/search?q=query` - Search posts (NEW)
- `POST /api/posts` - Create post (Admin only)
- `POST /api/posts/{post_id}/comments` - Add comment
- `GET /api/settings` - Get site settings (public)
- `PUT /api/settings` - Update site settings (Admin only)
- `GET /api/settings/stats` - Dynamic stats (posts, comments count)
- `POST /api/payments/subscription` - Stripe subscription checkout
- `POST /api/payments/tip` - Stripe tip checkout

### Database Schema
- **users**: `{user_id, email, name, picture, role, membership_tier}`
- **posts**: `{post_id, title, excerpt, content, category, author_id, is_published, is_premium}`
- **comments**: `{comment_id, post_id, user_id, content, parent_comment_id}`
- **site_settings**: `{settings_id, site_name, tagline, author, social_links, stats}`
- **payments**: `{transaction_id, user_id, session_id, amount, payment_status}`

## Implementation Status

### Completed ✅ (28 March 2025)
- [x] Full frontend-backend integration
- [x] Google OAuth via Emergent Platform
- [x] Stripe payments (subscriptions + tips)
- [x] Admin Dashboard with post management
- [x] Site Settings system (dynamic author persona)
- [x] **Search functionality** (header button + ⌘K shortcut)
- [x] **Reading time estimates** (on cards + post pages)
- [x] **Share buttons** (Twitter, LinkedIn, Copy link)
- [x] Post likes, bookmarks, comments
- [x] 6 sample posts in database

### Upcoming 📋 (P1)
- [ ] Category filtering (click badge → filtered posts)
- [ ] Related posts section ("You might also like")
- [ ] Newsletter signup (email collection)

### Future/Backlog 📦 (P2-P3)
- [ ] Nested/threaded comment replies
- [ ] Reading progress bar on long posts
- [ ] Quick reactions (😤 💯 🎯)
- [ ] "Rant of the week" highlight
- [ ] Email notifications for new posts
- [ ] RSS feed
- [ ] Analytics dashboard
- [ ] Multiple author support

## 3rd Party Integrations
- **Google Sign-In**: Working via Emergent Platform OAuth
- **Stripe**: Working with test key `sk_test_emergent`

## Test Reports
- `/app/test_reports/iteration_1.json` - Initial backend testing
- `/app/test_reports/iteration_2.json` - Search, reading time, share features (100% pass)

## Reference Documents
- `/app/contracts.md` - API documentation
- `/app/design_guidelines.md` - UI/UX specifications
