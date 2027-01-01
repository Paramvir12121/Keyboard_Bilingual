import json
import logging
import time

import pytest
import stripe

from conftest import PASSWORD
from exts import db
from models import Setting, User, UserLesson


def login(client, username='alice', password=PASSWORD, **kwargs):
    return client.post('/auth/login', json={'username': username, 'password': password}, **kwargs)


def session_id(client):
    cookie = client.get_cookie('session')
    return cookie and cookie.value


def rows(app, model, **filters):
    with app.app_context():
        return model.query.filter_by(**filters).all()


# --- Who counts as logged in ---

@pytest.mark.parametrize('method, path', [
    ('GET', '/settings/all'), ('PUT', '/settings/all'), ('GET', '/lessons/all'), ('GET', '/lessons/1'),
    ('POST', '/lessons/user_lesson/1'), ('GET', '/lessons/typingspeed'), ('GET', '/practice/history'), ('GET', '/practice/stories/dracula'), ('GET', '/auth/getuserprofile'),
    ('GET', '/auth/checklogin'), ('DELETE', '/auth/deleteprofile'), ('POST', '/payment/create-checkout-session'),
])
def test_logged_out_visitors_get_401(browser, method, path):
    assert browser().open(path, method=method, json={}).status_code == 401


def test_login_cookie_belongs_to_the_api_host(browser):
    cookies = login(browser()).headers.getlist('Set-Cookie')
    assert len(cookies) == 1
    assert 'Domain=' not in cookies[0]
    for attribute in ('Secure', 'HttpOnly', 'SameSite=None'):
        assert attribute in cookies[0]


def test_the_language_of_an_account(browser):
    def language_after(**choice):
        answer = browser().post('/auth/login', json={'username': 'alice', 'password': PASSWORD, **choice})
        return answer.get_json()['language']
    assert language_after(language='fr') == 'fr'  # the first login
    assert language_after(language='en') == 'fr'  # only what the browser prefers
    assert language_after(language='en', language_chosen=True) == 'en'
    assert language_after(language='xx', language_chosen=True) == 'en'
    assert language_after() == 'en'


def test_login_changes_the_session_id(browser):
    client = browser()
    login(client, 'bob')
    planted = session_id(client)
    login(client, 'alice')
    assert session_id(client) != planted

    attacker = browser()
    attacker.set_cookie('session', planted)
    assert attacker.get('/auth/checklogin').status_code == 401


def test_logout_ends_the_session_even_with_an_expired_token(browser, cognito):
    cognito.token_lifetime = -10
    client = browser()
    login(client)
    old = session_id(client)
    assert client.post('/auth/logout').status_code == 200
    assert cognito.named('revoke_token')[0]['Token'] == 'REFRESH-alice'

    next_person = browser()
    next_person.set_cookie('session', old)
    assert next_person.get('/settings/all').status_code == 401


def test_logout_works_when_cognito_is_down(alice, cognito):
    cognito.fail_with['revoke_token'] = 'InternalErrorException'
    assert alice.post('/auth/logout').status_code == 200
    assert alice.get('/settings/all').status_code == 401


def test_expired_access_token_is_refreshed(browser, cognito):
    cognito.token_lifetime = -10
    client = browser()
    login(client, 'ALICE')
    cognito.token_lifetime = 3600
    assert client.get('/auth/getuserprofile').status_code == 200
    # Cognito rejects a hash made from the name as typed
    from namespaces.auth import get_secret_hash
    assert cognito.named('initiate_auth')[-1]['AuthParameters']['SECRET_HASH'] == get_secret_hash('alice', 'client', 'secret')


def test_expired_refresh_token_asks_for_login(browser, cognito):
    cognito.token_lifetime = -10
    client = browser()
    login(client)
    cognito.fail_with['initiate_auth'] = 'NotAuthorizedException'
    assert client.get('/auth/getuserprofile').status_code == 401
    assert client.get('/settings/all').status_code == 401


# --- Accounts ---

def test_capitals_in_username_reach_the_same_account(app, browser):
    first = login(browser(), 'alice').get_json()
    second = login(browser(), 'Alice')
    assert second.status_code == 200
    assert second.get_json()['user_id'] == first['user_id']
    assert len(rows(app, User)) == 1


def test_accounts_from_before_cognito_ids_were_stored_are_kept(app, browser):
    with app.app_context():
        db.session.add(User(username='Alice', email='alice@x.com', has_paid=True))
        db.session.commit()
    assert login(browser(), 'alice').status_code == 200
    user, = rows(app, User)
    assert user.has_paid and user.cognito_id == 'sub-alice'


