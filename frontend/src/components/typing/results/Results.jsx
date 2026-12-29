import React, { useEffect, useRef } from 'react';
import { Card } from 'react-bootstrap';
import baseApi from '../../../hooks/baseApi';
import useSave from '../../../hooks/useSave';
import GoalReached from '../../common/GoalReached';
import SaveError from '../../common/SaveError';
import StatList from '../../common/StatList';
import SingleKeyboard from '../../keyboard/SingleKeyboard';
import EarlierTries, { comparedWithLast } from './EarlierTries';

/** 'E' for a key missed once, 'E (3 times)' for more. */
const nameAndCount = ([key, count]) => {
    const name = key === ' ' ? 'Space' : key.toUpperCase();
    return count > 1 ? `${name} (${count} times)` : name;
};

const Results = ({ lessonId, stats, earlierSpeeds, speedGoal, accuracyGoal, showHeatmap, keyboardLayout, learningLayout, children }) => {
    const headingRef = useRef(null);

    const saver = useSave();

    useEffect(() => {
        saver.save(() => baseApi().post(`/lessons/user_lesson/${lessonId}`, {
            completed: true,
            score: Math.round(stats.wpm),
            completion_time: stats.seconds,
            accuracy: Math.round(stats.accuracy),
            attempts: 1,
            errors: stats.errors,
            error_keys: stats.errorKeys,
        }));
    }, []);

    // The text field that had the focus is gone. Not on a button: the user may still be typing.
    useEffect(() => headingRef.current?.focus(), []);

    const speed = Math.round(stats.wpm);
    const accuracy = Math.round(stats.accuracy);
    const missed = Object.entries(stats.errorKeys).sort((a, b) => b[1] - a[1]);

    return (
        <>
            <SaveError saver={saver} what="Your result wasn't saved." />
            <Card className="appear">
                <Card.Body className='results-card'>
                    <h2 ref={headingRef} tabIndex={-1}>Lesson Results</h2>
                    <StatList
                        className="main-results"
                        stats={[
                            ['Speed', `${speed} WPM`, (
                                <React.Fragment key="speed">
                                    <GoalReached value={speed} goal={speedGoal} unit=" WPM" />
                                    {earlierSpeeds.length > 0 && <span className="goal compared">{comparedWithLast(speed, earlierSpeeds)}</span>}
                                </React.Fragment>
                            )],
                            ['Accuracy', `${accuracy}%`, <GoalReached key="accuracy" value={accuracy} goal={accuracyGoal} unit="%" />],
                        ]}
                    />
                    {earlierSpeeds.length > 0 && <EarlierTries speed={speed} earlier={earlierSpeeds} />}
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
