# LearnDS (React + Gemini REST API)

A clean, classic light-theme ChatGPT-style React application for asking Data Structures and Algorithms (DSA) questions.

## Features

- Classic light ChatGPT-inspired UI (`#FFFFFF` canvas, `#F9F9F9` sidebar, `#F4F4F4` user bubbles)
- Direct Gemini REST `fetch` integration matching the `curl` `generateContent` endpoint (`x-goog-api-key` header + `system_instruction`) using `gemini-4-hydrogen`
- Enforces the strict DSA-only instructor persona (simple explanations, plain-text examples/tables for DSA queries; blunt refusal for off-topic queries)
- Multi-chat sidebar history saved in `localStorage`

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and add your Gemini API key (never commit `.env`):
   ```env
   VITE_GEMINI_API_KEY=YOUR_API_KEY
   VITE_GEMINI_MODEL=gemini-4-hydrogen
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```
4. Build for production:
   ```bash
   npm run build
   ```

> **Note:** Because this is a client-side Vite app, `VITE_*` variables are bundled into the browser build. Restrict your API key in Google AI Studio / Cloud Console or move calls behind a backend proxy before deploying publicly.
