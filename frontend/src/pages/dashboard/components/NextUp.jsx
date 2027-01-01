import Button from 'react-bootstrap/Button';
import ButtonGroup from 'react-bootstrap/ButtonGroup';
import Dropdown from 'react-bootstrap/Dropdown';
import { Link } from 'react-router-dom';
import { t } from '../../../i18n/language';

/**
 * The first thing on the dashboard: one button to go on with. `activities` come from nextUp: the first one is the
 * button, and the others are in its menu. `children` are further buttons.
 */
const NextUp = ({ activities: [first, ...others], children }) => {
  if (!first) return null;
  const button = <Button as={Link} to={first.path}>{first.action}</Button>;

  return (
    <section className="next-up" aria-labelledby="next-up-title">
      <div className="next-up-text">
        <p>{t('Next Up')}</p>
        <h2 id="next-up-title">{first.title}</h2>
        <p>{first.description}</p>
        {first.note && <p>{first.note}</p>}
      </div>
      <div className="next-up-buttons">
        {others.length ? (
          <Dropdown as={ButtonGroup} align="end">
            {button}
            <Dropdown.Toggle split aria-label={t('Practice something else')} />
            <Dropdown.Menu>
              {others.map(({ id, menu: [title, description], path }) => (
                <Dropdown.Item key={id} as={Link} to={path}>
                  <span>{title}<small>{description}</small></span>
                </Dropdown.Item>
              ))}
            </Dropdown.Menu>
          </Dropdown>
        ) : button}
        {children}
      </div>
    </section>
  );
};

export default NextUp;
