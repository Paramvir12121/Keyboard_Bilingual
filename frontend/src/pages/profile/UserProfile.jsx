import React, { useContext, useEffect, useState } from 'react';
import baseApi from '../../hooks/baseApi';
import { useNavigate } from 'react-router-dom';
import { Card, Button, Modal } from 'react-bootstrap';
import StripeHostedPages from '../stripe/StripeHostedPages';
import useFetchSettings from '../../hooks/useFetchSettings';
import Cookies from 'js-cookie';
import { Context } from '../../App';
import ROUTES from '../../Routes';
import { clearLocalSession } from '../../auth/localSession';

const UserProfile = () => {
    const api = baseApi();

    const [userData, setUserData] = useState(null);
    const [error, setError] = useState(null);
    const { settings: settingData } = useFetchSettings();
    const [, setSignedIn] = useContext(Context);
    const navigate = useNavigate();
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState('');
    const [completePercentage, setCompletePercentage] = useState(null);
    useEffect(() => {
        setCompletePercentage(Cookies.get('completePercentage')) ; 
    }, []);

    useEffect(() => {
        const fetchUserData = async () => {
            try {
                const response = await api.get('/auth/getuserprofile', { withCredentials: true });
                if (response.data) {
                    setUserData(response.data);
                }
            } catch (error) {
                setError(error.response?.data?.message || "An unexpected error occurred");
            }
        };


        fetchUserData();
    }, []);

    

    const handleDeleteProfile = async () => {
        setDeleting(true);
        setDeleteError('');
        try {
            await api.delete('/auth/deleteprofile');
            clearLocalSession();
            setSignedIn(false);
            navigate(ROUTES.LOGIN);
        } catch (error) {
            setDeleteError(error.response?.data?.message || "We couldn't delete your profile. Please try again.");
            setDeleting(false);
        }
    };

    return (
        <div className="user-profile-container">
            <h1 className="profile-title">User Profile</h1>
            {error ? (
                <p className="error-message">{error}</p>
            ) : (
                userData ? (
                    <Card className="profile-card">
                        <Card.Body>
                            <Card.Title className="profile-header">Welcome, {userData.username}!</Card.Title>
                            <Card.Text className="profile-details"><strong>Email:</strong> {userData.email}</Card.Text>
                            <Card.Text className="profile-details"><strong>Keybord Format You are currently Learning:</strong> {settingData?.user_learning_layout}</Card.Text>
                            <Card.Text className="profile-details"><strong>Keyboard Layout:</strong> {settingData?.keyboard_layout}</Card.Text>
                            <Card.Text className="profile-details"><strong>Keyboard Progress:</strong> {completePercentage ?? 0}%</Card.Text>
                            <Card.Text className="profile-details"><strong>Speed Goal:</strong> {settingData?.typing_speed_goal} WPM</Card.Text>
                            {!userData.subscriber && (
                                <Card.Text className="profile-details">
                                <StripeHostedPages />
                                </Card.Text>
                            )}
                            <Button variant="danger" onClick={() => setConfirmDelete(true)} className="delete-profile-btn">
                                Delete Profile
                            </Button>
                        </Card.Body>
                    </Card>
                ) : (
                    <p className="loading-message">Loading...</p>
                )
            )}

            <Modal show={confirmDelete} onHide={() => setConfirmDelete(false)} centered>
                <Modal.Header closeButton>
                    <Modal.Title>Delete your profile?</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    This permanently deletes your account, settings and lesson history. You can't undo it.
                    {deleteError && <p className="text-danger mt-3 mb-0" role="alert">{deleteError}</p>}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setConfirmDelete(false)} disabled={deleting}>
                        Keep Profile
                    </Button>
                    <Button variant="danger" onClick={handleDeleteProfile} disabled={deleting}>
                        {deleting ? 'Deleting...' : 'Delete Profile'}
                    </Button>
                </Modal.Footer>
            </Modal>
        </div>
    );
};

export default UserProfile;
