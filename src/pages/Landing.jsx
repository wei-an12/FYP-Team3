import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import clinicLogo from '../assets/logo-horizontal.svg';
import heroImg1 from '../assets/hero-1.png';
import heroImg2 from '../assets/hero-2.png';
import heroImg3 from '../assets/hero-3.png';
import Button from '../components/ui/Button';
import Tag from '../components/ui/Tag';
import { fetchActiveServices } from '../api/services';
import './Landing.css';

const NAV_ITEMS = [
  { id: 'home', label: 'Home' },
  { id: 'services', label: 'Services' },
  { id: 'reviews', label: 'Reviews' },
  { id: 'contact', label: 'Contact Us' },
];

const HERO_SLIDES = [
  {
    src: heroImg1,
    alt: 'TCM Clinic Introductory Image',
  },
  {
    src: heroImg2,
    alt: 'TCM physicians Image',
  },
  {
    src: heroImg3,
    alt: 'First Trail Image',
  },
];

const REVIEWS = [
  {
    name: 'Rachel Tan',
    treatment: 'Acupuncture Therapy',
    quote:
      'The clinic feels so calm the moment you walk in. After three acupuncture sessions for neck tension and poor sleep, I feel noticeably lighter and rested.',
  },
  {
    name: 'Marcus Lim',
    treatment: 'Cupping & Gua Sha Therapy',
    quote:
      'After weeks of stiff shoulders and fatigue, the combination of vacuum cupping and Gua Sha really loosened up the tight knots. My back felt warm, relaxed, and much lighter right after.',
  },
  {
    name: 'Priya Nair',
    treatment: 'TCM Pulse & Body Consultation',
    quote:
      'Booking online was effortless and the physician took time to explain my tongue and pulse assessment clearly. A wonderful blend of traditional care and a clean, modern clinic.',
  },
];

