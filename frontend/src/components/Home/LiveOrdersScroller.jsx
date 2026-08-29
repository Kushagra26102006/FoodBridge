import React, { useState, useEffect, useRef } from 'react';
import { useSocket } from '../../hooks/useSocket';
import api from '../../utils/api';
import { formatTimeAgo, getFoodTypeEmoji } from '../../utils/helpers';
import { FiActivity, FiArrowRight, FiCheckCircle, FiClock, FiTruck, FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import './LiveOrdersScroller.css';

const LiveOrdersScroller = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const scrollRef = useRef(null);
  const { socket } = useSocket();

  const fetchOrders = async () => {
    try {
      const res = await api.getLiveOrders();
      if (res.success && res.data) {
        setOrders(res.data.orders || []);
      }
    } catch (err) {
      console.error('Error fetching live orders:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
    // Poll every 30 seconds
    const interval = setInterval(fetchOrders, 30000);
    return () => clearInterval(interval);
  }, []);

  // Listen to real-time events
  useEffect(() => {
    if (socket) {
      socket.on('donation:claimed', fetchOrders);
      socket.on('donation:status_update', fetchOrders);
      return () => {
        socket.off('donation:claimed', fetchOrders);
        socket.off('donation:status_update', fetchOrders);
      };
    }
  }, [socket]);

  const scroll = (direction) => {
    if (scrollRef.current) {
      const scrollAmount = direction === 'left' ? -340 : 340;
      scrollRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  if (loading && orders.length === 0) {
    return null;
  }

  if (orders.length === 0) {
    return null;
  }

  return (
    <section className="live-orders-section">
      <div className="container">
        <div className="live-orders-header">
          <div className="live-title-box">
            <div className="pulse-beacon-live">
              <span className="live-ping"></span>
              <span className="live-dot"></span>
            </div>
            <div>
              <span className="live-section-tag">REAL-TIME RESCUE DISPATCH</span>
              <h2>Today's Live Food Donation Bookings</h2>
            </div>
          </div>

          <div className="carousel-nav-arrows">
            <button onClick={() => scroll('left')} className="arrow-btn" aria-label="Previous">
              <FiChevronLeft />
            </button>
            <button onClick={() => scroll('right')} className="arrow-btn" aria-label="Next">
              <FiChevronRight />
            </button>
          </div>
        </div>

        <div className="live-orders-track" ref={scrollRef}>
          {orders.map((order) => {
            const statusClass = 
              order.bookingStatus === 'Completed' ? 'status-completed' :
              order.bookingStatus === 'In Progress' ? 'status-progress' : 'status-booked';

            return (
              <div key={order.id} className="live-order-card">
                <div className="card-top-row">
                  <span className={`order-status-badge ${statusClass}`}>
                    {order.bookingStatus === 'Completed' ? <FiCheckCircle /> :
                     order.bookingStatus === 'In Progress' ? <FiTruck /> : <FiClock />}
                    {order.bookingStatus}
                  </span>
                  <span className="order-time-ago">{formatTimeAgo(order.timestamp)}</span>
                </div>

                <div className="order-food-info">
                  <span className="food-emoji">{getFoodTypeEmoji(order.foodType)}</span>
                  <div>
                    <h4 className="order-food-title">{order.foodTitle}</h4>
                    <span className="order-servings">{order.servings} Servings • {order.city}</span>
                  </div>
                </div>

                <div className="order-parties-flow">
                  <div className="party-node donor-node">
                    <span className="node-label">DONOR</span>
                    <strong className="node-name">{order.donorName}</strong>
                    <span className="node-role">{order.donorRole}</span>
                  </div>

                  <div className="flow-arrow-icon">
                    <FiArrowRight />
                  </div>

                  <div className="party-node receiver-node">
                    <span className="node-label">RESCUER / NGO</span>
                    <strong className="node-name">{order.receiverName}</strong>
                    <span className="node-role">{order.receiverRole}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default LiveOrdersScroller;