def test_changing_preferred_username_does_not_reach_another_account(app, browser, cognito):
    with app.app_context():
        db.session.add(User(username='victim', email='victim@x.com', has_paid=True))
        db.session.commit()
    cognito.users['bob']['typed'] = 'victim'
    assert login(browser(), 'bob').get_json()['username'] == 'bob'
    assert not rows(app, User, username='victim')[0].cognito_id


def test_signup_ignores_an_email_sent_at_confirmation(app, browser):
    client = browser()
    assert client.post('/auth/signup', json={'username': 'mallory', 'email': 'mallory@x.com', 'password': PASSWORD}).status_code == 200
    assert login(client, 'mallory').get_json()['code'] == 'UserNotConfirmedException'
    client.post('/auth/signup_confirmation', json={'username': 'mallory', 'verificationCode': '1', 'email': 'victim@x.com'})
    assert login(client, 'mallory').get_json()['email'] == 'mallory@x.com'
    assert not rows(app, User, email='victim@x.com')


def test_signup_explains_a_rejected_password(browser):
    response = browser().post('/auth/signup', json={'username': 'new', 'email': 'new@x.com', 'password': 'short'})
    assert (response.status_code, response.get_json()['message']) == (400, 'Password not long enough')


def test_signup_refuses_names_that_do_not_fit_the_database(browser):
    for body in ({'username': 'n' * 81, 'email': 'a@x.com'}, {'username': 'new', 'email': 'a' * 116 + '@x.com'}):
        response = browser().post('/auth/signup', json={**body, 'password': PASSWORD})
        assert (response.status_code, 'shorter' in response.get_json()['message']) == (400, True)


def test_login_and_reset_do_not_reveal_who_has_an_account(browser):
    client = browser()
    wrong_password, no_account = login(client, 'alice', 'wrong'), login(client, 'nobody', 'wrong')
    assert wrong_password.status_code == no_account.status_code == 401
    assert wrong_password.get_json()['message'] == no_account.get_json()['message']

    path = '/auth/reset_forgotten_password_request'
    answers = [client.post(path, json=body) for body in (
        {'username': 'alice'}, {'username': 'nobody'}, {'email': 'nobody@x.com'})]
    assert len({(answer.status_code, answer.data) for answer in answers}) == 1


def test_password_reset_by_email(alice, browser, cognito):
    client = browser()
    assert client.post('/auth/reset_forgotten_password_request', json={'email': 'Alice@x.com'}).status_code == 201
    assert cognito.named('forgot_password')[0]['Username'] == 'alice'
    assert client.post('/auth/reset_forgotten_password_confirmation', json={
        'email': 'alice@x.com', 'password': 'NewPassw0rd', 'verificationCode': '123456'}).status_code == 201
    assert cognito.named('confirm_forgot_password')[0]['Username'] == 'alice'


def test_resend_code_uses_the_username(browser, cognito):
    client = browser()
    assert client.post('/auth/signup_resend_code', json={'username': 'alice'}).status_code == 200
    assert cognito.named('resend_confirmation_code')[0]['Username'] == 'alice'
    assert client.post('/auth/signup_resend_code', json={'email': 'a@x.com'}).status_code == 400


@pytest.mark.parametrize('body', [None, [], 'text', {}, {'username': None, 'password': 5}])
def test_malformed_logins_are_rejected(browser, body):
    assert browser().post('/auth/login', json=body).status_code == 400


def test_login_attempts_are_limited(browser):
    # Cloud Run adds the visitor's address, after anything the visitor made up
    client = browser()
    here = {'X-Forwarded-For': '203.0.113.1'}
    elsewhere = {'X-Forwarded-For': '203.0.113.9'}
    faked = {'X-Forwarded-For': '198.51.100.7, 203.0.113.1'}
    assert [login(client, 'alice', 'wrong', headers=here).status_code for _ in range(11)] == [401] * 10 + [429]
    assert 'Too many attempts' in login(client, headers=here).get_json()['message']
    assert login(client, headers=faked).status_code == 429
    # Someone else, and the same person at another address, can still log in
    assert login(client, 'bob', headers=here).status_code == 200
    assert login(browser(), 'alice', headers=elsewhere).status_code == 200


def test_delete_profile_removes_only_your_data(app, alice, browser, cognito):
    bob = browser()
    login(bob, 'bob')
    for client in (alice, bob):
        client.get('/settings/all')
        client.post('/lessons/user_lesson/1', json={'completed': True, 'score': 40})
    assert alice.delete('/auth/deleteprofile').status_code == 200
    assert cognito.named('delete_user')
    assert alice.get('/settings/all').status_code == 401
    assert [user.username for user in rows(app, User)] == ['bob']
    assert len(rows(app, Setting)) == len(rows(app, UserLesson)) == 1


