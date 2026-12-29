import { Link } from 'react-router-dom';
import Container from 'react-bootstrap/Container';
import HelloDemo from '../../components/keyboard/HelloDemo';
import LayoutDemo from '../../components/keyboard/LayoutDemo';
import { keyFor } from '../../components/keyboard/keyboardLayouts';
import { COMPACT } from '../../components/keyboard/keyboardShape';
import ROUTES from '../../Routes';

const LandingPage = () => (
  <div className="landing-container">
    <section className="hero-section">
      <Container className="hero-content">
        <div>
          <h1 className="hero-heading">Master Any Keyboard Layout Without Losing Your Touch</h1>
          <p className="hero-subheading">
            Learn Colemak, Dvorak, Workman and more in short lessons, on the keyboard you already have.
          </p>
          <Link to={ROUTES.SIGNUP} className="btn btn-primary cta-button">
            Create a Free Account
          </Link>
        </div>
        <HelloDemo />
      </Container>
    </section>

    <section className="layout-explained">
      <Container>
        <h2 className="section-title">What Is a Keyboard Layout?</h2>
        <p>
          It decides which letter each key types. Most keyboards use QWERTY. Layouts such as Colemak and Dvorak
          put the most common letters where your fingers already rest, so your fingers travel less.
        </p>
        <LayoutDemo />
      </Container>
    </section>

    <section id="features" className="features-section">
      <Container>
        <h2 className="section-title">How It Works</h2>
        <ul className="features">
          {features.map(({ title, description }) => (
            <li key={title}>
              <h3>{title}</h3>
              <p>{description}</p>
            </li>
          ))}
        </ul>
      </Container>
    </section>

    {/* Small pieces of the real pages. The words beside them say the same, so screen readers skip them. */}
    <section className="extras-section">
      <Container>
        <h2 className="section-title">More Than Lessons</h2>
        <div className="extras">
          <article className="extra-stories">
            <p className="extra-story" aria-hidden="true">
              <span className="typed">No one would have </span>
              <span className="current">b</span>
              elieved in the last years of the nineteenth century that this world was being watched
            </p>
            <h3>Stories</h3>
            <p>
              Type your way through Dracula, The War of the Worlds, Sherlock Holmes, Alice in Wonderland or The Time
              Machine. Stop whenever you like, and go on from the same place in any browser.
            </p>
          </article>
          <article>
            <div className="extra-switch" aria-hidden="true">
              <span className="current">Colemak</span><span>QWERTY</span>
            </div>
            <div>
              <h3>Switch Training</h3>
              <p>Lines take turns between your new layout and your old one, so that you keep both.</p>
            </div>
          </article>
          <article>
            <ol className="extra-code" aria-hidden="true">
              {[...'stone'].map((letter, i) => (
                <li key={letter} style={{ backgroundColor: fingerColor(letter) }}>{i < 2 ? letter.toUpperCase() : ''}</li>
              ))}
            </ol>
            <div>
              <h3>Word Puzzles</h3>
              <p>Find the word from the fingers that type it, or hunt for words in a handful of letters. No clock.</p>
            </div>
          </article>
          <article>
            <div className="extra-weak" aria-hidden="true"><kbd>R</kbd><kbd>S</kbd><kbd>P</kbd></div>
            <div>
              <h3>Weak Keys</h3>
              <p>Practice words with the keys you missed most.</p>
            </div>
          </article>
        </div>
      </Container>
    </section>

    {/* Only real quotes: see "Evidence on Hand" in PRODUCT.md. */}
    <section id="testimonials" className="testimonials-section">
      <Container>
        <h2 className="section-title">What Our Users Say</h2>
        {testimonials.map((testimonial) => (
          <figure className="testimonial" key={testimonial.author}>
            <blockquote>&ldquo;{testimonial.text}&rdquo;</blockquote>
            <figcaption>{testimonial.author}</figcaption>
          </figure>
        ))}
      </Container>
    </section>

    <section className="landing-cta">
      <h2 className="section-title">Learn a New Layout. Keep the Old One.</h2>
      <Link to={ROUTES.SIGNUP} className="btn btn-primary cta-button">
        Create a Free Account
      </Link>
    </section>
  </div>
);

const fingerColor = (letter) =>
  `var(--finger-${COMPACT.keys.find(({ id }) => id === keyFor(letter, 'colemak')).finger})`;

// Only what works today: see "Product Principles" in PRODUCT.md
const features = [
  { title: 'A Few Keys at a Time', description: 'Each layout has 47 lessons. Each one uses only the keys taught so far.' },
  { title: 'Your Own Keyboard', description: 'Keep your keyboard and computer as they are. The screen shows where each letter of the new layout is.' },
  { title: 'Keep Your Old Layout', description: 'QWERTY has lessons too. Practice both layouts and switch between them in Settings.' },
  { title: 'See What You Missed', description: 'Every lesson ends with your speed, your accuracy and the keys you got wrong.' },
  { title: 'Test Your Speed', description: 'Three speed tests with common English words, on the layout you are learning.' },
  { title: 'Watch Your Progress', description: 'Graphs compare your speed and accuracy with the goals you set.' },
];

const testimonials = [
  { text: 'Simple and Amazing! It is a joy to work with and best thing, I can check my porgress on mobile too.', author: 'Anjali Anjali' },
];

export default LandingPage;
