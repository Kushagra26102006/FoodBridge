# 🌉 FoodBridge - Real-Time Food Rescue & Distribution Platform

FoodBridge is a full-stack, real-time food rescue platform that connects surplus food from restaurants, event caterers, and households with local NGOs and volunteers. Built with real-time geospatial matching, KD-Tree spatial indexing, Dijkstra-based route optimization, and automated AI dispatch.

---

## 🌟 Key Features

### 🍽️ Real-Time Surplus Food Listing
- **Instant Food Donation**: List excess meals, bakery items, fresh produce, and packaged goods in under 60 seconds.
- **Categorization & Dietary Tags**: Filter by Vegetarian, Vegan, Halal, Gluten-Free, and perishable storage temperatures.
- **Dynamic Urgency Scoring**: Automated urgency calculation based on expiration time and batch size to prioritize critical food rescues before spoilage.

### 🗺️ Geospatial Radar & Interactive Live Map
- **2D KD-Tree Spatial Indexing**: Sub-millisecond $O(\log n)$ nearest-neighbor spatial queries to locate the closest active rescuers.
- **Urgency Pulsing Markers**: Color-coded map pins (🔴 Critical, 🟠 High, 🟡 Medium, 🟢 Low) with real-time countdowns.
- **Real-Time WebSocket Bus**: Broadcasts newly posted donations and status transitions instantly to all connected users.

### 🤖 AI Assistant & Waste Analytics
- **Conversational Guidance**: Integrated AI assistant providing guidelines on food safety, claim workflows, and pickup coordination.
- **Smart Spatial Recommendations**: Location-aware recommendations matching volunteers with optimal pickup opportunities.
- **Waste Analytics**: Real-time insights on peak donation hours, category success rates, and CO₂ diversion metrics.

### 🦸 Dual Activity Hub & Impact Dashboard
- **Donation & Rescue Tracker**: Track posted food and claimed pickups with turn-by-turn donor directions.
- **Community Badges & Milestones**: Earn badges (First Step, 50+ Feeds, Eco Hero, Master Rescuer) based on verified meals served.
- **Environmental Metrics**: Automated tracking of food waste prevented (kg) and CO₂ emissions saved.

---

## 🏗️ Technical Architecture & Algorithms

```
                 ┌──────────────────────────────────────┐
                 │       React Single Page App          │
                 │   (Leaflet, Framer Motion, Context)  │
                 └──────────────────┬───────────────────┘
                                    │ HTTP / WebSocket (Socket.IO)
                                    ▼
                 ┌──────────────────────────────────────┐
                 │        Express.js Backend API        │
                 └────┬──────────────┬─────────────┬────┘
                      │              │             │
        ┌─────────────┴─────┐  ┌─────┴──────┐ ┌────┴────────────────┐
        │  Matching Engine  │  │  MongoDB   │ │   AI Controller     │
        │  • 2D KD-Tree     │  │  (Mongoose)│ │  • Analytics Engine │
        │  • Priority Queue │  └────────────┘ │  • Guidance Chatbot │
        │  • Graph Router   │                 └─────────────────────┘
        └───────────────────┘
```

1. **2D KD-Tree Spatial Indexing (`backend/utils/kdTree.js`)**:
   Organizes geographic coordinates (latitude, longitude) into a balanced k-d tree for lightning-fast radius searches around volunteers.
2. **Priority Queue (`backend/utils/priorityQueue.js`)**:
   Max-heap data structure ranking food items by urgency score ($100$ down to $20$) to ensure meals closest to expiry receive instant dispatch priority.
3. **Graph Router & Dijkstra (`backend/utils/graphRouter.js`)**:
   Haversine distance matrix with graph routing to compute optimal multi-stop pickup sequences for volunteer rescuers.
4. **WebSocket Manager (`backend/utils/socketManager.js`)**:
   Rooms-based event broadcasting (`donation:new`, `donation:claimed`, `donation:status_update`, `notification:new`).

---

## 📁 Repository Structure

```
footBridge/
├── backend/
│   ├── config/             # Database connection configuration
│   ├── controllers/        # Auth, Donation, Claim, AI, Stats, Notification controllers
│   ├── middleware/         # JWT authentication and Multer upload middleware
│   ├── models/             # Mongoose schemas (User, Donation, Claim, Notification)
│   ├── routes/             # RESTful API endpoints
│   ├── utils/              # KD-Tree, Matching Engine, Priority Queue, Graph Router, Sockets
│   ├── server.js           # Server entry point
│   └── package.json
├── frontend/
│   ├── public/             # Static assets and index.html
│   ├── src/
│   │   ├── components/     # AIAssistant, LiveMap, DonationForm, DonationCard, Navbar, Footer...
│   │   ├── context/        # AuthContext, SocketContext
│   │   ├── hooks/          # useGeolocation, useSocket
│   │   ├── pages/          # Home, DonationsPage, MyDonations, Profile, Login, Register, About
│   │   ├── utils/          # api.js, helpers.js
│   │   ├── App.js
│   │   └── index.css       # Design tokens, variables & animations
│   ├── tailwind.config.js
│   └── package.json
└── README.md
```

---

## 🚀 Quick Start Guide

### Prerequisites
- [Node.js](https://nodejs.org/) (v16+ recommended)
- [MongoDB](https://www.mongodb.com/) (Local instance or MongoDB Atlas URI)

### 1. Backend Setup
```bash
cd backend
npm install
npm run dev # or: npm start
```
*Backend runs on `http://localhost:5000` with WebSocket support enabled.*

### 2. Frontend Setup
```bash
cd frontend
npm install
npm start
```
*Frontend runs on `http://localhost:3000` and proxies API requests to `http://localhost:5000`.*

---

## ⚡ Quick Demo Test Accounts

You can click any demo chip on the [Login Page](http://localhost:3000/login) to log in instantly:

| Role | Email | Password |
| :--- | :--- | :--- |
| 🏠 **Donor** | `donor@example.com` | `password123` |
| 🦸 **Volunteer** | `volunteer@example.com` | `password123` |
| 🏢 **NGO** | `ngo@example.com` | `password123` |
| 🍽️ **Restaurant** | `restaurant@example.com` | `password123` |

---

## 🌐 API Endpoints Reference

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Register new user account |
| `POST` | `/api/auth/login` | Sign in & receive JWT token |
| `GET` | `/api/auth/me` | Fetch authenticated user profile |
| `PUT` | `/api/auth/profile` | Update profile details & GPS |
| `GET` | `/api/donations` | List available donations with filters |
| `POST` | `/api/donations` | Create a new food donation (multipart) |
| `GET` | `/api/donations/map/markers` | Lightweight coordinates for live radar |
| `GET` | `/api/donations/my/list` | Fetch donations created by user |
| `GET` | `/api/donations/my/claims` | Fetch donations claimed by user |
| `POST` | `/api/claims` | Claim a donation for rescue |
| `PUT` | `/api/claims/:id/status` | Update claim status (picked_up, delivered) |
| `POST` | `/api/ai/suggestions` | AI-powered location-aware suggestions |
| `GET` | `/api/ai/analytics` | Waste pattern analysis & insights |
| `POST` | `/api/ai/chat` | Conversational AI response endpoint |
| `GET` | `/api/stats` | Global platform impact overview |

---

## 📄 License
MIT License © FoodBridge Team
