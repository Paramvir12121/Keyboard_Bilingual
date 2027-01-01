import React, { useEffect, useRef } from 'react';
import { Card } from 'react-bootstrap';
import { savedLater } from '../../../hooks/unsaved';
import useSave from '../../../hooks/useSave';
import GoalReached from '../../common/GoalReached';
import SaveError from '../../common/SaveError';
import StatList from '../../common/StatList';
import SingleKeyboard from '../../keyboard/SingleKeyboard';
import EarlierTries, { comparedWithLast } from './EarlierTries';
import { percent, t, wpm } from '../../../i18n/language';

/** 'E' for a key missed once, 'E (3 times)' for more. */
const nameAndCount = ([key, count]) => {
    const name = key === ' ' ? t('Space') : key.toUpperCase();
    return count > 1 ? t('{name} ({count} times)', { name, count }) : name;
};

const Results = ({ lessonId, stats, earlierSpeeds, speedGoal, accuracyGoal, showHeatmap, keyboardLayout, learningLayout, children }) => {
    const headingRef = useRef(null);

    const saver = useSave();

    useEffect(() => {
        saver.save(savedLater('post', `/lessons/user_lesson/${lessonId}`, {
            completed: true,
            score: Math.round(stats.wpm),
            completion_time: stats.seconds,
            accuracy: Math.round(stats.accuracy),
            attempts: 1,
            errors: stats.errors,
            error_keys: stats.errorKeys,
        }));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a result is saved once
    }, []);

    // The text field that had the focus is gone. Not on a button: the user may still be typing.
    useEffect(() => headingRef.current?.focus(), []);

    const speed = Math.round(stats.wpm);
    const accuracy = Math.round(stats.accuracy);
    const missed = Object.entries(stats.errorKeys).sort((a, b) => b[1] - a[1]);

    return (
        <>
            <SaveError saver={saver} what={t("Your result wasn't saved.")} />
            <Card className="appear">
                <Card.Body className='results-card'>
                    <h2 ref={headingRef} tabIndex={-1}>{t('Lesson Results')}</h2>
                    <StatList
                        className="main-results"
                        stats={[
                            [t('Speed'), wpm(speed), (
                                <React.Fragment key="speed">
                                    <GoalReached value={speed} goal={speedGoal} format={wpm} />
                                    {earlierSpeeds.length > 0 && <span className="goal compared">{comparedWithLast(speed, earlierSpeeds)}</span>}
                                </React.Fragment>
                            )],
                            [t('Accuracy'), percent(accuracy), <GoalReached key="accuracy" value={accuracy} goal={accuracyGoal} format={percent} />],
                        ]}
                    />
                    {earlierSpeeds.length > 0 && <EarlierTries speed={speed} earlier={earlierSpeeds} />}
                    <StatList
                        stats={[
                            [t('Time'), t('{seconds} sec', { seconds: Math.round(stats.seconds) })],
                            [t('Letters and Spaces Typed'), stats.typed],
                            [t('Mistakes'), stats.errors],
                            missed.length > 0 && [t('Keys You Missed'), missed.map(nameAndCount).join(', ')],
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
