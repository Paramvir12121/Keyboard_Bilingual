from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()

# Storage comes from RATELIMIT_STORAGE_URI in config.py
limiter = Limiter(key_func=get_remote_address)
