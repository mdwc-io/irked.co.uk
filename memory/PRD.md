# Irked.co.uk - Product Requirements Document

## Original Problem Statement
Rebuild irked.co.uk with a clean and pleasing design aesthetic, featuring user authentication, content management, payment functionality, multi-author support, analytics, and social media integration.

## Architecture Overview

### Frontend (React + TailwindCSS + Shadcn UI)
```
/app/frontend/src/
├── components/
│   ├── Header.jsx, Footer.jsx
│   ├── SearchModal.jsx, HeroSection.jsx
│   ├── PostsSection.jsx (category filtering)
│   ├── TrendingPosts.jsx, RantOfTheWeek.jsx
│   ├── NewsletterSignup.jsx, RelatedPosts.jsx
│   ├── ReadingProgress.jsx, QuickReactions.jsx
│   ├── CommentThread.jsx (nested replies)
│   ├── PollCard.jsx, AnalyticsDashboard.jsx
│   ├── admin/ (Extracted admin components)
│   │   ├── SocialMediaTab.jsx (social credentials)
│   │   ├── EmailTemplatesTab.jsx (reduced - uses sub-components)
│   │   └── email/ (Email template sub-components)
│   │       ├── TemplateList.jsx, SimpleEditor.jsx, HtmlEditor.jsx
│   │       ├── VisualBuilderTab.jsx, TemplateActions.jsx
│   │       ├── EmailPreview.jsx, DragDropBuilder.jsx
│   │       └── index.js (barrel export)
│   └── ui/ (Shadcn components)
├── hooks/
│   └── usePostActions.js (post & comment actions with error handling)
├── pages/
│   ├── HomePage.jsx, PostPage.jsx, PollsPage.jsx
│   ├── AdminPage.jsx (8 tabs), ProfilePage.jsx
│   ├── MemberDirectory.jsx (premium)
│   └── PaymentPages.jsx
└── services/api.js
```

### Backend (FastAPI + MongoDB)
```
/app/backend/
├── server.py (main app, RSS feed, posts, scheduled posts, inline settings)
├── routes/ (MODULAR - All active and registered)
│   ├── __init__.py (exports all router factories)
│   ├── auth_routes.py (authentication)
│   ├── posts_routes.py (post CRUD)
│   ├── settings_routes.py (site settings defaults)
│   ├── deployment_routes.py (deployment checks)
│   ├── email_templates_routes.py (email template management)
│   ├── authors_routes.py (author applications)
│   ├── polls_routes.py (community polls)
│   ├── analytics_routes.py (view/share tracking)
│   ├── social_routes.py (social media platforms)
│   ├── moderation_routes.py (content review queue)
│   ├── directory_routes.py (member directory)
│   └── audio_routes.py (TTS audio)
├── helpers/ (MODULAR - Reusable business logic)
│   ├── __init__.py (exports all helpers)
│   ├── payment_helpers.py (checkout, transactions)
│   ├── admin_helpers.py (user management, validation)
│   └── comment_helpers.py (comments, reactions, newsletter)
├── auth.py (Emergent Google OAuth + JWT)
├── models.py (Pydantic models + enums)
├── additional_endpoints.py (comments, newsletter, reactions)
├── analytics_service.py, polls_service.py, social_service.py
├── moderation_service.py (AI content moderation with Gemini)
├── email_service.py (Resend notifications + admin action emails)
├── tts_service.py (OpenAI TTS via Emergent)
└── payment_admin_endpoints.py
```

## Implementation Status

### Completed ✅ (30 March 2025)

**Core Features:**
- [x] Full frontend-backend integration
- [x] Google OAuth via Emergent Platform
- [x] JWT username/password login for admins & users
- [x] Stripe payments (subscriptions + tips)
- [x] Post CRUD with rich text editing
- [x] Comments (threaded/nested replies)
- [x] Post likes, bookmarks, reactions (😤 🔥 🎯)
- [x] Search functionality (⌘K shortcut)
- [x] Category filtering, Reading time
- [x] Share buttons (Twitter, LinkedIn, Copy link)
- [x] RSS feed (/api/feed/rss)
- [x] Newsletter signup + Resend email notifications

**Multi-Author System:**
- [x] Author role with content moderation
- [x] Application-based author approval
- [x] Premium members auto-approved as authors
- [x] Post moderation queue for author submissions
- [x] Admin review (approve/reject) workflow

**Community Polls:**
- [x] Standalone polls (/polls page)
- [x] Embedded polls in posts
- [x] Single choice and multiple choice options
- [x] Registered users only voting
- [x] Real-time vote counts and percentages