export default function Landing() {
  const [activeSection, setActiveSection] = useState('home');
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // Auto-advance every 5 seconds (resets timer when user clicks a dot)
  useEffect(() => {
    if (isPaused) return;

    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 5000);

    return () => clearInterval(interval);
  }, [isPaused, currentSlide]);

  const scrollToSection = (sectionId) => {
    setActiveSection(sectionId);
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Update active nav underline automatically as the user scrolls
  useEffect(() => {
    const sections = NAV_ITEMS.map((item) => document.getElementById(item.id)).filter(Boolean);

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        });
      },
      { rootMargin: '-35% 0px -50% 0px' }
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  const [services, setServices] = useState([]);
  const [servicesLoading, setServicesLoading] = useState(true);
  const [servicesError, setServicesError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let isMounted = true;

    async function loadServices() {
      setServicesLoading(true);
      setServicesError('');

      try {
        const data = await fetchActiveServices();
        if (isMounted) setServices(data);
      } catch (err) {
        if (isMounted) {
          setServicesError(err.message || 'Could not load clinic services.');
        }
      } finally {
        if (isMounted) setServicesLoading(false);
      }
    }

    loadServices();
    return () => {
      isMounted = false;
    };
  }, [retryCount]);

  return (
    <div className="landing-page">
      {/* Sticky Top Navigation */}
      <header className="landing-nav">
        <div className="landing-nav__inner">
          <button
            type="button"
            className="landing-nav__brand"
            onClick={() => scrollToSection('home')}
            aria-label="Scroll to top"
          >
            <img
              src={clinicLogo}
              alt="TCM Clinic - Online Booking & Care"
              className="clinic-logo-img clinic-logo-img--sm"
            />
          </button>

          <nav className="landing-nav__links" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollToSection(item.id)}
                className={`landing-nav__link body-lg ${
                  activeSection === item.id ? 'is-active' : ''
                }`}
              >
                {item.label}
              </button>
            ))}

            <Button
              to="/login" 
              variant="primary" 
              size="sm" 
              icon={<i className="fa-solid fa-user" aria-hidden="true" />}
            >
              Login/Signup
            </Button>
          </nav>
        </div>
      </header>

      <main>
        {/* Hero Section */}
        <section id="home" className="hero-section">
          <div
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
          >
            <div className="hero-slider">
              <div
                className="hero-slider__track"
                style={{ transform: `translateX(-${currentSlide * 100}%)` }}
              >
                {HERO_SLIDES.map((slide, index) => (
                  <div key={index} className="hero-slide">
                    <img src={slide.src} alt={slide.alt} className="hero-slide__img" />
                  </div>
                ))}
              </div>
            </div>

            {/* 3 Green Pagination Dots */}
            <div className="hero-dots" role="tablist" aria-label="Hero slides">
              {HERO_SLIDES.map((slide, index) => (
                <button
                  key={index}
                  type="button"
                  role="tab"
                  aria-selected={currentSlide === index}
                  aria-label={`Slide ${index + 1}: ${slide.alt}`}
                  className={`hero-dot ${currentSlide === index ? 'is-active' : ''}`}
                  onClick={() => setCurrentSlide(index)}
                />
              ))}
            </div>
          </div>
        </section>

        {/* Services Section */}
        <section id="services" className="page-section">
          <div className="section-container">
            <div className="section-header">
              <Tag color="secondary" size="lg" shape="pill" className="section-eyebrow">
                Holistic Care
              </Tag>
              <h2 className="headline-lg section-title">Our TCM Services</h2>
              <p className="body-lg section-subtitle">
                Time-tested Traditional Chinese Medicine treatments tailored to restore balance,
                relieve pain, and strengthen overall vitality.
              </p>
            </div>

            {servicesLoading ? (
              <p className="body-md services-status">Loading services...</p>
            ) : servicesError ? (
              <div className="services-status">
                <p className="body-md">{servicesError}</p>
                <Button
                  variant="outlined"
                  size="sm"
                  onClick={() => setRetryCount((prev) => prev + 1)}
                >
                  Try Again
                </Button>
              </div>
            ) : services.length === 0 ? (
              <p className="body-md services-status">
                No services are currently available.
              </p>
            ) : (
              <div className="services-grid">
                {services.map((service) => (
                  <article key={service.id} className="service-card">
                    <div className="service-card__top">
                      <Tag>{service.tag}</Tag>
                      <span className="service-card__duration label-sm">
                        {service.duration}
                      </span>
                    </div>
                    <h3 className="title-lg service-card__title">{service.name}</h3>
                    <p className="body-md service-card__desc">{service.description}</p>
                    <Link to="/login" className="service-card__link label-lg">
                      Book Session →
                    </Link>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Reviews Section */}
        <section id="reviews" className="page-section page-section--tinted">
          <div className="section-container">
            <div className="section-header">
              <Tag color="secondary" size="lg" shape="pill" className="section-eyebrow">
                Patient Stories
              </Tag>
              <h2 className="headline-lg section-title">What Our Patients Say</h2>
              <p className="body-lg section-subtitle">
                Real recovery journeys from patients experiencing personalized, attentive TCM care.
              </p>
            </div>

            <div className="reviews-grid">
              {REVIEWS.map((review) => (
                <article key={review.name} className="review-card">
                  <div className="review-card__stars" aria-label="5 out of 5 stars">
                    ★★★★★
                  </div>
                  <p className="body-md review-card__quote">“{review.quote}”</p>
                  <div className="review-card__author">
                    <div className="review-card__avatar title-sm">
                      {review.name.charAt(0)}
                    </div>
                    <div>
                      <p className="title-sm review-card__name">{review.name}</p>
                      <p className="body-sm review-card__treatment">{review.treatment}</p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Contact Us Section */}
        <section id="contact" className="page-section">
          <div className="section-container">
            <div className="contact-banner">
              <div className="contact-banner__info">
                <Tag color="secondary" size="lg" shape="pill" className="section-eyebrow">
                  Visit or Reach Out
                </Tag>
                <h2 className="headline-lg section-title">Begin Your Healing Journey</h2>
                <p className="body-lg section-subtitle">
                  Schedule an appointment online in minutes or get in touch with our clinic team
                  for consultation inquiries.
                </p>

                <div className="contact-details">
                  <div className="contact-detail">
                    <span className="title-sm contact-detail__label">Clinic Hours</span>
                    <span className="body-md contact-detail__value">
                      Mon – Sun: 10:00 AM – 8:00 PM
                    </span>
                  </div>
                  <div className="contact-detail">
                    <span className="title-sm contact-detail__label">Location</span>
                    <span className="body-md contact-detail__value">
                      123 Wellness Way, #02-14 Harmony Medical Hub
                    </span>
                  </div>
                  <div className="contact-detail">
                    <span className="title-sm contact-detail__label">Phone &amp; Email</span>
                    <span className="body-md contact-detail__value">
                      +65 6123 4567 · care@tcmclinic.example.com
                    </span>
                  </div>
                </div>
              </div>

              <div className="contact-banner__card">
                <h3 className="headline-sm">Ready to Book?</h3>
                <p className="body-md">
                  Create an account or sign in to start booking.
                </p>
                <Button to="/login" variant="filled" color="white" onColor="var(--color-primary)" size="sm">
                  Book Appointment
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="section-container landing-footer__inner">
          <p className="body-sm">
            © {new Date().getFullYear()} TCM Clinic · Online Booking &amp; Care. All rights reserved.
          </p>
          <div className="landing-footer__links">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollToSection(item.id)}
                className="body-sm landing-footer__link"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}