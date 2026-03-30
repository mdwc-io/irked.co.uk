# Routes module
from .auth_routes import create_auth_router
from .posts_routes import create_posts_router
from .settings_routes import create_settings_router, DEFAULT_SITE_SETTINGS
from .deployment_routes import create_deployment_router
from .email_templates_routes import create_email_templates_router

__all__ = [
    'create_auth_router',
    'create_posts_router',
    'create_settings_router',
    'create_deployment_router',
    'create_email_templates_router',
    'DEFAULT_SITE_SETTINGS'
]
