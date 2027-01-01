import base64
import hashlib
import hmac
import time
from datetime import datetime
from functools import lru_cache, wraps

import boto3
import jwt
from botocore.config import Config
from botocore.exceptions import BotoCoreError, ClientError
from flask import current_app, g, jsonify, make_response, request, session
from flask_limiter.util import get_remote_address
from flask_restx import Resource, Namespace, fields
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError

from exts import db, limiter
from lesson_data import LANGUAGES
from models import Payment, PracticeResult, Setting, StoryProgress, TermsAcceptance, User, UserLesson



auth_ns = Namespace('auth', description='User Authentication APIs namespace')

# Never log request bodies, tokens, cookies or session contents in this file.

BAD_LOGIN = 'Username or password is incorrect.'
BAD_CODE = 'That code is wrong or has expired. Check it, or request a new one.'
TOO_MANY_ATTEMPTS = 'Too many attempts. Please wait a while and try again.'
EMAIL_TAKEN = {'message': 'There is already an account with this email address.', 'field': 'email'}
USERNAME_TAKEN = {'message': 'This username is taken. Please choose another one.', 'field': 'username'}
SESSION_EXPIRED = 'Your session has expired. Please log in again.'
RESET_REQUESTED = ("If that account exists, we've sent a code to its email address. "
                   "If nothing arrives, wait a few minutes and try again.")

# Cognito error code -> what the user sees. A missing account gets the same answer as a
# wrong password or code, so these endpoints can't be used to find out who has an account.
COGNITO_ERRORS = {
    'NotAuthorizedException': (BAD_LOGIN, 401),
    'UserNotFoundException': (BAD_LOGIN, 401),
    'UserNotConfirmedException': ('Please confirm your email address before logging in.', 403),
    'PasswordResetRequiredException': ('Please reset your password before logging in.', 403),
    'CodeMismatchException': (BAD_CODE, 400),
    'ExpiredCodeException': (BAD_CODE, 400),
    'InvalidParameterException': ('Please check the details you entered and try again.', 400),
    'LimitExceededException': (TOO_MANY_ATTEMPTS, 429),
    'TooManyRequestsException': (TOO_MANY_ATTEMPTS, 429),
    'TooManyFailedAttemptsException': (TOO_MANY_ATTEMPTS, 429),
}


# What a call to Cognito can raise: an answer that says no, or no answer at all
COGNITO_FAILURES = (ClientError, BotoCoreError)


@lru_cache
def cognito_client(region):
    """Making one takes a while, and threads can share it, but not the session that it comes from."""
    # By default, it would wait for minutes when Cognito can't be reached
    return boto3.session.Session().client('cognito-idp', region_name=region, config=Config(
        connect_timeout=5, read_timeout=15, retries={'total_max_attempts': 2}))


def get_cognito_client():
    return cognito_client(current_app.config['COGNITO_REGION'])


def error_code(error):
    """Cognito's name for what went wrong, or that of the exception if Cognito didn't answer."""
    return error.response['Error']['Code'] if isinstance(error, ClientError) else type(error).__name__

# Reusable error handling
def handle_cognito_error(error):
    code = error_code(error)
    if isinstance(error, BotoCoreError):
        current_app.logger.error('Could not reach Cognito: %s', error)
        return {'message': 'The login service does not answer. Please try again in a few minutes.'}, 503
    if code == 'InvalidPasswordException':
        # Cognito explains which password rule was missed
        return {'message': error.response['Error']['Message']}, 400
    if code in COGNITO_ERRORS:
        message, status = COGNITO_ERRORS[code]
        return {'message': message, 'code': code}, status
    current_app.logger.error('Unexpected Cognito error: %s', error)
    return {'message': 'Something went wrong on our side. Please try again.'}, 502


#get secret hash
def get_secret_hash(username, client_id, client_secret):
    message = username + client_id
    dig = hmac.new(client_secret.encode('utf-8'), msg=message.encode('utf-8'), digestmod=hashlib.sha256).digest()
    return base64.b64encode(dig).decode()

def cognito_secret_hash(username):
    return get_secret_hash(username, current_app.config['COGNITO_CLIENT_ID'], current_app.config['COGNITO_CLIENT_SECRET'])