**Analytics Dashboard:**
- [x] Admin site-wide analytics (views, users, posts, subscribers)
- [x] Author personal analytics (own posts only)
- [x] Real-time view tracking
- [x] Share tracking by platform
- [x] Top performing posts
- [x] Views by day chart

**Social Media Auto-Posting:**
- [x] Twitter/X integration
- [x] LinkedIn integration
- [x] Facebook Pages integration
- [x] Bluesky integration
- [x] Mastodon integration
- [x] Threads (Meta) integration
- [x] Admin UI for API credentials
- [x] Graceful fallback if not configured

**AI Content Moderation (NEW):**
- [x] Gemini-based text evaluation
- [x] Auto-flag for "Needs Review" queue
- [x] Admin bypass for direct publishing
- [x] Category-based flagging (hate speech, spam, etc.)

**Scheduled Posts (NEW):**
- [x] datetime-local picker in Create Post form
- [x] Backend filtering for scheduled posts
- [x] Auto-publish when scheduled time passes
- [x] Scheduled posts list for admin/authors

**Member Directory (NEW):**
- [x] Premium members can view each other
- [x] Opt-in visibility (default: opted-in)
- [x] Admin sees ALL members regardless of opt-in
- [x] Public bio and interests fields
- [x] Social links display

**Admin Member Management (NEW - 30 March 2025):**
- [x] Members tab in Admin dashboard
- [x] View all members with stats (total, admins, authors, paid)
- [x] Role management (User/Author/Admin dropdown)
- [x] Suspend/unsuspend users
- [x] Delete users (with comment anonymization)
- [x] Password reset for JWT users (not Google OAuth)
- [x] Auth provider badge (Google/Email)
- [x] Email notifications for admin actions (password reset, suspend, unsuspend, role change, delete)

**Code Refactoring (NEW - 30 March 2025):**
- [x] AdminPage.jsx reduced from 1688 to 939 lines (45% reduction)
- [x] Created modular admin components: MembersTab, SiteSettingsTab, PaymentsTab, EmailTemplatesTab, DeploymentTab
- [x] Component files in /app/frontend/src/components/admin/
- [x] **Backend route migration COMPLETED** - All routes migrated from monolithic feature_endpoints.py to /app/backend/routes/:
  - auth_routes.py, posts_routes.py, settings_routes.py
  - deployment_routes.py, email_templates_routes.py
  - authors_routes.py, polls_routes.py, analytics_routes.py
  - social_routes.py, moderation_routes.py, directory_routes.py, audio_routes.py
  - All 12 modular route files registered in server.py
  - feature_endpoints.py DELETED (no longer needed)

**Email Template Editors (NEW - 30 March 2025):**
- [x] **Three editor modes:** Simple editor, Visual builder, HTML editor
- [x] Simple editor: colour pickers, button text, footer text inputs
- [x] HTML editor: Custom HTML textarea with variable support
- [x] **Drag-and-drop Visual Builder (NEW):**
  - [x] Powered by Unlayer react-email-editor
  - [x] Full-screen modal interface
  - [x] Drag-and-drop components: Columns, Button, Divider, Heading, Paragraph, Image, Social, Menu, HTML
  - [x] Content/Blocks/Body configuration tabs
  - [x] Export design button saves to backend
  - [x] Merge tags for variables: {site_name}, {user_name}, {site_url}, {button_text}
- [x] Variable support across all editors: {site_name}, {user_name}, {header_color}, {button_color}, etc.
- [x] "Custom HTML active" badge when custom template is set
- [x] "Clear custom HTML" button to revert to simple editor
- [x] Live preview with iframe for both simple and custom templates

**Deployment & Email Templates (NEW - 30 March 2025):**
- [x] Deployment readiness checker (database, Stripe, email, OAuth, environment)
- [x] Production preparation endpoint for switching Stripe keys
- [x] Email templates management with 8 templates:
  - new_post, password_reset, account_suspended, account_unsuspended
  - role_changed, account_deleted, welcome, newsletter_welcome
- [x] Template customization: subject, header_color, button_color, footer_text
- [x] Template preview and test email sending

**Profile Improvements (NEW - 30 March 2025):**
- [x] Dynamic auth method text (Google vs Email/Password)
- [x] Sign-in method field display
- [x] Correct pricing display (£0/£3/£7)
- [x] Admin privilege notice on Membership tab
- [x] Admin bypass for subscription requirements

