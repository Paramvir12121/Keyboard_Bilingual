// src/components/LandingPage.js
import { Link } from 'react-router-dom';
import Card from 'react-bootstrap/Card';
import Col from 'react-bootstrap/Col';
import Container from 'react-bootstrap/Container';
import Row from 'react-bootstrap/Row';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faBrain, faChartLine, faDumbbell, faKeyboard, faListCheck, faRightLeft } from '@fortawesome/free-solid-svg-icons';
import ROUTES from '../../Routes';

const LandingPage = () => (
  <div className="landing-container">
    {/* Hero Section */}
    <section className="hero-section">
      <Container className="hero-content">
        <h1 className="hero-heading">Master Any Keyboard Layout Without Losing Your Touch</h1>
        <p className="hero-subheading">
          Learn new keyboard layouts effortlessly while keeping your current typing skills intact.
        </p>
        <Link to={ROUTES.SIGNUP} className="btn btn-primary cta-button">
          Start Your Journey
        </Link>
      </Container>
    </section>

    {/* Features Section */}
    <section id="features" className="features-section">
      <Container>
        <h2 className="section-title">Why Choose Keyboard Bilingual?</h2>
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
        Try It Free
      </Link>
    </div>
  </div>
);

const features = [
  { icon: faBrain, title: 'Dual Proficiency', description: 'Master a new keyboard layout without forgetting the old one.' },
  { icon: faKeyboard, title: 'Flexible Learning', description: 'Practice any keyboard style on your existing hardware.' },
  { icon: faRightLeft, title: 'Seamless Transition', description: 'Switch between layouts effortlessly as you become more comfortable.' },
  { icon: faListCheck, title: 'Tailored Lessons', description: 'Learn each layout with lessons made for it, a few keys at a time.' },
  { icon: faDumbbell, title: 'Interactive Exercises', description: 'Engage with fun and challenging exercises to build muscle memory.' },
  { icon: faChartLine, title: 'Progress Tracking', description: 'Follow your speed and accuracy in graphs that grow with every lesson.' },
];

const testimonials = [
  { text: 'Simple and Amazing! It is a joy to work with and best thing, I can check my porgress on mobile too.', author: 'Anjali Anjali' },
];

export default LandingPage;
