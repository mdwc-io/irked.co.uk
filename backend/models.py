from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime

# User Models
class User(BaseModel):
    user_id: str
    email: str
    name: str
    picture: str
    role: str = "user"  # user | admin
    membership_tier: str = "free"  # free | supporter | premium
    stripe_customer_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime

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
    is_published: bool = False
    is_premium: bool = False
    view_count: int = 0
    like_count: int = 0
    created_at: datetime
    updated_at: datetime
    published_at: Optional[datetime] = None

class PostCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=200)
    excerpt: str = Field(..., min_length=10, max_length=500)
    content: str = Field(..., min_length=50)
    category: str = Field(..., pattern="^(Rants & vents|Life observations|Unpopular opinions|Personal stories)$")
    is_premium: bool = False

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

class SiteSettings(BaseModel):
    site_name: str = "Irked"
    tagline: str = "Sometimes you just need to vent"
    description: str = "A space for honest expression and authentic voices."
    author: AuthorSettings = AuthorSettings()
    social_links: dict = {}
    stats: dict = {}
    updated_at: Optional[datetime] = None

class SiteSettingsUpdate(BaseModel):
    site_name: Optional[str] = None
    tagline: Optional[str] = None
    description: Optional[str] = None
    author: Optional[dict] = None
    social_links: Optional[dict] = None
    stats: Optional[dict] = None
