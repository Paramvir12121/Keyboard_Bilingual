import { useEffect, useState } from 'react';
import { Card } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import Icon from '../../components/common/Icon';
import Loading from '../../components/common/Loading';
import LoadError from '../../components/common/LoadError';
import SaveError from '../../components/common/SaveError';
import DetectLayout from '../../components/keyboard/DetectLayout';
import { LAYOUTS, layoutName } from '../../components/keyboard/keyboardLayouts';
import { playSound } from '../../components/typing/sounds';
import useFetchSettings from '../../hooks/useFetchSettings';
import useLoad from '../../hooks/useLoad';
import useSave from '../../hooks/useSave';
import ROUTES from '../../Routes';
import { NumberRow, SelectRow, SwitchRow } from './SettingRow';
import TryIt from './TryIt';
import { LANGUAGES, getLanguage, rich, t } from '../../i18n/language';

const TEXT_SIZES = [['small', 'Small'], ['medium', 'Medium'], ['large', 'Large']];
const KEY_HINTS = [['off', 'Never'], ['mistake', 'After a mistake'], ['always', 'Always']];

// The server has the same limits
const GOALS = [
    { name: 'typing_speed_goal', id: 'speed-goal', label: 'Typing Speed Goal (WPM)', min: 1, max: 400 },
    { name: 'accuracy_goal', id: 'accuracy-goal', label: 'Accuracy Goal (%)', min: 0, max: 100 },
];

const SOUNDS = [
    { name: 'key_press_sound', sound: 'key', id: 'key-sound', label: 'Each Key' },
    { name: 'error_sound', sound: 'wrong', id: 'wrong-sound', label: 'Wrong Key' },
    { name: 'completion_sound', sound: 'finished', id: 'finished-sound', label: 'End of a Text' },
];

const translated = (options) => options.map(([code, name]) => [code, t(name)]);

const Group = ({ title, children }) => (
    <Card className="mb-4">
        <Card.Header as="h2" className="h6">{title}</Card.Header>
        <Card.Body>{children}</Card.Body>
    </Card>
);

// Another language builds the page anew: this keeps the message that it was saved
let savedBefore = '';

