from decouple import config
from exts import db
import os
from datetime import timedelta

from dotenv import load_dotenv


# ENV_FILE points at a mounted secrets file (dotenv format), e.g. from Secret Manager,
# so that .env never has to be copied into the Docker image.
if os.getenv('ENV_FILE'):
    load_dotenv(os.environ['ENV_FILE'])
load_dotenv()

BASE_DIR = os.path.dirname(os.path.realpath(__file__))


def not_blank(value):
    if not value.strip():
        raise ValueError('must not be empty')
    return value


def require_ssl(uri):
    return uri if 'sslmode=' in uri else uri + ('&' if '?' in uri else '?') + 'sslmode=require'


class Config:
    # No default on purpose: a guessable key is worse than refusing to start.
    SECRET_KEY = config('SECRET_KEY', cast=not_blank)
    # Everything is free. While this is off, nobody can start a payment and the Stripe
    # settings below can stay empty.
    PREMIUM_FOR_SALE = config('PREMIUM_FOR_SALE', cast=bool, default=False)
    STRIPE_API_KEY = config('STRIPE_API_KEY', default='')
    STRIPE_PRICE_ID = config('STRIPE_PRICE_ID', default='price_1PsWPYHmg8SPUB4ZXGciQSGv')
    STRIPE_WEBHOOK_SECRET = config('STRIPE_WEBHOOK_SECRET', default=config('STRIPE_ENDPOINT_SECRET', default=''))
    PORT=config('PORT', cast=int, default=5000)
    ROLLBAR_TOKEN = config('ROLLBAR_TOKEN')
    ALLOWED_ORIGIN_LOCAL = config('ALLOWED_ORIGIN_LOCAL', default='http://localhost:5173')
    ALLOWED_ORIGIN_PROD = config('ALLOWED_ORIGIN_PROD', default='https://frontend-service-743073512588.us-east1.run.app')
    WEBSITE_URL = config('WEBSITE_URL',default= "https://keyboardbilingual.com",)
    # The copy of the site on Vercel. Logins from there are refused without this.
    VERCEL_URL = config('VERCEL_URL', default='https://learn-colemak.vercel.app')
    # How many proxies in front of the app add to X-Forwarded-For. keyboardbilingual.com calls
    # Cloud Run directly, which adds the visitor. With 2, all its visitors would share one
    # address and one rate limit, and anyone could fake theirs. Visitors of the copy on Vercel
    # do share Vercel's addresses, because their requests pass through it.
    TRUSTED_PROXY_COUNT = config('TRUSTED_PROXY_COUNT', cast=int, default=1)
    # In memory, each running instance counts separately. Use a redis:// URL to share.
    RATELIMIT_STORAGE_URI = config('RATELIMIT_STORAGE_URI', default='memory://')
    # Session rows hold login tokens, so expired ones are deleted (on average once per
    # this many requests) instead of piling up in the database.
    SESSION_CLEANUP_N_REQUESTS = 500


class DevConfig(Config):
    SQLALCHEMY_DATABASE_URI = config('DATABASE_URI', default="sqlite:///dev.db")
    SQLALCHEMY_TRACK_MODIFICATIONS = config('SQLALCHEMY_TRACK_MODIFICATIONS', cast=bool, default=False)
    SESSION_TYPE = 'sqlalchemy'
    SESSION_SQLALCHEMY = db
    SESSION_SQLALCHEMY_TABLE = 'sessions'
    DEBUG = config('DEBUG', cast=bool, default=False)
    SQLALCHEMY_ECHO = config('SQLALCHEMY_ECHO', cast=bool, default=False)
    COGNITO_CLIENT_SECRET=config('COGNITO_CLIENT_SECRET')
    COGNITO_REGION = config('COGNITO_REGION')
    COGNITO_USERPOOL_ID = config('USER_POOL_ID')
    COGNITO_CLIENT_ID = config('COGNITO_CLIENT_ID')
    COGNITO_DOMAIN = config('COGNITO_DOMAIN')
    
class TestConfig(Config):
    DEBUG = config('DEBUG', cast=bool, default=False)
    SQLALCHEMY_ECHO = config('SQLALCHEMY_ECHO', cast=bool, default=False)
    SQLALCHEMY_DATABASE_URI = require_ssl(config('SUPABASE_URI_SECONDARY'))
    # Supabase and its pooler close idle connections. Without the check, the first
    # request after a quiet spell gets a dead one and fails with a 500.
    SQLALCHEMY_ENGINE_OPTIONS = {'pool_pre_ping': True, 'pool_recycle': 300}
    SQLALCHEMY_TRACK_MODIFICATIONS = config('SQLALCHEMY_TRACK_MODIFICATIONS', cast=bool, default=False)

    # Cognito settings
    COGNITO_CLIENT_SECRET = config('COGNITO_CLIENT_SECRET')
    COGNITO_REGION = config('COGNITO_REGION')
    COGNITO_USERPOOL_ID = config('USER_POOL_ID')
    COGNITO_CLIENT_ID = config('COGNITO_CLIENT_ID')
    COGNITO_DOMAIN = config('COGNITO_DOMAIN')
    

    # Session management
    SESSION_TYPE = 'sqlalchemy'
    SESSION_SQLALCHEMY = db  # This uses the same SQLAlchemy instance for sessions
    SESSION_SQLALCHEMY_TABLE = 'sessions'

    



class ProdConfig(Config):
    # SQLALCHEMY_DATABASE_URI = os.getenv("DATABASE_URI", "sqlite:///prod.db")
    # DEBUG = os.getenv("DEBUG", False)
    # SQLALCHEMY_ECHO = os.getenv("ECHO", False)
    # SQLALCHEMY_TRACK_MODIFICATIONS = os.getenv("SQLALCHEMY_TRACK_MODIFICATIONS", False)
    pass


