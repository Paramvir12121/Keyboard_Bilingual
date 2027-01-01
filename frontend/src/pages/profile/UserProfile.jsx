import { useContext, useState } from 'react';
import baseApi from '../../hooks/baseApi';
import { getLessons } from '../../hooks/getLessons';
import { useNavigate } from 'react-router-dom';
import { Card, Button, Modal } from 'react-bootstrap';
import useFetchSettings from '../../hooks/useFetchSettings';
import useLoad from '../../hooks/useLoad';
import { forgetUnsaved } from '../../hooks/unsaved';
import { errorText } from '../../hooks/errorText';
import StatList from '../../components/common/StatList';
import Loading from '../../components/common/Loading';
import LoadError from '../../components/common/LoadError';
import { layoutName } from '../../components/keyboard/keyboardLayouts';
import { Context } from '../../App';
import ROUTES from '../../Routes';
import { clearLocalSession } from '../../auth/localSession';
import { percent, rich, t, wpm } from '../../i18n/language';

const UserProfile = () => {
    const api = baseApi();

    const { fetchSettings } = useFetchSettings(false);
    const { data, error, reload } = useLoad(async () => {
        const [user, settings, lessons] = await Promise.all([
            api.get('/auth/getuserprofile'), fetchSettings(), getLessons(),
        ]);
        return { user: user.data, settings, progress: lessons.completion_percentage };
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
            forgetUnsaved(data.user.username);
            clearLocalSession();
            // Finish this first, or ProtectedRoute would lead the next login back to this page
            await navigate(ROUTES.LOGIN, { flushSync: true });
            setSignedIn(false);
        } catch (error) {
            setDeleteError(errorText(error, t("We couldn't delete your profile. Please try again.")));
            setDeleting(false);
        }
    };

    if (error) return <LoadError title={t("We couldn't load your profile")} error={error} onRetry={reload} />;
    if (!data) return <Loading />;

    const { user, settings, progress } = data;
    return (
        <div className="narrow-page">
            <h1>{t('Profile')}</h1>
            <Card className="mb-4">
                <Card.Body>
                    {/* bdi: a name in Arabic or Hebrew must not reorder the text around it */}
                    <Card.Title as="h2">{rich('Welcome, {name}!', { name: <bdi>{user.username}</bdi> })}</Card.Title>
                    <StatList
                        className="rows"
                        stats={[
                            [t('Email'), user.email],
                            [t('Learning Layout'), layoutName(settings.user_learning_layout)],
                            [t('Keyboard Layout'), layoutName(settings.keyboard_layout)],
                            [t('Lessons Completed'), percent(progress)],
                            [t('Speed Goal'), wpm(settings.typing_speed_goal)],
                        ]}
                    />
                </Card.Body>
            </Card>
            {/* Rarely needed, and the dialog has the red button */}
            <Button variant="secondary" onClick={() => setConfirmDelete(true)}>{t('Delete Profile')}</Button>

            <Modal show={confirmDelete} onHide={() => setConfirmDelete(false)} centered aria-labelledby="delete-profile-title">
                <Modal.Header closeButton>
                    <Modal.Title as="h2" id="delete-profile-title">{t('Delete your profile?')}</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {t("This permanently deletes your account, settings and lesson history. You can't undo it.")}
                    {deleteError && <p className="text-danger mt-3 mb-0" role="alert">{deleteError}</p>}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setConfirmDelete(false)} disabled={deleting}>
                        {t('Keep Profile')}
                    </Button>
                    <Button variant="danger" onClick={handleDeleteProfile} disabled={deleting}>
                        {deleting ? t('Deleting...') : t('Delete Profile')}
                    </Button>
                </Modal.Footer>
            </Modal>
        </div>
    );
};

export default UserProfile;