const Settings = () => {
    const layoutOptions = LAYOUTS.map(({ code }) => [code, layoutName(code)]);
    const { fetchSettings, updateSettings } = useFetchSettings(false);
    const { data: loaded, error, reload } = useLoad(fetchSettings);
    const [changes, setChanges] = useState({});
    const [goalErrors, setGoalErrors] = useState({});
    const [hasNewLanguage] = useState(Boolean(savedBefore));
    const [saved, setSaved] = useState(savedBefore); // the label of the last setting that was saved
    const saver = useSave();
    useEffect(() => { savedBefore = ''; }, []);

    if (error) return <LoadError title={t("We couldn't load your settings")} error={error} onRetry={reload} />;
    if (!loaded) return <Loading />;

    // An older version of the backend doesn't have these yet
    const settings = {
        show_own_letters: true, key_hint: 'off', sounds_enabled: false, accents_required: true, show_advice: true, language: getLanguage(), ...loaded, ...changes,
    };
    const show = (name, value) => setChanges((previous) => ({ ...previous, [name]: value }));

    // Only what was changed, so that another open tab doesn't put back old values
    const save = (label, name, value) => {
        setSaved('');
        saver.save(async () => {
            if (name === 'language') savedBefore = label;
            await updateSettings({ [name]: value });
            setSaved(label);
        });
    };

    /** What the rows need for one setting. */
    const bind = (name, id, label) => ({
        id,
        label: t(label),
        value: settings[name],
        checked: settings[name],
        onChange: (value) => {
            show(name, value);
            save(label, name, value);
        },
    });

    const saveGoal = ({ name, label, min, max }) => {
        const goal = Number(settings[name]);
        const isValid = settings[name] !== '' && Number.isInteger(goal) && goal >= min && goal <= max;
        setGoalErrors((previous) => ({ ...previous, [name]: isValid ? '' : t('Not saved. Enter a whole number from {min} to {max}.', { min, max }) }));
        // What was typed is text. A number is what is already saved.
        if (!isValid || typeof settings[name] === 'number') return;
        show(name, goal);
        save(label, name, goal);
    };

    const switchSound = ({ name, sound, id, label }) => {
        const row = bind(name, id, label);
        return {
            ...row,
            onChange: (value) => {
                row.onChange(value);
                playSound(sound, { ...settings, [name]: value });
            },
        };
    };
    const allSounds = bind('sounds_enabled', 'sounds', 'Play Sounds');
    const { user_learning_layout: learning, keyboard_layout: own } = settings;

    return (
        <div className="settings-page">
            <header className="settings-title">
                <h1>{t('Settings')}</h1>
                <p>{t('Changes are saved right away.')}</p>
            </header>

            <div className="settings-typing">
                <Group title={t('Language')}>
                    <SelectRow
                        {...bind('language', 'language', 'App Language')}
                        options={LANGUAGES}
                        autoFocus={hasNewLanguage}
                        help={t('Also changes the language of the lessons, tests and puzzles.')}
                    />
                </Group>

                <Group title={t('Layouts')}>
                    <SelectRow
                        {...bind('user_learning_layout', 'learning-layout', 'Learning Layout')}
                        options={layoutOptions}
                        help={learning === own
                            ? t('Your keyboard types {layout} too. Pick another layout to learn a new one.', { layout: layoutName(own) })
                            : t(LAYOUTS.find(({ code }) => code === learning)?.description || '')}
                    />
                    <SelectRow
                        {...bind('keyboard_layout', 'keyboard-layout', 'Keyboard Layout')}
                        options={layoutOptions}
                        help={t('What your keyboard types now. Choose QWERTY for UK and international keyboards too.')}
                    >
                        <DetectLayout current={own} onDetect={bind('keyboard_layout', 'keyboard-layout', 'Keyboard Layout').onChange} />
                    </SelectRow>
                </Group>

                <Group title={t('While You Type')}>
                    <SelectRow {...bind('font_size', 'text-size', 'Text Size')} options={translated(TEXT_SIZES)} />
                    <SwitchRow {...bind('show_keyboard', 'show-keyboard', 'Show Keyboard')} help={t('Turn it off to type from memory. Word Puzzles always show it.')} />
                    <SwitchRow {...bind('show_advice', 'show-advice', 'Show Advice Before Lessons')} help={t('Which fingers to use, with a picture of your hands.')} />
                    {settings.language === 'fr' && (
                        <SwitchRow {...bind('accents_required', 'accents', 'Accents Required')} help={t('When off, e also counts for é, è and ê.')} />
                    )}
                    {settings.show_keyboard && (
                        <>
                            <SelectRow {...bind('key_hint', 'key-hint', 'Show Next Key')} options={translated(KEY_HINTS)} help={t('Outlines the key to press on the keyboard.')} />
                            {learning !== own && (
                                <SwitchRow {...bind('show_own_letters', 'own-letters', 'Show Letters of Your Keyboard')} help={t('The small {layout} letters on each key.', { layout: layoutName(own) })} />
                            )}
                        </>
                    )}
                </Group>

                <Group title={t('Sounds')}>
                    <SwitchRow
                        {...allSounds}
                        onChange={(value) => {
                            allSounds.onChange(value);
                            playSound('finished', { ...settings, sounds_enabled: value });
                        }}
                    />
                    {settings.sounds_enabled && SOUNDS.map((sound) => <SwitchRow key={sound.name} {...switchSound(sound)} />)}
                </Group>
            </div>

            <TryIt settings={settings} />

            <div className="settings-rest">
                <Group title={t('Goals')}>
                    {GOALS.map((goal) => (
                        <NumberRow
                            key={goal.name}
                            {...goal}
                            label={t(goal.label)}
                            value={settings[goal.name]}
                            error={goalErrors[goal.name]}
                            onChange={(value) => show(goal.name, value)}
                            onDone={() => saveGoal(goal)}
                        />
                    ))}
                </Group>

                <Group title={t('Results')}>
                    <SwitchRow {...bind('enable_error_heatmap', 'error-heatmap', 'Mark Missed Keys on a Keyboard')} />
                </Group>

                <p>{rich('Your account is in your {link}.', { link: <Link to={ROUTES.USER_PROFILE}>{t('Profile')}</Link> })}</p>
            </div>

            <div className="save-status">
                <p role="status">{saved && !saver.error && <span><Icon name="check" className="me-2" />{t('Saved: {setting}', { setting: t(saved) })}</span>}</p>
                <SaveError saver={saver} what={t("Your last change wasn't saved.")} action={t('Save Change')} />
            </div>
        </div>
    );
};

export default Settings;
