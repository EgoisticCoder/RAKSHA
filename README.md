# RAKSHA

![RAKSHA Poster](https://github.com/user-attachments/assets/c698b2cd-da84-4cb0-9276-125c6a7244aa)

> AI-assisted disaster response coordination with resilient SOS reporting across online, SMS, and offline fallback channels.

---

## Problem & Domain

Disaster victims often cannot rely on stable internet, fast routing, or coordinated responder visibility when they need help the most. Traditional reporting flows break down during network outages, high-load events, or when field teams lack a unified real-time incident picture.

**Themes Selected:**

- [x] Human Experience & Productivity
- [x] HealthTech & Bio Platforms
- [x] Infrastructure, Mobility & Smart Systems
- [x] Trust, Identity & Security

---

## Objective

RAKSHA helps citizens, responders, and administrators coordinate emergency response faster during disasters and infrastructure failures.

- **Target users:** citizens in distress, rescue teams, and disaster management operators
- **Pain point:** fragmented emergency reporting, delayed dispatch, poor visibility, and unreliable connectivity during crises
- **Value provided:** one shared platform for SOS intake, AI-assisted triage, live operations, responder tracking, analytics, and fallback communication layers

---

## Team & Approach

### Team Name

`RAKSHA`

### Team Members

- `EgoisticCoder` - project owner, repository maintainer, and full-stack implementation lead
- Additional collaborators can be added once the final submission roster is confirmed

### Your Approach

- We chose disaster response because reliability matters most when infrastructure is weakest.
- The build focuses on layered resilience instead of assuming perfect connectivity.
- We combined real-time coordination, AI assistance, graph-based data relationships, and fallback channels into one workflow.
- The biggest challenge was keeping mobile, admin, and backend systems aligned while supporting offline-first behavior and deployment readiness.

---

## Tech Stack

### Core Technologies Used

- **Frontend:** Expo React Native mobile app, React + Vite admin dashboard
- **Backend:** Node.js, Express, Socket.IO, BullMQ
- **Database:** Neo4j AuraDB
- **APIs:** Groq, Sarvam AI, Twilio, Cloudinary
- **Hosting:** Render for backend, Expo for mobile development, static hosting compatible admin dashboard

### Additional Technologies Used

- [x] AI / ML
- [ ] Web3 / Blockchain
- [x] Cyber Security
- [x] Cloud

---

## Sponsored Track

Currently not declared in a sponsored partner track from the checked-in codebase.

> The platform uses Neo4j AuraDB as the primary graph datastore for incidents, responders, routing, and analytics.

---

## Key Features

- ✅ Multi-channel SOS creation with online, SMS, and offline fallback paths
- ✅ Real-time admin dashboard with live incidents, team locations, and operations map
- ✅ AI-assisted incident analysis, triage guidance, and text-to-speech support
- ✅ Graph-powered incident, responder, and routing workflows using Neo4j
- ✅ Team dispatch, escalation, resolution tracking, and CAP export support
- ✅ Media upload support with Cloudinary-backed evidence handling

---

## Demo & Deliverables

- **Demo Video Link (Mandatory):** Not published yet
- **Deployment Link (Recommended):** Backend API - `https://raksha-api-v2.onrender.com`
- **Pitch Deck / PPT (Optional):** Not published yet

---

## Tasks & Bonus Checklist

- [ ] All team members completed the mandatory social task
- [ ] Bonus Task 1 - Badge sharing
- [ ] Bonus Task 2 - Blog/article

---

## How to Run The Project

### Requirements

- Node.js 18+
- npm 9+
- Neo4j AuraDB instance
- Twilio credentials for SMS fallback
- Groq API key for AI analysis
- Sarvam API key for STT/TTS
- Cloudinary credentials for image uploads
- Redis instance for BullMQ workers and scheduled jobs

### Environment Setup

**Backend:** create `backend/.env` from `backend/.env.example`

Required values:

- `NEO4J_URI`
- `NEO4J_USERNAME`
- `NEO4J_PASSWORD`
- `SARVAM_API_KEY`
- `GROQ_API_KEY`
- `TWILIO_ACCOUNT_SID`
- `TWILIO_AUTH_TOKEN`
- `TWILIO_PHONE_NUMBER`
- `RAKSHA_API_KEY`
- `ROUTING_WEBHOOK_SECRET`
- `REDIS_URL`
- `JWT_SECRET`

**Mobile:** create `mobile/.env` from `mobile/.env.example`

Required values:

- `EXPO_PUBLIC_BACKEND_URL`
- `EXPO_PUBLIC_API_KEY`
- `EXPO_PUBLIC_SMS_NUMBER`

**Admin Dashboard:** create `admin-dashboard/.env` from `admin-dashboard/.env.example`

Required values:

- `VITE_API_URL`
- `VITE_API_KEY`

### Local Setup

```bash
# Backend
cd backend
npm install
npm start

# Mobile app
cd ../mobile
npm install
npm start

# Admin dashboard
cd ../admin-dashboard
npm install
npm run dev
```

---

## Future Scope

- 📈 Add richer field routing and resource recommendation logic
- 🛡️ Harden observability, audit trails, and operational security controls
- 🌐 Expand multilingual accessibility and low-connectivity UX support
- 📊 Add more operational analytics, training exports, and reporting dashboards

---

## Resources / Credits

- Neo4j AuraDB
- Groq API
- Sarvam AI
- Twilio
- Cloudinary
- Expo
- React, Vite, Express, Socket.IO, BullMQ
- OpenStreetMap / Carto basemap tiles

---

## Final Words

RAKSHA was built around a simple idea: emergency systems should degrade gracefully instead of failing silently. The project combines resilient reporting, live coordination, and AI-assisted decision support into one stack, and it still leaves room for stronger field integrations after the hackathon.
