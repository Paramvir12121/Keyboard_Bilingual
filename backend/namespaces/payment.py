import stripe
from flask import current_app, request, session
from flask_restx import Namespace, Resource

from exts import db
from models import Payment, User
from namespaces.auth import login_required

payment_ns = Namespace('payment', description='Payment related operations')

# login_required has to sit on the method. Above the class it only wraps a class that
# has already been routed, and protects nothing.

@payment_ns.route('/create-checkout-session')
class CreateCheckoutSession(Resource):
    @login_required
    def post(self):
        if not current_app.config['PREMIUM_FOR_SALE']:
            return {"message": "Keyboard Bilingual is free, so there is nothing to buy."}, 410
        user = db.session.get(User, session['user_id'])
        if not user:
            return {"message": "User not found"}, 404
        if user.has_paid:
            return {"message": "You already have premium."}, 409

        stripe.api_key = current_app.config['STRIPE_API_KEY']
        profile_url = current_app.config['WEBSITE_URL'].rstrip('/') + '/user-profile'
        try:
            checkout_session = stripe.checkout.Session.create(
                # The price is ours to decide, never the browser's
                line_items=[{'price': current_app.config['STRIPE_PRICE_ID'], 'quantity': 1}],
                mode='payment',
                customer_email=user.email,
                # The webhook uses this to know who paid
                metadata={'user_id': str(user.id)},
                success_url=profile_url + '?payment=success',
                cancel_url=profile_url + '?payment=canceled',
            )
        except stripe.StripeError:
            current_app.logger.exception('Could not create a Stripe checkout session')
            return {"message": "We couldn't start the checkout. Please try again."}, 502
        return {"url": checkout_session.url}, 200


@payment_ns.route('/webhook')
class StripeWebhook(Resource):
    # Called by Stripe, not by a logged-in user: the signature is what proves who is calling
    def post(self):
        endpoint_secret = current_app.config['STRIPE_WEBHOOK_SECRET']
        if not endpoint_secret:
            current_app.logger.error('STRIPE_WEBHOOK_SECRET is not set, so payments cannot be confirmed')
            return {'message': 'Webhook is not configured'}, 503

        try:
            event = stripe.Webhook.construct_event(
                request.get_data(), request.headers.get('Stripe-Signature', ''), endpoint_secret
            )
        except (ValueError, stripe.SignatureVerificationError):
            return {'message': 'Invalid webhook request'}, 400

        # Some payment methods only settle later, and then send the second event
        if event['type'] in ('checkout.session.completed', 'checkout.session.async_payment_succeeded'):
            checkout_session = event['data']['object']
            # Match on the user we started the checkout for. The email typed at the
            # checkout can be different, or someone else's.
            user_id = (checkout_session.get('metadata') or {}).get('user_id')
            if user_id and checkout_session.get('payment_status') == 'paid':
                user = db.session.get(User, int(user_id))
                if user:
                    # Stripe can send the same event more than once
                    if not user.has_paid:
                        user.has_paid = True
                        db.session.add(Payment(
                            user_id=user.id,
                            amount=(checkout_session.get('amount_total') or 0) / 100,  # Stripe counts in cents
                            currency=checkout_session.get('currency') or '',
                        ))
                        db.session.commit()
                else:
                    current_app.logger.error('Payment received for unknown user %s', user_id)

        return {'status': 'success'}, 200
