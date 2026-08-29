import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import AIAssistant from '../../components/AIAssistant/AIAssistant';
import { 
  FiChevronDown, 
  FiChevronUp, 
  FiShield, 
  FiCpu, 
  FiLayers, 
  FiRadio, 
  FiHeart, 
  FiCheckCircle, 
  FiArrowRight 
} from 'react-icons/fi';
import './About.css';

const FAQS = [
  {
    q: "Who can donate food on FoodBridge?",
    a: "Anyone! Whether you are a household donor with surplus home-cooked meals, a restaurant with end-of-day kitchen surplus, a bakery, event caterer, or supermarket, you can list food for free in under two minutes."
  },
  {
    q: "How does FoodBridge verify food safety and hygiene?",
    a: "We require all donors to follow strict food hygiene protocols: meals must be packed in clean, sealed containers, clearly labeled with preparation time, and distributed within safe temperature windows. Critical urgency alerts prioritize items requiring immediate distribution."
  },
  {
    q: "How does the AI matching & routing algorithm work?",
    a: "Our backend utilizes 2D spatial KD-Trees to locate the nearest active volunteers within sub-millisecond query time. A Priority Queue continuously ranks donations based on time-to-expiry and quantity to dispatch alerts before meals spoil."
  },
  {
    q: "Is FoodBridge completely free to use?",
    a: "Yes! FoodBridge is a community-driven initiative with zero platform fees. Our goal is 100% focused on eliminating food waste and feeding hungry families."
  },
  {
    q: "How do I become a verified volunteer or NGO partner?",
    a: "Simply sign up, select the 'Volunteer' or 'NGO' role, and turn on notifications. Whenever surplus food is listed in your local radius, you'll receive immediate push notifications with pickup instructions."
  }
];

