import React, { useEffect, useRef, useState } from 'react';
import { Alert, Button, Container, Card } from 'react-bootstrap';
import baseApi from '../../../hooks/baseApi';
import { errorText } from '../../../hooks/errorText';
import GoalReached from '../../common/GoalReached';
import SingleKeyboard from '../../keyboard/SingleKeyboard';

const Results = ({ lessonId, stats, speedGoal, accuracyGoal, showHeatmap, keyboardLayout, learningLayout }) => {
    const [saveError, setSaveError] = useState('');
    const [canRetry, setCanRetry] = useState(true);
    const [saving, setSaving] = useState(false);
    const saveState = useRef(''); // 'sending' or 'saved': one result per lesson, whoever calls save()
    const headingRef = useRef(null);

    const save = async (retries = 3) => {
        if (saveState.current) return;
        saveState.current = 'sending';
        setSaving(true);
        try {
            await baseApi().post(`/lessons/user_lesson/${lessonId}`, {
                completed: true,
                score: Math.round(stats.wpm),
                completion_time: stats.seconds,
                accuracy: Math.round(stats.accuracy),
                attempts: 1,
                errors: stats.errors,
                error_keys: stats.errorKeys,
            });
            saveState.current = 'saved';
            setSaveError('');
        } catch (error) {
            console.error('Could not save the result:', error);
            saveState.current = '';
            setSaveError(errorText(error));
            setCanRetry(error.response?.status !== 400); // the server would refuse the same result again
            // Only when nothing was sent, or the result could be saved twice. This goes on after the
            // user has left the page, so that the result isn't lost.
            if (error.code === 'ERR_NETWORK') {
                if (!navigator.onLine) window.addEventListener('online', () => save(), { once: true });
                else if (retries > 0) setTimeout(() => save(retries - 1), 2000); // 'online' can come too early
            }
        } finally {
            setSaving(false);
        }
    };

    useEffect(() => { save(); }, []);

    // The text field that had the focus is gone. Not on a button: the user may still be typing.
    useEffect(() => headingRef.current?.focus(), []);

    const missed = Object.entries(stats.errorKeys).sort((a, b) => b[1] - a[1]);

    return (
        <Container>
            {saveError && (
                <Alert variant="danger" className="d-flex justify-content-between align-items-center">
                    Your result wasn&apos;t saved. {saveError}
                    {canRetry && (
                        <Button variant="danger" onClick={() => save()} disabled={saving}>
                            {saving ? 'Saving...' : 'Save Result'}
                        </Button>
                    )}
                </Alert>
            )}
            <Card>
                <Card.Body className='results-card'>
                    <h2 ref={headingRef} tabIndex={-1}>Lesson Results</h2>
                    <div><strong>Speed:</strong> {Math.round(stats.wpm)} WPM <GoalReached value={Math.round(stats.wpm)} goal={speedGoal} /></div>
                    <div><strong>Accuracy:</strong> {Math.round(stats.accuracy)}% <GoalReached value={Math.round(stats.accuracy)} goal={accuracyGoal} /></div>
                    <div><strong>Mistakes:</strong> {stats.errors}</div>
                    <div><strong>Letters and Spaces Typed:</strong> {stats.typed}</div>
                    <div><strong>Time:</strong> {Math.round(stats.seconds)} seconds</div>
                    {missed.length > 0 && (
                        <div>
                            <strong>Keys You Missed:</strong>
                            {missed.map(([key, count]) => (
                                <div key={key}>{key === ' ' ? 'Space' : key.toUpperCase()}: {count}</div>
                            ))}
                        </div>
                    )}
                </Card.Body>
            </Card>
            {showHeatmap && missed.length > 0 && (
                <div className="keyboard-container mt-3">
                    <SingleKeyboard
                        userKeyboardLayout={keyboardLayout}
                        userLearningLayout={learningLayout}
                        text={missed.map(([key]) => key).join('')}
                        missedKeys={stats.errorKeys}
                    />
                </div>
            )}
        </Container>
    );
};

export default Results;
