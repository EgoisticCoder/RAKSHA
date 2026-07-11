# RAKSHA Admin Dashboard

Web operations console for the RAKSHA disaster response platform. This dashboard connects to the shared RAKSHA backend and gives admins a live view of SOS incidents, responder teams, analytics, infrastructure usage, and CAP exports.

## Uses The Same Backend

This app does not need a separate backend. It talks to the same API used by the mobile app:

- Default API: `https://raksha-api-v2.onrender.com`
- Required env vars: `VITE_API_URL`, `VITE_API_KEY`
- Admin auth: `/auth/login` and `/auth/register`

## Local Setup

1. Copy the example env file:

```bash
cp .env.example .env
```

2. Install dependencies:

```bash
npm install
```

3. Start the dev server:

```bash
npm run dev
```

4. Open the Vite URL shown in the terminal.

## Build

```bash
npm run build
```

## Deployment Notes

- This app can be deployed separately as a static frontend on Vercel, Netlify, or Render Static Sites.
- It should point to the same backend API as the mobile app.
- Set `VITE_API_KEY` in the hosting provider before deploying.
