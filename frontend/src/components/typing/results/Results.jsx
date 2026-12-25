import React, { useEffect, useRef, useState } from 'react';
import { Alert, Button, Container, Card } from 'react-bootstrap';
import baseApi from '../../../hooks/baseApi';
import { errorText } from '../../../hooks/errorText';
import GoalReached from '../../common/GoalReached';
import SingleKeyboard from '../../keyboard/SingleKeyboard';

const Results = ({ lessonId, stats, speedGoal, accuracyGoal, showHeatmap, keyboardLayout, learningLayout }) => {
    const [saveError, setSaveError] = useState('');
    const [saving, setSaving] = useState(false);
    const saveState = useRef(''); // 'sending' or 'saved': one result per lesson, whoever calls save()
    const headingRef = useRef(null);

    const save = async () => {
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
            // Also after the user has left this page, so that the result isn't lost
            if (!navigator.onLine) window.addEventListener('online', save, { once: true });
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
                    <Button variant="danger" onClick={save} disabled={saving}>
                        {saving ? 'Saving...' : 'Save result'}
                    </Button>
                </Alert>
            )}
            <Card>
                <Card.Body className='results-card'>
                    <h2 ref={headingRef} tabIndex={-1}>Typing Test Results</h2>
                    <div><strong>Words Per Minute:</strong> {stats.wpm.toFixed(2)} <GoalReached value={stats.wpm} goal={speedGoal} /></div>
                    <div><strong>Accuracy:</strong> {stats.accuracy.toFixed(2)}% <GoalReached value={stats.accuracy} goal={accuracyGoal} /></div>
                    <div><strong>Error Count:</strong> {stats.errors}</div>
                    <div><strong>Total Characters:</strong> {stats.typed}</div>
                    <div><strong>Time Elapsed:</strong> {stats.seconds.toFixed(1)} seconds</div>
                    {missed.length > 0 && (
                        <div>
                            <strong>Keys You Missed:</strong>
                            {missed.map(([key, count]) => (
                                <div key={key}>{key === ' ' ? 'Space' : key}: {count}</div>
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
