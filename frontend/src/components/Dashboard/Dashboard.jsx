import React from 'react';
import FineAlert from '../Fines/FineAlert';
import FrequentNGOList from '../NGOs/FrequentNGOList';
import { useAuth } from '../../context/AuthContext';
import { getRoleIcon, getRoleLabel } from '../../utils/helpers';
import CountUp from 'react-countup';
import { 
  FiHeart, 
  FiPackage, 
  FiCheckCircle, 
  FiStar, 
  FiTrendingUp, 
  FiPlus, 
  FiMap,
  FiAward
} from 'react-icons/fi';
import './Dashboard.css';

const Dashboard = ({ stats, onOpenDonationModal, onNavigateDonations }) => {
  const { user } = useAuth();

  const mealsServed = user?.totalMealsServed || stats?.totalMealsServed || 0;
  const totalDonations = user?.totalDonations || stats?.totalDonations || 0;
  const totalClaims = user?.totalClaims || stats?.totalClaims || 0;
  const co2Saved = Math.round(mealsServed * 1.25);

  const nextMilestone = mealsServed < 50 ? 50 : mealsServed < 150 ? 150 : mealsServed < 500 ? 500 : 1000;
  const milestoneProgress = Math.min(100, Math.round((mealsServed / nextMilestone) * 100));

  return (
    <div className="user-dashboard">
      <FineAlert />
      {/* User Overview Card */}
      <div className="dashboard-user-card">
        <div className="dashboard-user-info">
          <div className="dashboard-avatar">
            {user?.name?.charAt(0).toUpperCase() || 'U'}
          </div>
          <div className="dashboard-user-details">
            <h2>
              {user?.name || 'Food Hero'} 
              <span className="user-role-badge">
                {getRoleIcon(user?.role)} {getRoleLabel(user?.role)}
              </span>
            </h2>
            <p>
              {user?.organization ? `🏛️ ${user.organization} • ` : ''}
              📍 {user?.address?.city || 'Active Contributor'}
            </p>
          </div>
        </div>

        <div className="dashboard-actions-group">
          {onOpenDonationModal && (
            <button className="btn-primary" onClick={onOpenDonationModal}>
              <FiPlus /> Donate Food
            </button>
          )}
          {onNavigateDonations && (
            <button className="btn-outline" onClick={onNavigateDonations}>
              <FiMap /> Explore Map
            </button>
          )}
        </div>
      </div>

      {/* Metrics Row */}
      <div className="dashboard-metrics-grid">
        <div className="metric-card">
          <div className="metric-icon-box" style={{ background: 'var(--primary-gradient)' }}>
            <FiPackage />
          </div>
          <div className="metric-data">
            <h3><CountUp end={totalDonations} duration={1.5} /></h3>
            <p>Donations Posted</p>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon-box" style={{ background: 'var(--accent-green-gradient)' }}>
            <FiHeart />
          </div>
          <div className="metric-data">
            <h3><CountUp end={mealsServed} duration={1.5} /></h3>
            <p>Meals Rescued</p>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon-box" style={{ background: 'var(--secondary-gradient)' }}>
            <FiCheckCircle />
          </div>
          <div className="metric-data">
            <h3><CountUp end={totalClaims} duration={1.5} /></h3>
            <p>Rescues Completed</p>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon-box" style={{ background: 'var(--accent-purple-gradient)' }}>
            <FiTrendingUp />
          </div>
          <div className="metric-data">
            <h3><CountUp end={co2Saved} duration={1.5} suffix=" kg" /></h3>
            <p>CO₂ Diverted</p>
          </div>
        </div>
      </div>

      {/* Milestone Card */}
      <div className="dashboard-milestone-card">
        <div className="milestone-header">
          <div className="milestone-title">
            <FiAward style={{ color: '#F7931E', fontSize: '1.3rem' }} />
            Next Community Badge: {nextMilestone} Meals Milestone
          </div>
          <span style={{ fontWeight: '700', color: '#06D6A0' }}>{milestoneProgress}% Completed</span>
        </div>
        <div className="milestone-bar-bg">
          <div className="milestone-bar-fill" style={{ width: `${milestoneProgress}%` }}></div>
        </div>
        <p className="milestone-desc">
          You've saved {mealsServed} of {nextMilestone} meals to unlock the "Master Rescuer" verified community badge.
        </p>
      </div>

      {/* Frequent NGO Contacts for Donors & Hotels */}
      {(user?.role === 'donor' || user?.role === 'restaurant') && (
        <FrequentNGOList />
      )}
    </div>
  );
};

export default Dashboard;
