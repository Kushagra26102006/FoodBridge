import React from 'react';
import './Loader.css';

const Loader = () => {
  return (
    <div className="loader-container">
      <div className="loader-content">
        <div className="food-loader">
          <span className="food-emoji">🍕</span>
          <span className="food-emoji">🍎</span>
          <span className="food-emoji">🍞</span>
          <span className="food-emoji">🥗</span>
        </div>
        <p className="loader-text">Loading FoodBridge...</p>
        <div className="loader-bar">
          <div className="loader-bar-fill"></div>
        </div>
      </div>
    </div>
  );
};

export default Loader;