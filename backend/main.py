import gzip
import logging
import os
from urllib.parse import urlsplit

import rollbar
import rollbar.contrib.flask
from flask import Flask, got_request_exception, jsonify, request
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from flask_migrate import Migrate
from flask_restx import Api
from flask_session import Session
from werkzeug.middleware.proxy_fix import ProxyFix

from exts import db, limiter
from models import User, Lesson
from namespaces.auth import auth_ns
from namespaces.lessons import lessons_ns
from namespaces.payment import payment_ns
from namespaces.practice import practice_ns
from namespaces.settings import settings_ns
# admin support WIP
# from admin import admin_bp


###################### Settings ###########################
def init_rollbar(app,config_to_use):
    rollbar.init(
        # Your Rollbar access token
        access_token=config_to_use.ROLLBAR_TOKEN,
        # Environment settings ('development', 'production', etc.)
        environment='production',
        # Your application version
        root=os.path.dirname(os.path.realpath(__file__)),
        allow_logging_basic_config=False,
        # Crash reports must not contain logins. By default they include local variables
        # (Cognito tokens) and the Cookie header (the session ID).
        locals={'enabled': False},
        scrub_fields=rollbar.SETTINGS['scrub_fields'] + ['Cookie', 'Stripe-Signature', 'verificationCode'],
    )
    
    # Attach Rollbar to Flask’s exception handling
    got_request_exception.connect(rollbar.contrib.flask.report_exception, app)


def origin_of(url):
    """'https://site.com/some/path' -> 'https://site.com', which is what browsers send as Origin."""
    parts = urlsplit(url)
    return f'{parts.scheme}://{parts.netloc}'


def register_request_guards(app, allowed_origins):
    @app.before_request
    def block_cross_site_writes():
        # The session cookie is SameSite=None (the site and the API are on different
        # domains), so browsers attach it to requests made by any website. Browsers always
        # send Origin on cross-site writes; Stripe's webhook calls and curl send none.
        if request.method in ('GET', 'HEAD', 'OPTIONS'):
            return None
        origin = request.headers.get('Origin')
        if origin and origin not in allowed_origins and origin != origin_of(request.host_url):
            return jsonify({'message': 'Requests from this website are not allowed.'}), 403
        return None

    @app.after_request
    def add_security_headers(response):
        response.headers.setdefault('X-Content-Type-Options', 'nosniff')
        response.headers.setdefault('X-Frame-Options', 'DENY')
        response.headers.setdefault('Referrer-Policy', 'strict-origin-when-cross-origin')
        response.headers.setdefault('Cache-Control', 'no-store')
        return response

    @app.after_request
    def compress_long_answers(response):
        # Cloud Run sends answers as they are. A long list of results gets about 30 times smaller.
        if (response.mimetype == 'application/json' and not response.is_streamed
                and 'gzip' in request.accept_encodings and 'Content-Encoding' not in response.headers):
            data = response.get_data()
            if len(data) > 2000:
                response.set_data(gzip.compress(data, compresslevel=5))
                response.headers['Content-Encoding'] = 'gzip'
                response.vary.add('Accept-Encoding')
        return response

###################### APP ############################
def create_app(config_to_use):

    app = Flask(__name__)
    app.config.from_object(config_to_use)

    # Use the visitor's address, not the proxy's, for rate limiting
    proxies = config_to_use.TRUSTED_PROXY_COUNT
    app.wsgi_app = ProxyFix(app.wsgi_app, x_for=proxies, x_proto=1 if proxies else 0)

    # No SESSION_COOKIE_DOMAIN: the cookie then belongs to whichever host serves the API.
    # Browsers reject a cookie whose domain does not match that host.
    app.config.update(
        SESSION_COOKIE_NAME     = "session",
        SESSION_COOKIE_SECURE   = True,
        SESSION_COOKIE_HTTPONLY = True,
        SESSION_COOKIE_SAMESITE = "None",
        SESSION_PERMANENT       = True,
        PERMANENT_SESSION_LIFETIME = 3600 * 24 * 30,
        SESSION_REFRESH_EACH_REQUEST = False,  # login_required extends it once a day
        SESSION_TYPE            = config_to_use.SESSION_TYPE  # redis, dynamodb, …
    )

    # Without this, app.logger drops everything below WARNING outside debug mode
    app.logger.setLevel(logging.INFO)

    allowed_origins = [
        origin_of(config_to_use.WEBSITE_URL),  # Website URL
        origin_of(config_to_use.ALLOWED_ORIGIN_PROD),  # Production domain
        origin_of(config_to_use.VERCEL_URL),  # Copy of the site
    ]
    if app.debug:
        allowed_origins.append(origin_of(config_to_use.ALLOWED_ORIGIN_LOCAL))

    CORS(app, 
         supports_credentials=True, 
         resources={r"/*": {
                "origins": allowed_origins,
                "supports_credentials": True
            }},
         allow_headers=["Content-Type", "Authorization"],
         methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"]
         )
    register_request_guards(app, allowed_origins)

    db.init_app(app)
    limiter.init_app(app)
    Session(app)
    init_rollbar(app,config_to_use)

    # The API docs are only served in debug mode
    # (add_specs only works through init_app; the Api constructor ignores it)
    api = Api(doc='/docs' if app.debug else False)
    api.init_app(app, add_specs=app.debug)
    api.add_namespace(auth_ns)
    api.add_namespace(lessons_ns)
    api.add_namespace(payment_ns)
    api.add_namespace(practice_ns)
    api.add_namespace(settings_ns)
    # app.register_blueprint(admin_bp)
    Migrate(app,db)
    JWTManager(app)

    # Rollbar test
    # @app.route('/raise-error')
    # def raise_error():
    #     raise Exception('Rollbar test 1')

    # to create the tables
    # with app.app_context():
    #     db.create_all()

    @app.shell_context_processor
    def make_shell_context():
        
        return {
            "db": db,
            "User": User,
            "lessons": Lesson,
           
        }
    return app
