"""The record of who accepted the Terms of Use."""
import pytest

from conftest import PASSWORD
from models import TermsAcceptance
from test_security import login

BODY = {'username': 'carol', 'email': 'carol@x.com', 'password': PASSWORD}


def accepted(app):
    with app.app_context():
        return [(row.cognito_id, row.version, row.accepted_at is not None) for row in TermsAcceptance.query]


def test_signup_records_the_accepted_version(app, browser):
    assert browser().post('/auth/signup', json={**BODY, 'acceptedTerms': '2026-12-29'}).status_code == 200
    assert accepted(app) == [('sub-carol', '2026-12-29', True)]
    # Signing up again only sends a new code
    assert browser().post('/auth/signup', json={**BODY, 'acceptedTerms': '2027-01-01'}).status_code == 200
    assert len(accepted(app)) == 1


def test_signup_without_terms_still_works(app, browser):
    assert browser().post('/auth/signup', json=BODY).status_code == 200
    assert accepted(app) == []


def test_a_rejected_signup_records_nothing(app, browser):
    assert browser().post('/auth/signup', json={**BODY, 'password': 'short', 'acceptedTerms': 'v'}).status_code == 400
    assert accepted(app) == []


@pytest.mark.parametrize('version', ['', 'x' * 21, 7, True, ['v']])
def test_signup_refuses_an_odd_version(app, browser, version):
    assert browser().post('/auth/signup', json={**BODY, 'acceptedTerms': version}).status_code == 400
    assert accepted(app) == []


def test_deleting_the_account_deletes_the_record(app, browser):
    client = browser()
    client.post('/auth/signup', json={**BODY, 'acceptedTerms': 'v1'})
    client.post('/auth/signup_confirmation', json={'username': 'carol', 'verificationCode': '1'})
    assert login(client, 'carol').status_code == 200
    assert accepted(app)
    assert client.delete('/auth/deleteprofile').status_code == 200
    assert accepted(app) == []