**UI/UX Enhancements:**
- [x] Trending posts sidebar
- [x] Rant of the Week featured card
- [x] Related posts section
- [x] Reading progress bar
- [x] Dynamic author persona (Site Settings)
- [x] Custom favicon (MessageSquare icon)
- [x] Quick /rant page for fast post creation
- [x] Pricing page with tier badges (Free/Supporter/Premium)
- [x] Clickable category boxes for filtering
- [x] Compact search icon in navbar
- [x] Dashboard Quick actions (Write a rant, View saved, Account settings)
- [x] Footer navigation cleanup (no P-word overload)
- [x] Navbar/Footer consistency: All one-word items (Articles, Polls, Pricing, About, Contact)

**Audio Rants (TTS) - NEW:**
- [x] Text-to-speech using OpenAI TTS (via Emergent Key)
- [x] 6 voice options (Nova, Alloy, Echo, Fable, Onyx, Shimmer)
- [x] Playback speed control (0.75x to 2x)
- [x] Volume control with mute toggle
- [x] Audio caching for performance

**Code Quality Improvements (30 March 2025):**
- [x] Replaced MD5 with SHA-256 for OAuth nonce generation (security fix)
- [x] Removed hardcoded credentials from 6 test files - moved to environment variables
- [x] Fixed React hook dependencies in EmailTemplatesTab (useCallback pattern)
- [x] Fixed empty catch blocks in LoginModal.jsx
- [x] Fixed array index as key in 7 components (ProfilePage, PostPage, MemberDirectory, CategoriesSection, AnalyticsDashboard, PricingPage, AuthorSection)
- [x] Extracted inline options object in EmailTemplatesTab.jsx to useMemo
- [x] Removed unused variable in social_service.py
- [x] **Full hook dependencies refactor (30 March 2025):**
  - AdminPage.jsx: Extracted 5 fetch functions to useCallback with proper dependencies
  - ProfilePage.jsx: Extracted fetchUserData to useCallback
  - PostPage.jsx: Extracted fetchPostData and 8 handler functions to useCallback
  - RantPage.jsx: Extracted handleSubmit to useCallback
- [x] Created reusable custom hooks: `/app/frontend/src/hooks/usePostActions.js`
- [x] Created shared components: ShareMenu.jsx, PostMetadata.jsx, CommentForm.jsx
- [x] **Comprehensive code cleanup (30 March 2025):**
  - Removed ALL 40 console.log/console.error statements from frontend
  - Replaced Python wildcard imports with explicit imports (server.py, additional_endpoints.py, payment_admin_endpoints.py)
  - Fixed bare except clauses in polls_routes.py
  - Fixed `== True/False` comparisons to use `is True/False` in test files
  - Removed unused variables in test files
  - Extracted magic numbers to named constants in RantPage.jsx
- [x] **Component refactoring (30 March 2025):**
  - PostPage.jsx: 448 → 348 lines (-22%), extracted PostActions.jsx and CommentSection.jsx
  - MemberDirectory.jsx: 379 → 293 lines (-23%), extracted MemberCard.jsx
  - All lint checks pass (JavaScript & Python)
- [x] **Major code quality refactoring (30 March 2025):**
  - AdminPage.jsx: 948 → 701 lines (-26%), extracted SocialMediaTab.jsx (full social credentials management)
  - EmailTemplatesTab.jsx: 647 → 248 lines (-62%), split into 7 sub-components in /app/frontend/src/components/admin/email/:
    - TemplateList.jsx, SimpleEditor.jsx, HtmlEditor.jsx, VisualBuilderTab.jsx, TemplateActions.jsx, EmailPreview.jsx, DragDropBuilder.jsx
  - usePostActions.js: Refactored with proper error handling via toast notifications
  - payment_admin_endpoints.py: 489 → 289 lines (-41%), logic moved to /app/backend/helpers/payment_helpers.py and admin_helpers.py
  - additional_endpoints.py: 414 → 266 lines (-36%), logic moved to /app/backend/helpers/comment_helpers.py
  - Created new /app/backend/helpers/ package with modular helper functions
  - All empty catch blocks replaced with toast notifications for user-visible errors
  - All React hook dependencies properly specified in useCallback/useEffect
  - 100% pass on iteration_17.json tests (20/20 backend, 100% frontend)

### Future/Backlog 📦
- All core features implemented! 🎉
- **Pre-deployment final configuration:** Switch Stripe from test to LIVE mode, configure production domains in Google OAuth

## Key API Endpoints

**Authentication:**
- `POST /api/auth/session`, `GET /api/auth/me`

**Posts:**
- `GET /api/posts`, `GET /api/posts/search`, `GET /api/posts/trending`
- `GET /api/posts/rant-of-the-week`, `GET /api/posts/{id}/related`
- `GET /api/posts/scheduled` (admin/author only)
- `POST /api/posts` (authors/admins with optional scheduled_at)
- `GET /api/posts/{id}/audio/info` (audio availability)
- `GET /api/posts/{id}/audio` (audio stream MP3)
- `GET /api/feed/rss`