const About = () => {
  const [openFaq, setOpenFaq] = useState(0);

  const toggleFaq = (idx) => {
    setOpenFaq(prev => (prev === idx ? null : idx));
  };

  return (
    <div className="about-page">
      {/* 1. Hero */}
      <section className="about-hero">
        <div className="container about-hero-content">
          <span className="section-tag">🌉 Our Mission & Vision</span>
          <h1>Bridging the Gap Between Abundance and Hunger</h1>
          <p>
            Every day, millions of kilograms of nutritious food go to waste while families in our own 
            neighborhoods go to sleep hungry. FoodBridge leverages real-time algorithms, AI dispatch, 
            and passionate volunteers to eliminate food waste in our cities.
          </p>
        </div>
      </section>

      {/* 2. Story Section */}
      <section className="container">
        <div className="story-grid">
          <div className="story-image-wrap">
            <img src="/images/about-mission.jpg" alt="Our Community Volunteers" />
          </div>
          <div className="story-text-content">
            <span className="section-tag">💡 The Challenge We Tackle</span>
            <h2>A Paradox of Scarcity Amidst Surplus</h2>
            <p>
              Food wastage isn't just a humanitarian issue—it's a critical environmental crisis. 
              Decomposing food in landfills generates over 8% of all global greenhouse gases.
            </p>
            <p>
              Traditional donation models suffer from slow coordination: by the time an organization 
              learns of surplus catering or restaurant food, the food has often spoiled. FoodBridge 
              solves this bottleneck with hyper-local dispatch and real-time WebSocket connectivity.
            </p>
            <div style={{ marginTop: '8px' }}>
              <Link to="/donations" className="btn-primary">
                Explore Live Rescues <FiArrowRight />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 3. The Problem Numbers */}
      <section className="container">
        <div className="section-header-centered">
          <span className="section-tag">📊 The Global Reality</span>
          <h2 className="section-title">
            Why Every <span className="gradient-text">Meal Counts</span>
          </h2>
          <p className="section-subtitle">The statistics driving our zero-waste mission</p>
        </div>

        <div className="problem-stats-grid">
          <div className="problem-stat-card">
            <span className="problem-stat-number gradient-text">1.3B</span>
            <span className="problem-stat-label">Tons of Food Wasted Annually</span>
            <p className="problem-stat-desc">Nearly one-third of all food produced for human consumption is lost or wasted worldwide.</p>
          </div>

          <div className="problem-stat-card">
            <span className="problem-stat-number gradient-text-blue">828M</span>
            <span className="problem-stat-label">People Facing Food Insecurity</span>
            <p className="problem-stat-desc">More than enough food is produced globally to feed every person on the planet twice over.</p>
          </div>

          <div className="problem-stat-card">
            <span className="problem-stat-number gradient-text-green">2.5 kg</span>
            <span className="problem-stat-label">CO₂ Saved Per Meal Rescued</span>
            <p className="problem-stat-desc">Rescuing meals directly prevents methane and carbon emissions from organic waste decay.</p>
          </div>
        </div>
      </section>

      {/* 4. Technical Architecture */}
      <section className="container">
        <div className="section-header-centered">
          <span className="section-tag">⚡ Under the Hood</span>
          <h2 className="section-title">
            Algorithmic <span className="gradient-text-blue">Rescue Engine</span>
          </h2>
          <p className="section-subtitle">Built with high-performance computer science data structures</p>
        </div>

        <div className="tech-grid">
          <div className="tech-card">
            <div className="tech-icon-box"><FiLayers /></div>
            <h3>2D KD-Tree Indexing</h3>
            <p>Performs spatial nearest-neighbor searches in logarithmic time <code>O(log n)</code> across thousands of local donors and rescuers.</p>
          </div>

          <div className="tech-card">
            <div className="tech-icon-box"><FiCpu /></div>
            <h3>Dynamic Priority Queues</h3>
            <p>Calculates urgency scores combining time-to-expiry and batch size to ensure critical meals are prioritized first.</p>
          </div>

          <div className="tech-card">
            <div className="tech-icon-box"><FiRadio /></div>
            <h3>WebSocket Dispatch</h3>
            <p>Real-time bidirectional event bus alerts nearby volunteers within 200ms of a new meal being posted.</p>
          </div>

          <div className="tech-card">
            <div className="tech-icon-box"><FiShield /></div>
            <h3>Graph Route Optimization</h3>
            <p>Dijkstra-based multi-point routing empowers volunteers to combine multiple pickups into a single efficient trip.</p>
          </div>
        </div>
      </section>

      {/* 5. Food Safety Guidelines */}
      <section className="container">
        <div className="safety-box-card">
          <div className="section-header-centered" style={{ marginBottom: '24px' }}>
            <span className="section-tag" style={{ background: 'white' }}>🛡️ Safety First</span>
            <h2 className="section-title">Food Safety & Quality Protocols</h2>
            <p className="section-subtitle">Ensuring every distributed meal is safe, clean, and nutritious</p>
          </div>

          <div className="safety-grid">
            <div className="safety-item">
              <span className="safety-item-icon">🧼</span>
              <div>
                <h4>Hygiene & Clean Containers</h4>
                <p>All items must be packaged in food-grade, leak-proof, and sealed containers.</p>
              </div>
            </div>

            <div className="safety-item">
              <span className="safety-item-icon">🌡️</span>
              <div>
                <h4>Temperature Control</h4>
                <p>Hot foods kept above 60°C and cold foods kept below 4°C during transfer.</p>
              </div>
            </div>

            <div className="safety-item">
              <span className="safety-item-icon">🏷️</span>
              <div>
                <h4>Allergen Transparency</h4>
                <p>Donations clearly specify dietary flags: Vegetarian, Vegan, Halal, and Gluten-Free.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. FAQ Accordion */}
      <section className="container">
        <div className="section-header-centered">
          <span className="section-tag">❓ Have Questions?</span>
          <h2 className="section-title">Frequently Asked Questions</h2>
          <p className="section-subtitle">Everything you need to know about participating in FoodBridge</p>
        </div>

        <div className="faq-list">
          {FAQS.map((faq, idx) => (
            <div key={idx} className="faq-item">
              <button className="faq-question" onClick={() => toggleFaq(idx)}>
                <span>{faq.q}</span>
                {openFaq === idx ? <FiChevronUp /> : <FiChevronDown />}
              </button>
              {openFaq === idx && (
                <div className="faq-answer">
                  <p>{faq.a}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Floating AI Assistant */}
      <AIAssistant />
    </div>
  );
};

export default About;
