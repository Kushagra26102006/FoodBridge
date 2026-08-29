import React from 'react';
import { motion } from 'framer-motion';
import CountUp from 'react-countup';
import { FiHeart, FiUsers, FiPackage, FiTrendingUp } from 'react-icons/fi';
import './ImpactStats.css';

const ImpactStats = ({ stats }) => {
  const impactData = [
    {
      icon: <FiPackage />,
      number: stats?.totalDonations || 580,
      label: 'Total Donations',
      gradient: 'var(--primary-gradient)',
      shadowColor: 'rgba(255, 107, 53, 0.3)'
    },
    {
      icon: <FiHeart />,
      number: stats?.totalMealsServed || 12500,
      label: 'Meals Served',
      gradient: 'var(--accent-green-gradient)',
      shadowColor: 'rgba(6, 214, 160, 0.3)'
    },
    {
      icon: <FiUsers />,
      number: stats?.totalUsers || 890,
      label: 'Active Users',
      gradient: 'var(--secondary-gradient)',
      shadowColor: 'rgba(0, 180, 216, 0.3)'
    },
    {
      icon: <FiTrendingUp />,
      number: stats?.foodWastePreventedKg || 6250,
      suffix: ' kg',
      label: 'Food Waste Prevented',
      gradient: 'var(--accent-purple-gradient)',
      shadowColor: 'rgba(123, 47, 247, 0.3)'
    }
  ];

  return (
    <section className="impact-section">
      <div className="container">
        <motion.div
          className="impact-header"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          viewport={{ once: true }}
        >
          <span className="section-tag">📊 Our Impact</span>
          <h2 className="section-title">
            Making a <span className="gradient-text">Real Difference</span>
          </h2>
          <p className="section-subtitle">
            Every number represents lives touched and food saved from going to waste
          </p>
        </motion.div>

        <div className="impact-grid">
          {impactData.map((item, index) => (
            <motion.div
              key={index}
              className="impact-card"
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              viewport={{ once: true }}
              whileHover={{ y: -8, scale: 1.02 }}
            >
              <div 
                className="impact-icon"
                style={{ 
                  background: item.gradient,
                  boxShadow: `0 8px 25px ${item.shadowColor}`
                }}
              >
                {item.icon}
              </div>
              <div className="impact-number">
                <CountUp 
                  end={item.number} 
                  duration={2.5} 
                  separator="," 
                  suffix={item.suffix || ''}
                  enableScrollSpy 
                  scrollSpyOnce 
                />
              </div>
              <p className="impact-label">{item.label}</p>
              <div className="impact-card-glow" style={{ background: item.gradient }}></div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default ImpactStats;