def read_claims(token):
    # These tokens came straight from Cognito over TLS and never reach the browser,
    # so there is no untrusted copy whose signature would need checking.
    return jwt.decode(token, options={"verify_signature": False})

def json_body():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        auth_ns.abort(400, 'No data provided')
    return data

def required_text(data, *names):
    values = [data.get(name) for name in names]
    if not all(isinstance(value, str) and value.strip() for value in values):
        auth_ns.abort(400, 'Please fill in all the fields.')
    return values

######################### Rate limits #############################

def visitor_and_account():
    data = request.get_json(silent=True)
    data = data if isinstance(data, dict) else {}
    account = data.get('username') or data.get('email') or ''
    return f'{get_remote_address()}|{str(account).strip().lower()}'

def rate_limited(per_account, per_visitor):
    """Limit attempts on one account, and attempts overall, from the same address."""
    message = 'Too many attempts. Please wait a few minutes and try again.'
    def decorator(f):
        f = limiter.limit(per_account, key_func=visitor_and_account, error_message=message)(f)
        return limiter.limit(per_visitor, error_message=message)(f)
    return decorator

######################### Access checks #############################

def refresh_token_if_needed(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        access_token = session.get('access_token')
        refresh_token = session.get('refresh_token')

        if not access_token or not refresh_token:
            session.clear()
            return {"message": SESSION_EXPIRED}, 401

        claims = read_claims(access_token)
        if claims.get('exp', 0) <= time.time():
            # The secret hash must use the name Cognito knows the user by, which can differ
            # in upper/lower case from what they typed.
            username = claims.get('username') or session.get('username')
            try:
                response = get_cognito_client().initiate_auth(
                    ClientId=current_app.config['COGNITO_CLIENT_ID'],
                    AuthFlow='REFRESH_TOKEN_AUTH',
                    AuthParameters={
                        'REFRESH_TOKEN': refresh_token,
                        'SECRET_HASH': cognito_secret_hash(username)
                    }
                )
            except COGNITO_FAILURES as error:
                if error_code(error) in ('NotAuthorizedException', 'UserNotFoundException'):
                    session.clear()
                    return {"message": SESSION_EXPIRED}, 401
                return handle_cognito_error(error)

            auth_result = response['AuthenticationResult']
            session['access_token'] = auth_result['AccessToken']
            # Only present when refresh token rotation is switched on in Cognito
            if auth_result.get('RefreshToken'):
                session['refresh_token'] = auth_result['RefreshToken']

        return f(*args, **kwargs)
    return decorated_function

def payment_required(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if 'user_id' not in session:
            return {"message": "Unauthorized"}, 401
        user_id = session.get('user_id')
        user = User.query.get(user_id)
        if not user.has_paid:
            return {"message": "Payment required"}, 402
        return f(*args, **kwargs)
    return decorated_function


def login_required(f):
    """Put this above marshal_with. Underneath it, the 401 gets marshalled into a
    200 with empty fields and logged-out visitors look logged in."""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        user_id = session.get('user_id')
        # The account can be deleted in another browser
        g.user = None if user_id is None else db.session.get(User, user_id)
        if not g.user:
            if user_id is not None:
                session.clear()
            # Return a full Response object
            return make_response(jsonify({"message": "Authentication Required"}), 401)
        # A change saves the session and its cookie for another 30 days. Once a day is enough.
        today = datetime.utcnow().date().isoformat()
        if session.get('extended') != today:
            session['extended'] = today
        return f(*args, **kwargs)
    return decorated_function

######################### Users #############################

def find_or_create_user(claims):
    """Return the local user for a Cognito ID token.

    Cognito's 'sub' is the only identifier that never changes. Rows created before it was
    stored are matched once by username, or by verified email when only the case differs.
    """
    sub = claims['sub']
    email = claims['email']
    cognito_username = claims['cognito:username']
    # Signup stores the name as typed in preferred_username. Users can change that attribute
    # in Cognito, so it only counts when it is the same name in different capitals.
    display_name = claims.get('preferred_username') or ''
    if display_name.lower() != cognito_username.lower():
        display_name = cognito_username
    email_verified = claims.get('email_verified') in (True, 'true')

    user = User.query.filter_by(cognito_id=sub).first()
    if not user:
        unlinked = User.query.filter(User.cognito_id.is_(None))
        user = unlinked.filter(User.username.in_([cognito_username, display_name])).first()
        if not user and email_verified:
            user = unlinked.filter(
                func.lower(User.username) == cognito_username.lower(),
                func.lower(User.email) == email.lower(),
            ).first()

    if not user:
        user = User(username=display_name, email=email)
        db.session.add(user)

    user.cognito_id = sub
    # Older rows hold whatever email the browser sent at signup; the token has the real one
    if email_verified and user.email != email and not User.query.filter(User.email == email, User.id != user.id).first():
        user.email = email
    db.session.commit()
    return user

########################## MODELS #############
login_model = auth_ns.model('Login', {
    # 'email': fields.String(required=True, description='The user email'),
    'username': fields.String(required=True, description='The user username'),
     'password': fields.String(description='The user password'),
})
signup_model = auth_ns.model('Signup', {
    'email': fields.String(required=True, description='The user email'),
    'password': fields.String(description='The user password'),
    'username': fields.String(required=True, description='The user username'),
    'acceptedTerms': fields.String(description='The version of the Terms of Use that the user accepted'),
})
signup_confirmation_model = auth_ns.model('Signup_Confirmation', {
    'username': fields.String(required=True, description='The user username'),
    'verificationCode': fields.String(required=True, description='The verification string'),
})
resend_code_model = auth_ns.model('ResendCode', {
    'username': fields.String(required=True, description='The user username'),
})
reset_password_request_model = auth_ns.model('ResetPasswordRequest', {
    'username': fields.String(description='The user username'),
    'email': fields.String(description='The user email, if the username is not known'),
})
reset_password_confirmation_model = auth_ns.model('ResetPasswordConfirmation', {
    'username': fields.String(description='The user username'),
    'email': fields.String(description='The user email, if the username is not known'),
    'password': fields.String(required=True, description='New password'),
    'verificationCode': fields.String(required=True, description='Verification code sent to email')
})
######################### APIs #############################


@auth_ns.route('/signup')
class SignUp(Resource):
    @auth_ns.expect(signup_model)
    @rate_limited(per_account='5 per hour', per_visitor='20 per hour')
    def post(self):
        data = json_body()
        username, email, password = required_text(data, 'username', 'email', 'password')
        accepted_terms = data.get('acceptedTerms')
        if accepted_terms is not None and not (
                isinstance(accepted_terms, str) and 0 < len(accepted_terms) <= TermsAcceptance.version.type.length):
            return {'message': 'Please reload the page and try again.'}, 400
        # Cognito allows more than our columns hold; such an account could sign up but never log in
        if len(username) > User.username.type.length or len(email) > User.email.type.length:
            return {'message': 'Please use a shorter username or email address.'}, 400

        if User.query.filter(func.lower(User.email) == email.lower()).first():
            return EMAIL_TAKEN, 409
        if User.query.filter(func.lower(User.username) == username.lower()).first():
            return USERNAME_TAKEN, 409

        client = get_cognito_client()
        client_id = current_app.config['COGNITO_CLIENT_ID']
        secret_hash = cognito_secret_hash(username)

        try:
            created = client.sign_up(
                ClientId=client_id,
                SecretHash=secret_hash,
                Username=username,
                Password=password,
                UserAttributes=[
                    {'Name': 'email', 'Value': email},
                    {'Name': 'preferred_username', 'Value': username},
                ],
            )
            if accepted_terms:
                db.session.add(TermsAcceptance(cognito_id=created['UserSub'], version=accepted_terms))
                db.session.commit()
            return {'message': 'Almost done. We have emailed you a code to confirm your address.'}, 200
        except COGNITO_FAILURES as error:
            if error_code(error) != 'UsernameExistsException':
                return handle_cognito_error(error)

        # Signed up before but maybe never confirmed: send a new code instead
        try:
            client.resend_confirmation_code(
                ClientId=client_id,
                SecretHash=secret_hash,
                Username=username,
            )
            return {'message': 'You already signed up with this username. We have sent a new code to the email you used.'}, 200
        except COGNITO_FAILURES as error:
            if error_code(error) == 'InvalidParameterException':  # already confirmed
                return USERNAME_TAKEN, 409
            return handle_cognito_error(error)


@auth_ns.route('/signup_resend_code')
class SignupResendCode(Resource):
    @auth_ns.expect(resend_code_model)
    @rate_limited(per_account='5 per hour', per_visitor='20 per hour')
    def post(self):
        username, = required_text(json_body(), 'username')
        try:
            get_cognito_client().resend_confirmation_code(
                ClientId=current_app.config['COGNITO_CLIENT_ID'],
                SecretHash=cognito_secret_hash(username),
                Username=username,
            )
        except COGNITO_FAILURES as error:
            # An unknown or already confirmed account gets the same answer as a real one
            if error_code(error) not in ('UserNotFoundException', 'InvalidParameterException'):
                return handle_cognito_error(error)
        return {'message': 'If that account is waiting to be confirmed, we have sent a new code to its email address.'}, 200

@auth_ns.route('/signup_confirmation')
class SignupConfirmation(Resource):
    @auth_ns.expect(signup_confirmation_model)
    @rate_limited(per_account='10 per 15 minutes', per_visitor='60 per hour')
    def post(self):
        username, verification_code = required_text(json_body(), 'username', 'verificationCode')
        try:
            get_cognito_client().confirm_sign_up(
                ClientId=current_app.config['COGNITO_CLIENT_ID'],
                Username=username,
                SecretHash=cognito_secret_hash(username),
                ConfirmationCode=verification_code.strip(),
            )
        except COGNITO_FAILURES as error:
            if error_code(error) in ('UserNotFoundException', 'NotAuthorizedException'):
                return {'message': BAD_CODE}, 400
            return handle_cognito_error(error)
        # The local user is created at first login, from the email Cognito verified.
        # An email sent by the browser here could belong to anyone.
        return {'message': 'Email confirmed. You can log in now.'}, 200


def language_at_login(user, data):
    """The language of the account. The first login decides it, and so does a visitor who has just chosen another one."""
    language = data.get('language')
    settings = Setting.query.filter_by(user_id=user.id).first()
    if language in LANGUAGES and (not settings or data.get('language_chosen') is True):
        settings = settings or Setting.get_or_create(user.id)
        settings.language = language
        db.session.commit()
    return settings.language if settings else 'en'


@auth_ns.route('/login')
class Login(Resource):
    @auth_ns.expect(login_model)
    @rate_limited(per_account='10 per 5 minutes', per_visitor='60 per 5 minutes')
    def post(self):
        username, password = required_text(json_body(), 'username', 'password')

        try:
            response = get_cognito_client().initiate_auth(
                ClientId=current_app.config['COGNITO_CLIENT_ID'],
                AuthFlow='USER_PASSWORD_AUTH',
                AuthParameters={
                    'USERNAME': username,
                    'PASSWORD': password,
                    'SECRET_HASH': cognito_secret_hash(username),
                }
            )
        except COGNITO_FAILURES as error:
            return handle_cognito_error(error)

        auth_result = response.get('AuthenticationResult', {})
        id_token = auth_result.get('IdToken')
        access_token = auth_result.get('AccessToken')
        refresh_token = auth_result.get('RefreshToken')
        if not id_token or not access_token or not refresh_token:
            current_app.logger.error('Cognito login returned no tokens, challenge: %s', response.get('ChallengeName'))
            return {'message': 'Something went wrong on our side. Please try again.'}, 502

        try:
            user = find_or_create_user(read_claims(id_token))
        except IntegrityError:
            db.session.rollback()
            current_app.logger.exception('Login could not be linked to a local user')
            return {'message': 'This email address or username is already used by another account.'}, 409

        # A new session ID, so that one planted in this browser beforehand is worthless
        current_app.session_interface.regenerate(session)
        session.clear()
        session['username'] = user.username
        session['user_id'] = user.id
        session['email'] = user.email
        session['refresh_token'] = refresh_token
        session['access_token'] = access_token
        session.permanent = True
        current_app.logger.info('User %s logged in', user.id)
        return {'message': 'Login successful', 'user_id': user.id, 'username': user.username, 'email': user.email,
                'language': language_at_login(user, json_body())}, 200


def username_for_reset(data):
    """The username to reset, looked up by email if needed. None if there is no such account."""
    if data.get('username'):
        return required_text(data, 'username')[0]
    email, = required_text(data, 'email')
    email = email.strip().lower()
    # The website sends everything with an @ as an email address, but usernames may have one too
    user = (User.query.filter(func.lower(User.email) == email).first()
            or User.query.filter(func.lower(User.username) == email).first())
    return user.username if user else None


@auth_ns.route('/reset_forgotten_password_request')
class ResetForgottenPasswordRequest(Resource):
    @auth_ns.expect(reset_password_request_model)
    @rate_limited(per_account='5 per hour', per_visitor='30 per hour')
    def post(self):
        username = username_for_reset(json_body())
        if username:
            try:
                get_cognito_client().forgot_password(
                    ClientId=current_app.config['COGNITO_CLIENT_ID'],
                    SecretHash=cognito_secret_hash(username),
                    Username=username,
                )
            except COGNITO_FAILURES as error:
                # Any visible difference here would reveal whether the account exists
                current_app.logger.warning('Password reset request failed: %s', error_code(error))
        return {'message': RESET_REQUESTED}, 201

@auth_ns.route('/reset_forgotten_password_confirmation')
class ResetForgottenPasswordConfirmation(Resource):
    @auth_ns.expect(reset_password_confirmation_model)
    @rate_limited(per_account='10 per 15 minutes', per_visitor='60 per hour')
    def post(self):
        data = json_body()
        password, verification_code = required_text(data, 'password', 'verificationCode')
        username = username_for_reset(data)
        if not username:
            return {'message': BAD_CODE}, 400
        try:
            get_cognito_client().confirm_forgot_password(
                ClientId=current_app.config['COGNITO_CLIENT_ID'],
                Username=username,
                SecretHash=cognito_secret_hash(username),
                ConfirmationCode=verification_code.strip(),
                Password=password,
            )
        except COGNITO_FAILURES as error:
            if error_code(error) in ('UserNotFoundException', 'NotAuthorizedException'):
                return {'message': BAD_CODE}, 400
            return handle_cognito_error(error)
        return {'message': 'Your password has been changed. Please log in.'}, 201

@auth_ns.route('/logout')
class Logout(Resource):
    def post(self):
        refresh_token = session.get('refresh_token')
        # Ending our own session must not depend on Cognito
        session.clear()
        if refresh_token:
            try:
                get_cognito_client().revoke_token(
                    Token=refresh_token,
                    ClientId=current_app.config['COGNITO_CLIENT_ID'],
                    ClientSecret=current_app.config['COGNITO_CLIENT_SECRET'],
                )
            except COGNITO_FAILURES as error:
                current_app.logger.warning('Could not revoke the Cognito refresh token: %s', error)
        return {'message': 'Successfully logged out'}, 200


@auth_ns.route('/protected')
class Protected(Resource):
    @login_required
    @refresh_token_if_needed
    def get(self):
        return {"message": "Authorized"}, 200

@auth_ns.route('/checklogin')
class CheckLogin(Resource):
    @login_required
    @refresh_token_if_needed
    def get(self):
        return {"message": "User is logged in.", "user_id": session['user_id'], "username": session.get('username'), "email": session.get('email')}, 200

@auth_ns.route('/getuserprofile')
class GetUserProfile(Resource):
    @login_required
    @refresh_token_if_needed
    def get(self):
        return {"username": g.user.username, "email": g.user.email, "subscriber": g.user.has_paid}, 200

@auth_ns.route('/deleteprofile')
class DeleteProfile(Resource):
    @login_required
    @refresh_token_if_needed
    def delete(self):
        """Permanently delete the account in Cognito and everything stored about it here."""
        user = g.user
        for model in (UserLesson, Setting, Payment, StoryProgress, PracticeResult):
            model.query.filter_by(user_id=user.id).delete()
        TermsAcceptance.query.filter_by(cognito_id=user.cognito_id).delete()
        db.session.delete(user)
        db.session.flush()
        try:
            get_cognito_client().delete_user(AccessToken=session['access_token'])
        except COGNITO_FAILURES as error:
            db.session.rollback()
            current_app.logger.error('Could not delete a Cognito user: %s', error_code(error))
            return {'message': "We couldn't delete your account. Please log in again and retry."}, 502
        db.session.commit()
        session.clear()
        return {'message': 'Your account has been deleted.'}, 200
