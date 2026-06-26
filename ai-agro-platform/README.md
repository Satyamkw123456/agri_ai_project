# KisanAI & Agro Platform

An AI-powered smart farming platform designed for Indian smallholder farmers. The platform provides localized, actionable insights to improve crop yields, manage pests, optimize fertilizer usage, and stay updated on weather and market trends.

## Features

- **Multilingual Support**: Available in English, Hindi, and Marathi (via `i18next`).
- **AI Crop Advisory (Gemini 2.5 Flash)**: Upload photos to detect crop diseases and get actionable treatment plans.
- **AI Fertilizer Form**: Recommends NPK ratios, micronutrients, and application methods based on soil type and crop.
- **Smart Crop Calendar**: Generates a week-by-week growth timeline with weather and pest watch alerts.
- **Yield Estimator & Govt Schemes**: Predicts harvest potential and fetches relevant state/national schemes.
- **Voice Input**: Integrated Web Speech API allows illiterate or low-literacy farmers to simply speak their queries.
- **Offline Sync & PWA**: 
  - Installable Progressive Web App (PWA) with maskable icons and custom service worker.
  - **IndexedDB**: Queues requests (like disease scans) when offline, and securely syncs them when the connection is restored.
- **Web Push Pest Alerts**: Automated backend cron job (`/api/cron/pest-alerts`) pushes real-time pest warnings to subscribed devices.
- **Interactive Mapping**: Map farm plots using Leaflet polygons.
- **Data Visualization**: Recharts integration for historical scan severity analysis.

## Tech Stack

- **Framework**: Next.js 14 App Router
- **Language**: TypeScript (Fully typed, Strict Mode)
- **Database**: SQLite (via Prisma ORM)
- **Styling**: Tailwind CSS & Framer Motion
- **Icons**: Lucide React
- **PWA/Offline**: `web-push`, `idb`, native Service Workers
- **AI Integration**: Google Gemini (`@google/genai`)
- **Maps**: Leaflet (`react-leaflet`)

## Getting Started

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Environment Setup**
   Ensure `.env` is configured with:
   - `GEMINI_API_KEY`
   - `JWT_SECRET`
   - `NEXT_PUBLIC_VAPID_PUBLIC_KEY`
   - `VAPID_PRIVATE_KEY`
   - `VAPID_SUBJECT`

3. **Database Setup**
   ```bash
   npx prisma db push
   ```

4. **Run Development Server**
   ```bash
   npm run dev
   ```

Open [http://localhost:3000](http://localhost:3000) in your browser.
