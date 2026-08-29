import React, { useState, useEffect, useRef } from 'react';
import api from '../../utils/api';
import { 
  FiX, 
  FiSend, 
  FiMessageSquare, 
  FiZap, 
  FiPieChart, 
  FiInfo, 
  FiCheckCircle
} from 'react-icons/fi';
import { RiRobot2Line } from 'react-icons/ri';
import { HiSparkles } from 'react-icons/hi';
import './AIAssistant.css';

const QUICK_PROMPTS = [
  'Safe food storage temperatures?',
  'How to donate surplus food?',
  'Which NGOs are active nearby?',
  'How do fines & penalties work?'
];

const AIAssistant = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('chat'); // 'chat' | 'suggestions' | 'analytics'
  const [inputMessage, setInputMessage] = useState('');
  const [messages, setMessages] = useState([
    {
      sender: 'bot',
      text: "👋 Hi! I'm FoodBridge AI powered by Groq. I can help with food safety & shelf life, platform navigation (donations, claiming, fines, feedback), and active NGO directories. How can I assist you today?",
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [isTyping, setIsTyping] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [tips, setTips] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loadingData, setLoadingData] = useState(false);

  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  useEffect(() => {
    if (isOpen && activeTab === 'suggestions' && suggestions.length === 0) {
      loadSuggestions();
    } else if (isOpen && activeTab === 'analytics' && !analytics) {
      loadAnalytics();
    }
  }, [isOpen, activeTab]);

  const loadSuggestions = async () => {
    setLoadingData(true);
    try {
      const res = await api.getAISuggestions({});
      if (res.success && res.data) {
        setSuggestions(res.data.suggestions || []);
        setTips(res.data.smartTips || []);
      }
    } catch (err) {
      console.error('Error loading AI suggestions:', err);
    } finally {
      setLoadingData(false);
    }
  };

  const loadAnalytics = async () => {
    setLoadingData(true);
    try {
      const res = await api.getAIAnalytics();
      if (res.success && res.data) {
        setAnalytics(res.data);
      }
    } catch (err) {
      console.error('Error loading AI analytics:', err);
    } finally {
      setLoadingData(false);
    }
  };

  const handleSendMessage = async (textToSend) => {
    const text = textToSend || inputMessage;
    if (!text.trim()) return;

    const userTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const newMsg = { sender: 'user', text, time: userTime };

    setMessages(prev => [...prev, newMsg]);
    setInputMessage('');
    setIsTyping(true);

    try {
      // Pass recent history for multi-turn Groq context
      const chatHistory = messages.map(m => ({
        role: m.sender === 'user' ? 'user' : 'assistant',
        text: m.text
      }));

      const res = await api.aiChat(text, chatHistory);
      const botResponse = res.data?.response?.text || "I'm here to help with food donations, food safety, and NGO logistics!";
      
      setMessages(prev => [
        ...prev,
        {
          sender: 'bot',
          text: botResponse,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } catch (err) {
      setMessages(prev => [
        ...prev,
        {
          sender: 'bot',
          text: "I'm currently unable to connect to the AI engine. Please ensure your query is related to food safety or platform guidance!",
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <>
      {/* Floating Widget Button */}
      <button 
        className="ai-assistant-trigger"
        onClick={() => setIsOpen(true)}
        aria-label="Open AI Assistant"
      >
        <RiRobot2Line className="ai-trigger-icon" />
        <span>FoodBridge AI</span>
        <HiSparkles className="ai-trigger-sparkle" />
      </button>

      {/* Slide-out Drawer */}
      {isOpen && (
        <div className="ai-drawer-overlay" onClick={() => setIsOpen(false)}>
          <div className="ai-drawer" onClick={e => e.stopPropagation()}>
            {/* Header */}
            <div className="ai-drawer-header">
              <div className="ai-header-info">
                <div className="ai-avatar">🤖</div>
                <div>
                  <div className="ai-header-title">
                    FoodBridge AI <HiSparkles style={{ color: '#FFE600' }} />
                  </div>
                  <span className="ai-status-online">Groq LLaMA 3.3 • Live Platform Guidance</span>
                </div>
              </div>
              <button className="ai-close-btn" onClick={() => setIsOpen(false)}>
                <FiX />
              </button>
            </div>

            {/* Tabs */}
            <div className="ai-drawer-tabs">
              <button 
                className={`ai-tab-btn ${activeTab === 'chat' ? 'active' : ''}`}
                onClick={() => setActiveTab('chat')}
              >
                <FiMessageSquare /> AI Chat
              </button>
              <button 
                className={`ai-tab-btn ${activeTab === 'suggestions' ? 'active' : ''}`}
                onClick={() => setActiveTab('suggestions')}
              >
                <FiZap /> Smart Matches
              </button>
              <button 
                className={`ai-tab-btn ${activeTab === 'analytics' ? 'active' : ''}`}
                onClick={() => setActiveTab('analytics')}
              >
                <FiPieChart /> Waste Insights
              </button>
            </div>

            {/* Tab 1: Chat Body */}
            {activeTab === 'chat' && (
              <>
                <div className="ai-chat-body">
                  {messages.map((msg, idx) => (
                    <div key={idx} className={`chat-message ${msg.sender}`}>
                      <div className="chat-bubble" style={{ whiteSpace: 'pre-line' }}>{msg.text}</div>
                      <span className="chat-time">{msg.time}</span>
                    </div>
                  ))}
                  {isTyping && (
                    <div className="chat-message bot">
                      <div className="chat-bubble typing-bubble">
                        <span></span>
                        <span></span>
                        <span></span>
                      </div>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Quick Prompts Bar */}
                <div className="ai-quick-prompts">
                  {QUICK_PROMPTS.map((prompt, i) => (
                    <button 
                      key={i} 
                      className="quick-prompt-chip"
                      onClick={() => handleSendMessage(prompt)}
                    >
                      {prompt}
                    </button>
                  ))}
                </div>

                {/* Input Bar */}
                <form 
                  className="ai-input-bar"
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSendMessage();
                  }}
                >
                  <input 
                    type="text"
                    placeholder="Ask about food safety, shelf life, NGOs, fines..."
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                  />
                  <button type="submit" className="ai-send-btn" aria-label="Send Message">
                    <FiSend />
                  </button>
                </form>
              </>
            )}

            {/* Tab 2: Smart Suggestions */}
            {activeTab === 'suggestions' && (
              <div className="ai-tab-content">
                {loadingData ? (
                  <p style={{ textAlign: 'center', color: '#888' }}>Loading smart recommendations...</p>
                ) : (
                  <>
                    <div className="ai-card">
                      <div className="ai-card-title">
                        <FiZap style={{ color: '#7B2FF7' }} /> Recommended Actions
                      </div>
                      {suggestions.length === 0 ? (
                        <p style={{ fontSize: '0.85rem', color: '#777' }}>
                          No urgent pickup suggestions right now. Check back shortly as new donations appear!
                        </p>
                      ) : (
                        suggestions.map((sug, i) => (
                          <div key={i} className="ai-suggestion-item">
                            <strong>{sug.title}</strong>
                            <p>{sug.reason} • {sug.distance}</p>
                          </div>
                        ))
                      )}
                    </div>

                    <div className="ai-card">
                      <div className="ai-card-title">
                        <FiInfo style={{ color: '#00B4D8' }} /> Role-Based Smart Tips
                      </div>
                      {tips.map((tip, i) => (
                        <div key={i} className="ai-tip-item">
                          <span>{tip}</span>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Tab 3: Analytics */}
            {activeTab === 'analytics' && (
              <div className="ai-tab-content">
                {loadingData ? (
                  <p style={{ textAlign: 'center', color: '#888' }}>Analyzing food waste patterns...</p>
                ) : analytics ? (
                  <>
                    <div className="ai-card">
                      <div className="ai-card-title">
                        💡 Key Insights
                      </div>
                      {analytics.insights?.map((ins, i) => (
                        <div key={i} className="ai-tip-item">
                          <span style={{ fontSize: '1.2rem' }}>{ins.icon}</span>
                          <div>
                            <strong>{ins.title}</strong>
                            <p style={{ margin: '2px 0 0', fontSize: '0.82rem' }}>{ins.message}</p>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="ai-card">
                      <div className="ai-card-title">
                        🍲 Category Success Rates
                      </div>
                      {analytics.foodTypeAnalysis?.map((item, i) => (
                        <div key={i} style={{ marginBottom: '10px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '4px' }}>
                            <span style={{ textTransform: 'capitalize' }}>{item._id}</span>
                            <strong>{item.claimRate}% Claimed</strong>
                          </div>
                          <div style={{ height: '6px', background: '#eee', borderRadius: '4px', overflow: 'hidden' }}>
                            <div style={{ width: `${item.claimRate}%`, height: '100%', background: 'var(--accent-green-gradient)' }}></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <p style={{ textAlign: 'center', color: '#888' }}>No analytics data available yet.</p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};

export default AIAssistant;
