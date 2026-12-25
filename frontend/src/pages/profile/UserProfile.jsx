import React, { useContext, useState } from 'react';
import baseApi from '../../hooks/baseApi';
import { useNavigate } from 'react-router-dom';
import { Card, Button, Modal } from 'react-bootstrap';
import useFetchSettings from '../../hooks/useFetchSettings';
import useLoad from '../../hooks/useLoad';
import { errorText } from '../../hooks/errorText';
import Loading from '../../components/common/Loading';
import LoadError from '../../components/common/LoadError';
import { layoutName } from '../../components/keyboard/keyboardLayouts';
import { Context } from '../../App';
import ROUTES from '../../Routes';
import { clearLocalSession } from '../../auth/localSession';

const UserProfile = () => {
    const api = baseApi();

    const { fetchSettings } = useFetchSettings(false);
    const { data, error, reload } = useLoad(async () => {
        const [user, settings, lessons] = await Promise.all([
            api.get('/auth/getuserprofile'), fetchSettings(), api.get('/lessons/all'),
        ]);
        return { user: user.data, settings, progress: lessons.data.completion_percentage };
    });
    const [, setSignedIn] = useContext(Context);
    const navigate = useNavigate();
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState('');

    const handleDeleteProfile = async () => {
        setDeleting(true);
        setDeleteError('');
        try {
            await api.delete('/auth/deleteprofile');
            clearLocalSession();
            // Finish this first, or ProtectedRoute would lead the next login back to this page
            await navigate(ROUTES.LOGIN, { flushSync: true });
            setSignedIn(false);
        } catch (error) {
            setDeleteError(errorText(error, "We couldn't delete your profile. Please try again."));
            setDeleting(false);
        }
    };

    if (error) return <LoadError title="We couldn't load your profile" error={error} onRetry={reload} />;
    if (!data) return <Loading />;

    const { user, settings, progress } = data;
    return (
        <div className="user-profile-container">
            <h1 className="profile-title">User Profile</h1>
            <Card className="profile-card">
                <Card.Body>
                    {/* bdi: a name in Arabic or Hebrew must not reorder the text around it */}
                    <Card.Title as="h2" className="profile-header">Welcome, <bdi>{user.username}</bdi>!</Card.Title>
                    <Card.Text className="profile-details"><strong>Email:</strong> {user.email}</Card.Text>
                    <Card.Text className="profile-details"><strong>Learning Layout:</strong> {layoutName(settings.user_learning_layout)}</Card.Text>
                    <Card.Text className="profile-details"><strong>Keyboard Layout:</strong> {layoutName(settings.keyboard_layout)}</Card.Text>
                    <Card.Text className="profile-details"><strong>Lessons Completed:</strong> {progress}%</Card.Text>
                    <Card.Text className="profile-details"><strong>Speed Goal:</strong> {settings.typing_speed_goal} WPM</Card.Text>
                    <Button variant="danger" onClick={() => setConfirmDelete(true)}>
                        Delete Profile
                    </Button>
                </Card.Body>
            </Card>

            <Modal show={confirmDelete} onHide={() => setConfirmDelete(false)} centered aria-labelledby="delete-profile-title">
                <Modal.Header closeButton>
                    <Modal.Title as="h2" id="delete-profile-title">Delete your profile?</Modal.Title>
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