**Authors:**
- `POST /api/authors/apply`, `GET /api/authors/my-application`
- `GET /api/authors/applications` (admin), `POST /api/authors/applications/{id}/review`
- `GET /api/authors` (public list)

**Polls:**
- `GET /api/polls`, `GET /api/polls/{id}`, `POST /api/polls`
- `POST /api/polls/{id}/vote`, `GET /api/posts/{id}/poll`

**Analytics:**
- `POST /api/analytics/track/view/{id}`, `POST /api/analytics/track/share/{id}`
- `GET /api/analytics/admin`, `GET /api/analytics/my`, `GET /api/analytics/posts/{id}`

**Moderation:**
- `GET /api/moderation/queue`, `POST /api/moderation/posts/{id}/review`

**Social Media:**
- `GET /api/social/platforms`, `POST /api/social/post/{id}`, `GET /api/social/status/{id}`
- `GET /api/settings/social-credentials`, `PUT /api/settings/social-credentials`

**Member Directory:**
- `GET /api/members/directory` (premium only, admin sees all)
- `PUT /api/members/directory/settings`

## Environment Variables

```env
# Backend .env
MONGO_URL=mongodb://...
DB_NAME=irked
SITE_URL=https://irked.co.uk
EMERGENT_LLM_KEY=sk-emergent-xxx (for AI moderation)
RESEND_API_KEY=re_xxx (optional)
SENDER_EMAIL=hello@irked.co.uk

# Social Media (all optional - configurable via Admin UI)
TWITTER_API_KEY, TWITTER_API_SECRET, TWITTER_ACCESS_TOKEN, TWITTER_ACCESS_SECRET
LINKEDIN_ACCESS_TOKEN, LINKEDIN_ORG_ID
FACEBOOK_PAGE_ID, FACEBOOK_ACCESS_TOKEN
BLUESKY_HANDLE, BLUESKY_APP_PASSWORD
MASTODON_INSTANCE, MASTODON_ACCESS_TOKEN
THREADS_ACCESS_TOKEN, THREADS_USER_ID
```

## Test Reports
- `/app/test_reports/iteration_17.json` - 100% pass - Code quality refactoring: Component splits, helper modules, error handling
- `/app/test_reports/iteration_16.json` - 100% pass - Route migration validation

## Recent Updates (31 March 2025)

### Admin Member Management Enhancements
- **Profile Editing:** Admins can now edit Name and Email for non-Google users via new PUT `/api/admin/users/{user_id}/profile` endpoint
- **Delete Button UX:** Improved tooltip to explain why delete is disabled for admin users ("Change role to User first to delete")
- **Event Propagation:** Fixed button clicks in member list not opening unintended modals
- **AI Moderation Badges:** Added "AI moderated" badges to posts on homepage and post detail pages

### Files Modified
- `/app/backend/helpers/admin_helpers.py` - Added `update_user_profile` function
- `/app/backend/helpers/__init__.py` - Exported new helper
- `/app/backend/payment_admin_endpoints.py` - Added PUT `/api/admin/users/{user_id}/profile` endpoint
- `/app/frontend/src/components/admin/MembersTab.jsx` - Added stopPropagation to buttons, improved delete tooltip
- `/app/frontend/src/components/PostsSection.jsx` - Added AI moderated badge
- `/app/frontend/src/pages/PostPage.jsx` - Added AI moderated badge

## Deployment Status
- **Deployment Check:** ✅ PASS (30 March 2025)
- **CORS:** Fixed - Now uses regex pattern to allow all emergentagent.com and emergent.host subdomains
- **Environment Variables:** All properly configured
- **No Hardcoded Domains:** Verified
- **Ready for Production:** YES
- `/app/test_reports/iteration_15.json` - 100% pass - Modular routes verification, Email HTML editor
- `/app/test_reports/iteration_14.json` - 100% pass - Deployment checker, Email templates management
- `/app/test_reports/iteration_13.json` - 13/13 tests passing (100%) - Admin member management, Profile improvements, Quick actions, Footer links
- `/app/test_reports/iteration_8.json` - 15/15 tests passing (100%) - Audio Rants TTS
- `/app/test_reports/iteration_7.json` - 15/15 tests passing (100%) - Favicon + Stripe settings
- `/app/test_reports/iteration_6.json` - 19/19 tests passing (100%) - AI moderation, scheduled posts, member directory
