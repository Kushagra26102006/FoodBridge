import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';

import Navbar from './components/Navbar/Navbar';
import Footer from './components/Footer/Footer';
import ProtectedRoute from './components/ProtectedRoute/ProtectedRoute';

import Home from './pages/Home/Home';
import Login from './pages/Login/Login';
import Register from './pages/Register/Register';
import DonationsPage from './pages/DonationsPage/DonationsPage';
import MyDonations from './pages/MyDonations/MyDonations';
import Profile from './pages/Profile/Profile';
import About from './pages/About/About';

import './App.css';

function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <Router>
          <div className="app">
            <Navbar />
            <main className="main-content">
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/donations" element={<DonationsPage />} />
                <Route path="/about" element={<About />} />
                <Route path="/my-donations" element={
                  <ProtectedRoute><MyDonations /></ProtectedRoute>
                } />
                <Route path="/profile" element={
                  <ProtectedRoute><Profile /></ProtectedRoute>
                } />
              </Routes>
            </main>
            <Footer />
          </div>
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: '#1A1A2E',
                color: '#fff',
                borderRadius: '12px',
                padding: '16px',
                fontFamily: 'Inter, sans-serif',
              },
              success: {
                iconTheme: { primary: '#06D6A0', secondary: '#fff' },
              },
              error: {
                iconTheme: { primary: '#FF4D6D', secondary: '#fff' },
              },
            }}
          />
        </Router>
      </SocketProvider>
    </AuthProvider>
  );
}

export default App;