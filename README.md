# ChatGPT-style Chatbot (React + Vite)

A ChatGPT-like chat interface built with React, featuring:
- Dark and light themes (toggle in sidebar)
- Multiple conversations with chat history (saved in localStorage)
- New chat / delete chat
- Settings panel to enter your own Anthropic API key

## Run locally

```bash
npm install
npm run dev
```

Open the printed local URL (usually http://localhost:5173).

## Build for production

```bash
npm run build
npm run preview
```

## Using real AI responses

Click **Settings** in the sidebar and paste your Anthropic API key (starts with `sk-ant-`).
Without a key, the app runs in **demo mode** and just echoes your message back.

⚠️ **Important note on API keys**: This demo calls the Anthropic API directly from
the browser using the `anthropic-dangerous-direct-browser-access` header. This is
fine for local testing, but for a real production deployment you should **not**
expose your API key in client-side code. Instead, create a small backend (Node/Express,
Flask, etc.) that holds the key server-side and proxies requests to the Anthropic API.

## Tech stack
- React 18
- Vite
- Plain CSS (CSS variables for theming)
