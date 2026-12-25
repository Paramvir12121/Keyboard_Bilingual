import React, { useState } from 'react';
import baseApi from '../../hooks/baseApi';
import { Card, Button, Modal } from 'react-bootstrap';

// Not shown anywhere: everything is free. To sell something again, put this on a page and set
// PREMIUM_FOR_SALE=True in the backend.
const StripeHostedPages = () => {
    const api = baseApi();
    const [showModal, setShowModal] = useState(false);
    const [error, setError] = useState('');

    const handleShow = () => setShowModal(true);
    const handleClose = () => setShowModal(false);

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError('');

        try {
            const response = await api.post('/payment/create-checkout-session');
            
            const { url } = response.data;
            if (url) {
                window.location.assign(url); // Stripe sends them back to the profile page
            }
        } catch (error) {
            setError(error.response?.data?.message || "We couldn't start the checkout. Please try again.");
        }
    };

    return (
        <>
            <Button variant="primary" onClick={handleShow}>
                Get Premium and Go add free
            </Button>

            <Modal show={showModal} onHide={handleClose} centered>
                <Modal.Header closeButton>
                    <Modal.Title>Keyboard Bilingual Premium</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <div className="profile-card">
                        <div className="product">
                            <div className="description">
                                <h3>Unlock All Features</h3>
                                <p>Get an ad-free experience and full access for just $13.99.</p>
                            </div>
                        </div>
                    </div>
                    {error && <p className="text-danger mt-3 mb-0" role="alert">{error}</p>}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={handleClose}>
                        Close
                    </Button>
                    <Button variant="primary" onClick={handleSubmit}>
                        One-time Payment
                    </Button>
                </Modal.Footer>
            </Modal>
        </>
    );
};

export default StripeHostedPages;
