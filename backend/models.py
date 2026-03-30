from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
from enum import Enum

# Enums
class UserRole(str, Enum):
    USER = "user"
    AUTHOR = "author"
    ADMIN = "admin"

class PostStatus(str, Enum):
    DRAFT = "draft"
    PENDING_REVIEW = "pending_review"
    SCHEDULED = "scheduled"
    PUBLISHED = "published"
    REJECTED = "rejected"

class AuthorApplicationStatus(str, Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"

# User Models
class User(BaseModel):
    user_id: str
    email: str
    name: str
    picture: str
    role: str = "user"  # user | author | admin
    membership_tier: str = "free"  # free | supporter | premium
    stripe_customer_id: Optional[str] = None
    bio: Optional[str] = None
    social_links: Optional[dict] = None
    show_in_directory: bool = False  # Opt-in for member directory
    directory_bio: Optional[str] = None  # Public bio for directory
    interests: List[str] = []  # Interests/topics for directory
    created_at: datetime
    updated_at: datetime

class LoginCredentials(BaseModel):
    email: str
    password: str

class RegisterCredentials(BaseModel):
    email: str
    password: str
    name: str

class UserSession(BaseModel):
    user_id: str
    session_token: str
    expires_at: datetime
    created_at: datetime

class UserProfile(BaseModel):
    user_id: str
    email: str
    name: str
    picture: str
    role: str
    membership_tier: str
    created_at: datetime

# Post Models
class Post(BaseModel):
    post_id: str
    title: str
    excerpt: str
    content: str
    category: str
    author_id: str
    author_name: str
    author_picture: str
    status: str = "draft"  # draft | pending_review | published | rejected
    is_published: bool = False
    is_premium: bool = False
    view_count: int = 0
    like_count: int = 0
    moderation_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    published_at: Optional[datetime] = None

class PostCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=200)
    excerpt: str = Field(..., min_length=10, max_length=500)
    content: str = Field(..., min_length=50)
    category: str = Field(..., pattern="^(Rants & vents|Life observations|Unpopular opinions|Personal stories)$")
    is_premium: bool = False
    submit_for_review: bool = False
    scheduled_at: Optional[datetime] = None  # If set, schedule for future publication

class PostUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=3, max_length=200)
    excerpt: Optional[str] = Field(None, min_length=10, max_length=500)
    content: Optional[str] = Field(None, min_length=50)
    category: Optional[str] = None
    is_published: Optional[bool] = None
    is_premium: Optional[bool] = None

# Comment Models
class Comment(BaseModel):
    comment_id: str
    post_id: str
    user_id: str
    user_name: str
    user_picture: str
    content: str
    parent_comment_id: Optional[str] = None
    like_count: int = 0
    created_at: datetime
    updated_at: datetime

class CommentCreate(BaseModel):
    content: str = Field(..., min_length=1, max_length=1000)
    parent_comment_id: Optional[str] = None

class CommentUpdate(BaseModel):
    content: str = Field(..., min_length=1, max_length=1000)

