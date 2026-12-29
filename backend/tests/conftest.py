"""Runs the real app with a stand-in for Cognito, so no AWS, Stripe or Supabase access is needed.

SQLite by default. To test on Postgres, which Supabase uses, point it at an EMPTY database
(every table in it is dropped after each test):
    TEST_DATABASE_URI=postgresql://user:password@localhost/keyboard_test pytest
"""
import os
import sys
import time
from pathlib import Path

import jwt
import pytest
from botocore.exceptions import ClientError

BACKEND = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND))

DATABASE_URI = os.environ.get('TEST_DATABASE_URI', 'sqlite:///:memory:')
if 'supabase' in DATABASE_URI:
    sys.exit('Refusing to run: these tests drop every table. Use an empty local database.')

# Real settings in .env must not be used here; load_dotenv doesn't override these
os.environ.update(
    SECRET_KEY='test', STRIPE_API_KEY='sk_test_x', STRIPE_WEBHOOK_SECRET='whsec_test',
    STRIPE_PRICE_ID='price_ours', ROLLBAR_TOKEN='x', COGNITO_CLIENT_SECRET='secret',
    COGNITO_REGION='us-east-1', USER_POOL_ID='pool', COGNITO_CLIENT_ID='client',
    COGNITO_DOMAIN='domain', SUPABASE_URI_SECONDARY='postgresql://unused', DEBUG='False',
    WEBSITE_URL='https://keyboardbilingual.com', ALLOWED_ORIGIN_PROD='https://front.run.app',
    TRUSTED_PROXY_COUNT='1', RATELIMIT_STORAGE_URI='memory://',
)

import rollbar  # noqa: E402

import main  # noqa: E402
import namespaces.auth as auth  # noqa: E402
from config import TestConfig  # noqa: E402
from exts import db, limiter  # noqa: E402
from models import Lesson  # noqa: E402

PASSWORD = 'Passw0rd'


class FakeCognito:
    """A user pool that, like Cognito's default, ignores capitals in usernames."""

    def __init__(self):
        self.calls = []
        self.token_lifetime = 3600
        self.fail_with = {}
        self.users = {}
        for name in ('alice', 'bob'):
            self.add(name)

    def add(self, name, email=None, password=PASSWORD, confirmed=True):
        self.users[name.lower()] = {
            'typed': name, 'email': email or f'{name.lower()}@x.com', 'password': password,
            'confirmed': confirmed, 'sub': f'sub-{name.lower()}',
        }

    def __getattr__(self, operation):
        handler = getattr(type(self), f'on_{operation}', None)

        def call(**kwargs):
            self.calls.append((operation, kwargs))
            if operation in self.fail_with:
                self.error(self.fail_with[operation])
            return handler(self, **kwargs) if handler else {}
        return call

    def named(self, operation):
        return [kwargs for name, kwargs in self.calls if name == operation]

    def error(self, code, message='from Cognito'):
        raise ClientError({'Error': {'Code': code, 'Message': message}}, 'op')

    def token(self, **claims):
        return jwt.encode({'exp': int(time.time()) + self.token_lifetime, **claims}, 'k' * 32)

    def on_initiate_auth(self, AuthFlow, AuthParameters, **_):
        if AuthFlow == 'REFRESH_TOKEN_AUTH':
            return {'AuthenticationResult': {'AccessToken': self.token(username='alice')}}
        name = AuthParameters['USERNAME'].lower()
        user = self.users.get(name) or self.error('UserNotFoundException')
        if user['password'] != AuthParameters['PASSWORD']:
            self.error('NotAuthorizedException')
        if not user['confirmed']:
            self.error('UserNotConfirmedException')
        return {'AuthenticationResult': {
            'IdToken': self.token(**{
                'sub': user['sub'], 'email': user['email'], 'email_verified': True,
                'cognito:username': name, 'preferred_username': user['typed'],
            }),
            'AccessToken': self.token(sub=user['sub'], username=name),
            'RefreshToken': f'REFRESH-{name}',
        }}

    def on_sign_up(self, Username, Password, UserAttributes, **_):
        if Username.lower() in self.users:
            self.error('UsernameExistsException')
        if len(Password) < 8:
            self.error('InvalidPasswordException', 'Password not long enough')
        self.add(Username, UserAttributes[0]['Value'], Password, confirmed=False)
        return {'UserSub': self.users[Username.lower()]['sub']}

    def on_confirm_sign_up(self, Username, **_):
        self.users[Username.lower()]['confirmed'] = True
        return {}


@pytest.fixture
def cognito(monkeypatch):
    fake = FakeCognito()
    monkeypatch.setattr(auth, 'get_cognito_client', lambda: fake)
    return fake


@pytest.fixture(scope='session')
def created_app():
    # Once only: Flask-Session adds its table to the shared metadata every time an app is created
    TestConfig.SQLALCHEMY_DATABASE_URI = DATABASE_URI
    if DATABASE_URI.startswith('sqlite'):
        TestConfig.SQLALCHEMY_ENGINE_OPTIONS = {}
    application = main.create_app(TestConfig)
    rollbar.SETTINGS['handler'] = 'blocking'
    return application


@pytest.fixture(autouse=True)
def crash_reports(monkeypatch):
    """What would have been sent to Rollbar."""
    reports = []
    monkeypatch.setattr(rollbar, 'send_payload', lambda payload, token: reports.append(payload))
    return reports


@pytest.fixture
def app(created_app, cognito):
    limiter.reset()
    with created_app.app_context():
        db.create_all()
        db.session.add(Lesson(title='t', topic='T', subtopic='s', keyboard_type='qwerty', keys='a', words='a'))
        db.session.commit()
    yield created_app
    with created_app.app_context():
        db.session.remove()
        db.drop_all()


@pytest.fixture
def browser(app):
    """Returns a function that opens a new browser: a client with its own cookies, over HTTPS."""
    def new():
        client = app.test_client()
        client.environ_base['wsgi.url_scheme'] = 'https'
        client.environ_base['HTTP_X_FORWARDED_PROTO'] = 'https'
        return client
    return new


@pytest.fixture
def alice(browser):
    client = browser()
    assert client.post('/auth/login', json={'username': 'alice', 'password': PASSWORD}).status_code == 200
    return client
