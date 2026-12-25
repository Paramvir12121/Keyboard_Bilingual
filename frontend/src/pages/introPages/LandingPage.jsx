// src/components/LandingPage.js
import { Link } from 'react-router-dom';
import Card from 'react-bootstrap/Card';
import Col from 'react-bootstrap/Col';
import Container from 'react-bootstrap/Container';
import Row from 'react-bootstrap/Row';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faBullseye, faChartLine, faGaugeHigh, faKeyboard, faListCheck, faRightLeft } from '@fortawesome/free-solid-svg-icons';
import LayoutDemo from '../../components/keyboard/LayoutDemo';
import ROUTES from '../../Routes';

const LandingPage = () => (
  <div className="landing-container">
    {/* Hero Section */}
    <section className="hero-section">
      <Container className="hero-content">
        <h1 className="hero-heading">Master Any Keyboard Layout Without Losing Your Touch</h1>
        <p className="hero-subheading">
          Learn Colemak, Dvorak, Workman and more in short lessons, on the keyboard you already have.
        </p>
        <Link to={ROUTES.SIGNUP} className="btn btn-primary cta-button">
          Create a Free Account
        </Link>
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

    {/* Features Section */}
    <section id="features" className="features-section">
      <Container>
        <h2 className="section-title">How It Works</h2>
        <Row className="features-grid">
          {features.map((feature) => (
            <Col key={feature.title} md={4} className="mb-4">
              <Card className="feature-card">
                <div className="feature-icon"><FontAwesomeIcon icon={feature.icon} /></div>
                <Card.Body>
                  <Card.Title as="h3" className="feature-title">{feature.title}</Card.Title>
                  <Card.Text className="feature-description">{feature.description}</Card.Text>
                </Card.Body>
              </Card>
            </Col>
          ))}
        </Row>
      </Container>
    </section>

    {/* Testimonials Section. Only real quotes: see "Evidence on Hand" in PRODUCT.md. */}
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

    <div className="landing-cta">
      <Link to={ROUTES.SIGNUP} className="btn btn-primary cta-button">
        Create a Free Account
      </Link>
    </div>
  </div>
);

// Only what works today: see "Product Principles" in PRODUCT.md
const features = [
  { icon: faListCheck, title: 'A Few Keys at a Time', description: 'Each layout has 33 lessons. Each one uses only the keys taught so far.' },
  { icon: faKeyboard, title: 'Your Own Keyboard', description: 'Keep your keyboard and computer as they are. The screen shows where each letter of the new layout is.' },
  { icon: faRightLeft, title: 'Keep Your Old Layout', description: 'QWERTY has lessons too. Practice both layouts and switch between them in Settings.' },
  { icon: faBullseye, title: 'See What You Missed', description: 'Every lesson ends with your speed, your accuracy and the keys you got wrong.' },
  { icon: faGaugeHigh, title: 'Test Your Speed', description: 'Three speed tests with common English words, on the layout you are learning.' },
  { icon: faChartLine, title: 'Watch Your Progress', description: 'Graphs compare your speed and accuracy with the goals you set.' },
];

const testimonials = [
  { text: 'Simple and Amazing! It is a joy to work with and best thing, I can check my porgress on mobile too.', author: 'Anjali Anjali' },
];

export default LandingPage;
