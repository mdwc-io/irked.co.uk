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
  - Dark Gold accent highlights throughout:
    - Category card icons on hover
    - Author stats on hover
    - Footer social icons on hover
    - Footer navigation links on hover
    - Text links (Pitch your rant, Start a discussion, Privacy policy)

### Functionality
- User authentication via Google Sign-in
- Admin-only post creation
- Registered users can comment, react, share, and save posts
- Stripe payment system for tiered memberships and one-time tips

## Architecture

### Frontend (React + TailwindCSS)
```
/app/frontend/src/
├── components/
│   ├── Header.jsx       # Sticky nav with hover styles
│   ├── Footer.jsx       # Comprehensive footer
│   ├── HeroSection.jsx  # Rainbow "vent" animation
│   ├── ContactSection.jsx
│   ├── CategoriesSection.jsx
│   ├── AuthorSection.jsx
│   ├── ContributeSection.jsx
│   ├── CookieBanner.jsx
│   └── ui/              # Shadcn components
├── App.js
├── mock.js              # To be replaced with API calls
└── index.css
```

### Backend (FastAPI + MongoDB)
```
/app/backend/
├── server.py           # Main FastAPI app
├── auth.py             # Google OAuth2 logic
├── models.py           # Pydantic models
├── posts.py            # Post endpoints
└── payment_admin.py    # Stripe integration
```

### Key API Endpoints
- `POST /api/auth/google` - Google sign-in
- `GET /api/users/me` - Current user profile
- `GET /api/posts` - Fetch published posts
- `POST /api/posts` - Create post (Admin only)
- `POST /api/posts/{post_id}/comments` - Add comment
- `POST /api/create-checkout-session` - Stripe payment
- `POST /api/stripe-webhook` - Stripe events

### Database Schema
- **users**: `{google_id, email, name, picture, role, membership_tier}`
- **posts**: `{title, content, author_id, tags, status}`
- **comments**: `{post_id, author_id, content, parent_comment_id}`
- **payments**: `{user_id, stripe_charge_id, amount, status}`

## Implementation Status

### Completed ✅
- [x] Frontend structure cloning irked.co.uk
- [x] Sticky Header with right-aligned navigation
- [x] Comprehensive Footer
- [x] Cookie Banner
- [x] Rainbow "vent" animation
- [x] Typography setup (Inter + Merriweather)
- [x] Sentence case enforcement
- [x] Language attribute (en-GB)
- [x] Backend API development (FastAPI)
- [x] Google OAuth2 backend logic
- [x] Stripe integration backend
- [x] Backend testing (100% pass rate)
- [x] Navigation hover styles (Dark Gold + white text)
- [x] Button hover styles (mid-grey → black)

### Completed ✅
- [x] Frontend structure cloning irked.co.uk
- [x] Sticky Header with right-aligned navigation
- [x] Comprehensive Footer
- [x] Cookie Banner
- [x] Rainbow "vent" animation
- [x] Typography setup (Inter + Merriweather)
- [x] Sentence case enforcement
- [x] Language attribute (en-GB)
- [x] Backend API development (FastAPI)
- [x] Google OAuth2 backend logic
- [x] Stripe integration backend
- [x] Backend testing (100% pass rate)
- [x] Navigation hover styles (Dark Gold + white text)
- [x] Button hover styles (mid-grey → black)
- [x] Logo hover effect (dark gold)
- [x] Dark gold accents throughout site
- [x] Frontend-Backend Integration:
  - [x] AuthContext for state management
  - [x] AuthCallback for OAuth flow
  - [x] Sign in button in Header (with user dropdown)
  - [x] Sign in link in Footer
  - [x] Dashboard page for authenticated users
  - [x] PostsSection with API connection (+ fallback data)
  - [x] PostPage with comments/reactions
  - [x] ProfilePage with membership tiers
  - [x] AdminPage for post creation
  - [x] PaymentSuccess/PaymentCancel pages
  - [x] Contact form API integration
  - [x] API service layer (/services/api.js)

### In Progress 🔄
- All integration complete

### Upcoming 📋
- [ ] Google Sign-in frontend implementation
- [ ] Replace mock.js with live API calls
- [ ] Stripe checkout frontend integration
- [ ] User interactions (commenting, reactions, saving)

### Future/Backlog 📦
- [ ] Full e2e testing
- [ ] Admin post creation flow
- [ ] User profile management
- [ ] Saved posts feature

## 3rd Party Integrations
- **Google Sign-In**: Backend ready, needs frontend + credentials
- **Stripe**: Backend ready, needs frontend + API keys

## Test Reports
- `/app/test_reports/iteration_1.json` - Backend testing results

## Reference Documents
- `/app/contracts.md` - API documentation