def test_delete_profile_keeps_everything_if_cognito_refuses(app, alice, cognito):
    alice.get('/settings/all')
    cognito.fail_with['delete_user'] = 'NotAuthorizedException'
    assert alice.delete('/auth/deleteprofile').status_code == 502
    assert len(rows(app, User)) == len(rows(app, Setting)) == 1


# --- Secrets, errors and headers ---

def test_logs_contain_no_secrets(browser, caplog, capfd):
    caplog.set_level(logging.DEBUG)
    client = browser()
    login(client)
    client.get('/settings/all')
    client.post('/auth/reset_forgotten_password_confirmation', json={
        'username': 'alice', 'password': 'NewPassw0rd', 'verificationCode': '987654'})
    client.post('/auth/logout')
    output = caplog.text + ''.join(capfd.readouterr())
    assert 'logged in' in output
    for secret in (PASSWORD, 'NewPassw0rd', '987654', 'REFRESH-', 'eyJ', 'alice@x.com'):
        assert secret not in output


def test_crash_reports_contain_no_secrets(browser, crash_reports, monkeypatch):
    client = browser()
    client.set_cookie('session', 'planted-session-id')
    monkeypatch.setattr('namespaces.auth.find_or_create_user', lambda claims: 1 / 0)
    assert login(client).status_code == 500
    report = json.dumps(crash_reports, default=str)
    assert 'ZeroDivisionError' in report
    for secret in (PASSWORD, 'REFRESH-', 'eyJ', 'planted-session-id'):
        assert secret not in report


def test_other_websites_cannot_act_as_the_user(alice, browser):
    evil = {'Origin': 'https://evil.com'}
    assert alice.post('/auth/logout', headers=evil).status_code == 403
    assert alice.put('/settings/all', json={'typing_speed_goal': 1}, headers=evil).status_code == 403
    assert 'Access-Control-Allow-Origin' not in alice.get('/settings/all', headers=evil).headers

    site = {'Origin': 'https://keyboardbilingual.com'}
    response = alice.put('/settings/all', json={'typing_speed_goal': 70}, headers=site)
    assert response.status_code == 200
    assert response.headers['Access-Control-Allow-Origin'] == site['Origin']

    # The copy of the site on Vercel may too, but not every site there
    for origin, status in (('https://learn-colemak.vercel.app', 200), ('https://other.vercel.app', 403)):
        assert login(browser(), headers={'Origin': origin}).status_code == status


def test_docs_are_hidden_and_headers_are_set(browser):
    client = browser()
    assert client.get('/docs').status_code == 404
    assert client.get('/swagger.json').status_code == 404
    headers = client.get('/auth/checklogin').headers
    assert headers['X-Content-Type-Options'] == 'nosniff'
    assert headers['Strict-Transport-Security'] == 'max-age=31536000'


# --- Settings and lessons ---

def test_settings_cannot_be_moved_to_another_account(app, alice, browser):
    login(browser(), 'bob')
    before = alice.get('/settings/all').get_json()
    for value in (2, None):
        assert alice.put('/settings/all', json={'user_id': value, 'id': 99, 'typing_speed_goal': 77}).status_code == 200
    setting, = rows(app, Setting)
    assert (setting.id, setting.user_id, setting.typing_speed_goal) == (before['id'], before['user_id'], 77)


def test_first_settings_save_is_kept(alice):
    assert alice.put('/settings/all', json={'typing_speed_goal': '77', 'user_learning_layout': 'colemak'}).status_code == 200
    saved = alice.get('/settings/all').get_json()
    assert (saved['typing_speed_goal'], saved['user_learning_layout']) == (77, 'colemak')


@pytest.mark.parametrize('change', [
    {'typing_speed_goal': ''}, {'typing_speed_goal': 10**30}, {'accuracy_goal': 'nan'},
    {'keyboard_layout': '<script>'}, {'show_keyboard': 'yes'}, {'show_advice': 'no'}, {'key_hint': 'sometimes'}, {'passage_length': 'endless'}, {'sounds_enabled': 1},
])
def test_bad_settings_are_rejected(alice, change):
    assert alice.put('/settings/all', json=change).status_code == 400


def test_sounds_and_hints_are_off_until_chosen(alice):
    saved = alice.get('/settings/all').get_json()
    assert (saved['sounds_enabled'], saved['key_hint'], saved['show_own_letters']) == (False, 'off', True)
    # The page sends only what was changed
    alice.put('/settings/all', json={'typing_speed_goal': 70})
    alice.put('/settings/all', json={'key_hint': 'mistake'})
    assert saved['show_advice'] is True
    saved = alice.put('/settings/all', json={'sounds_enabled': True, 'show_own_letters': False, 'show_advice': False}).get_json()
    assert saved['show_advice'] is False
    assert (saved['sounds_enabled'], saved['key_hint'], saved['show_own_letters']) == (True, 'mistake', False)
    assert saved['typing_speed_goal'] == 70


