import React, { useEffect, useRef, useState } from 'react';
import { Alert, Button, Card } from 'react-bootstrap';
import baseApi from '../../../hooks/baseApi';
import { errorText } from '../../../hooks/errorText';
import GoalReached from '../../common/GoalReached';
import StatList from '../../common/StatList';
import SingleKeyboard from '../../keyboard/SingleKeyboard';

/** 'E' for a key missed once, 'E (3 times)' for more. */
const nameAndCount = ([key, count]) => {
    const name = key === ' ' ? 'Space' : key.toUpperCase();
    return count > 1 ? `${name} (${count} times)` : name;
};

const Results = ({ lessonId, stats, speedGoal, accuracyGoal, showHeatmap, keyboardLayout, learningLayout, children }) => {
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

    const speed = Math.round(stats.wpm);
    const accuracy = Math.round(stats.accuracy);
    const missed = Object.entries(stats.errorKeys).sort((a, b) => b[1] - a[1]);

    return (
        <>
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
            <Card className="appear">
                <Card.Body className='results-card'>
                    <h2 ref={headingRef} tabIndex={-1}>Lesson Results</h2>
                    <StatList
                        className="main-results"
                        stats={[
                            ['Speed', `${speed} WPM`, <GoalReached key="speed" value={speed} goal={speedGoal} unit=" WPM" />],
                            ['Accuracy', `${accuracy}%`, <GoalReached key="accuracy" value={accuracy} goal={accuracyGoal} unit="%" />],
                        ]}
                    />
                    <StatList
                        stats={[
                            ['Time', `${Math.round(stats.seconds)} sec`],
                            ['Letters and Spaces Typed', stats.typed],
                            ['Mistakes', stats.errors],
                            missed.length > 0 && ['Keys You Missed', missed.map(nameAndCount).join(', ')],
                        ]}
                    />
                </Card.Body>
            </Card>
            {children}
            {showHeatmap && missed.length > 0 && (
                <div className="keyboard-container">
                    <SingleKeyboard
                        userKeyboardLayout={keyboardLayout}
                        userLearningLayout={learningLayout}
                        text={missed.map(([key]) => key).join('')}
                        missedKeys={stats.errorKeys}
                    />
                </div>
            )}
        </>
    );
};

export default Results;