# Contact Models
class ContactSubmission(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    email: str = Field(..., pattern=r"^[\w\.-]+@[\w\.-]+\.\w+$")
    message: str = Field(..., min_length=10, max_length=2000)

class ContactRecord(BaseModel):
    submission_id: str
    name: str
    email: str
    message: str
    status: str = "new"  # new | read | replied
    created_at: datetime

# Payment Models
class PaymentTransaction(BaseModel):
    transaction_id: str
    user_id: Optional[str] = None
    session_id: str
    payment_type: str  # subscription | tip
    amount: float
    currency: str
    tier: Optional[str] = None
    target_post_id: Optional[str] = None
    target_author_id: Optional[str] = None
    payment_status: str  # pending | paid | failed | expired
    stripe_customer_id: Optional[str] = None
    metadata: dict = {}
    created_at: datetime
    updated_at: datetime

class SubscriptionCheckout(BaseModel):
    tier: str = Field(..., pattern="^(supporter|premium)$")

class TipCheckout(BaseModel):
    post_id: str
    amount: str = Field(..., pattern="^(small|medium|large)$")

# Response Models
class MessageResponse(BaseModel):
    message: str

class StatsResponse(BaseModel):
    total_users: int
    total_posts: int
    total_comments: int
    total_revenue: float

# Site Settings Models
class AuthorSettings(BaseModel):
    name: str = "Site Author"
    role: str = "Founder"
    image: str = ""
    bio: str = ""
    expertise: List[str] = []

class SocialMediaHandles(BaseModel):
    twitter: str = ""
    linkedin: str = ""
    facebook: str = ""
    bluesky: str = ""
    mastodon: str = ""
    threads: str = ""
    instagram: str = ""

class SocialMediaCredentials(BaseModel):
    twitter_api_key: str = ""
    twitter_api_secret: str = ""
    twitter_access_token: str = ""
    twitter_access_secret: str = ""
    linkedin_access_token: str = ""
    linkedin_org_id: str = ""
    facebook_page_id: str = ""
    facebook_access_token: str = ""
    bluesky_handle: str = ""
    bluesky_app_password: str = ""
    mastodon_instance: str = ""
    mastodon_access_token: str = ""
    threads_access_token: str = ""
    threads_user_id: str = ""

class SiteSettings(BaseModel):
    site_name: str = "Irked"
    tagline: str = "Sometimes you just need to vent"
    description: str = "A space for honest expression and authentic voices."
    author: AuthorSettings = AuthorSettings()
    primary_author_email: str = "dan@irked.co.uk"  # Primary author shown on homepage
    social_links: dict = {}
    social_handles: dict = {}
    social_credentials: dict = {}
    stats: dict = {}
    moderation_settings: dict = {}
    updated_at: Optional[datetime] = None

class SiteSettingsUpdate(BaseModel):
    site_name: Optional[str] = None
    tagline: Optional[str] = None
    description: Optional[str] = None
    author: Optional[dict] = None
    primary_author_email: Optional[str] = None
    social_links: Optional[dict] = None
    social_handles: Optional[dict] = None
    social_credentials: Optional[dict] = None
    stats: Optional[dict] = None
    moderation_settings: Optional[dict] = None

# Author Application Models
class AuthorApplication(BaseModel):
    application_id: str
    user_id: str
    user_name: str
    user_email: str
    writing_sample: str
    reason: str
    portfolio_links: List[str] = []
    status: str = "pending"  # pending | approved | rejected
    admin_notes: Optional[str] = None
    created_at: datetime
    reviewed_at: Optional[datetime] = None
    reviewed_by: Optional[str] = None

class AuthorApplicationCreate(BaseModel):
    writing_sample: str = Field(..., min_length=200, max_length=5000)
    reason: str = Field(..., min_length=50, max_length=1000)
    portfolio_links: List[str] = []

# Poll Models
class PollOption(BaseModel):
    option_id: str
    text: str
    vote_count: int = 0

class Poll(BaseModel):
    poll_id: str
    title: str
    description: Optional[str] = None
    options: List[PollOption]
    poll_type: str = "single"  # single | multiple
    is_standalone: bool = True
    post_id: Optional[str] = None  # If embedded in post
    created_by: str
    is_active: bool = True
    total_votes: int = 0
    created_at: datetime
    ends_at: Optional[datetime] = None

class PollCreate(BaseModel):
    title: str = Field(..., min_length=5, max_length=200)
    description: Optional[str] = Field(None, max_length=500)
    options: List[str] = Field(..., min_items=2, max_items=10)
    poll_type: str = Field("single", pattern="^(single|multiple)$")
    is_standalone: bool = True
    post_id: Optional[str] = None
    ends_at: Optional[datetime] = None

class PollVote(BaseModel):
    option_ids: List[str] = Field(..., min_items=1)

# Analytics Models
class PostAnalytics(BaseModel):
    post_id: str
    views: int = 0
    unique_views: int = 0
    likes: int = 0
    comments: int = 0
    shares: int = 0
    bookmarks: int = 0
    reactions: dict = {}
    avg_read_time: float = 0  # seconds
    
class AuthorAnalytics(BaseModel):
    author_id: str
    total_posts: int = 0
    total_views: int = 0
    total_likes: int = 0
    total_comments: int = 0
    total_shares: int = 0
    followers: int = 0
    top_posts: List[dict] = []

# Social Media Models
class SocialMediaConfig(BaseModel):
    platform: str  # twitter | linkedin | facebook | bluesky | mastodon | threads
    is_enabled: bool = False
    auto_post: bool = False
    credentials_set: bool = False

class SocialPost(BaseModel):
    post_id: str
    platform: str
    external_id: Optional[str] = None
    status: str = "pending"  # pending | posted | failed
    error_message: Optional[str] = None
    posted_at: Optional[datetime] = None