def test_lessons_load_before_settings_exist(alice):
    assert len(alice.get('/lessons/all').get_json()['lessons']) == 1


def test_lesson_results(app, alice):
    url = '/lessons/user_lesson/1'
    result = {'completed': True, 'score': '45', 'completion_time': 5, 'accuracy': '95', 'attempts': 1, 'errors': 0}
    assert alice.post(url, json=result).status_code == 201
    assert alice.post(url, json={**result, 'error_keys': {chr(97 + i % 26) * 20 + str(i): 5 for i in range(40)}}).status_code == 201
    for score in (99999, -1, 'NaN', 'Infinity', 'abc'):
        assert alice.post(url, json={**result, 'score': score}).status_code == 400
    assert alice.post('/lessons/user_lesson/999', json=result).status_code == 404
    assert alice.get('/lessons/typingspeed').status_code == 200
    assert [lesson.score for lesson in rows(app, UserLesson)] == [45, 45]


# --- Payments ---

def test_nothing_is_for_sale_by_default(alice, monkeypatch):
    monkeypatch.setattr(stripe.checkout.Session, 'create', lambda **_: pytest.fail('A checkout was started'))
    assert alice.post('/payment/create-checkout-session').status_code == 410


def test_checkout_uses_our_price_and_the_logged_in_user(app, alice, monkeypatch):
    monkeypatch.setitem(app.config, 'PREMIUM_FOR_SALE', True)
    created = {}

    def create(**kwargs):
        created.update(kwargs)
        return type('Session', (), {'url': 'https://checkout.stripe.com/x'})
    monkeypatch.setattr(stripe.checkout.Session, 'create', create)
    response = alice.post('/payment/create-checkout-session', json={'priceId': 'price_theirs'})
    assert response.get_json() == {'url': 'https://checkout.stripe.com/x'}
    assert created['line_items'] == [{'price': 'price_ours', 'quantity': 1}]
    assert created['metadata'] == {'user_id': '1'}
    assert created['success_url'].startswith('https://keyboardbilingual.com/')


def send_webhook(client, checkout, secret='whsec_test', kind='checkout.session.completed'):
    payload = json.dumps({'id': 'evt_1', 'object': 'event', 'type': kind,
                          'data': {'object': {'object': 'checkout.session', **checkout}}})
    now = int(time.time())
    signature = stripe.WebhookSignature._compute_signature(f'{now}.{payload}', secret)
    return client.post('/payment/webhook', data=payload, headers={'Stripe-Signature': f't={now},v1={signature}'})


def test_webhook_gives_premium_to_whoever_paid(app, alice, browser):
    login(browser(), 'bob')
    paid = {'metadata': {'user_id': '1'}, 'payment_status': 'paid', 'customer_details': {'email': 'bob@x.com'}}

    assert send_webhook(browser(), paid, secret='whsec_wrong').status_code == 400
    assert browser().post('/payment/webhook', data='{}').status_code == 400
    assert send_webhook(browser(), {**paid, 'payment_status': 'unpaid'}).status_code == 200
    assert not rows(app, User, has_paid=True)

    assert send_webhook(browser(), paid).status_code == 200
    assert [user.username for user in rows(app, User, has_paid=True)] == ['alice']


def test_supabase_address_always_requires_ssl():
    from config import require_ssl
    assert require_ssl('postgresql://h/db') == 'postgresql://h/db?sslmode=require'
    assert require_ssl('postgresql://h/db?a=b') == 'postgresql://h/db?a=b&sslmode=require'
    assert require_ssl('postgresql://h/db?sslmode=verify-full') == 'postgresql://h/db?sslmode=verify-full'


def test_reset_finds_a_username_that_looks_like_an_email(app, browser, cognito):
    with app.app_context():
        db.session.add(User(username='Bo@home', email='bo@x.com'))
        db.session.commit()
    path = '/auth/reset_forgotten_password_request'
    assert browser().post(path, json={'email': 'bo@home'}).status_code == 201
    assert cognito.named('forgot_password')[-1]['Username'] == 'Bo@home'


def test_reset_prefers_the_email_address_over_such_a_username(app, alice, browser, cognito):
    with app.app_context():
        db.session.add(User(username='alice@x.com', email='other@x.com'))
        db.session.commit()
    browser().post('/auth/reset_forgotten_password_request', json={'email': 'alice@x.com'})
    assert cognito.named('forgot_password')[-1]['Username'] == 'alice'
