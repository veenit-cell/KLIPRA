# Klipra

Full-stack AI short-form video growth studio & viral format workspace, re-engineered from `gump.io` analysis using [REA (`morluto/rea`)](https://github.com/morluto/rea.git).

## Features
- **Landing Showcase (`/`)**: Theme-adaptive glassmorphic navbar (`dark`/`light`), interactive terminal prompt, 6-role WhatsApp demo switcher with voice-note waveform, split "Two Ways" studio (live teleprompter workflow + customizable AI creator studio), Before/After viral remake comparison slider, competitor organic-revenue leaderboard, live multi-currency pricing calculator (`USD`/`EUR`/`INR`/`GBP`), and FAQ.
- **Full-Stack Workspace (`/app`)**:
  - **Klipilot Copilot**: Interactive command assistant backed by SQLite (`node:sqlite`) and optional encrypted BYOK AI keys.
  - **Viral Library & Super Search**: Filterable viral short-form templates with one-click remake into Script Studio.
  - **Script Studio & Teleprompter Camera**: Edit hooks/beats/CTAs and record takes directly in-browser (`getUserMedia` + `MediaRecorder`).
  - **FFmpeg Auto-Editor**: Local 9:16 vertical cropping, trimming, and burned-in hook captions via `ffmpeg`.
  - **Competitor Spy & AI Creator Queue**: Track rival brands, save AI spokesperson profiles, and manage post approvals.
  - **Security & Key Vault**: Manage active sessions, store AES-256-GCM encrypted OpenAI/Gemini API keys, export workspace JSON, and inspect the Security Audit Trail.

## Security Architecture
- **Password Hashing**: `scrypt` with per-user 16-byte CSPRNG salt and `timingSafeEqual` verification, plus 5-failure temporary account lockout.
- **Sessions & CSRF**: Opaque 32-byte CSPRNG tokens stored SHA-256 hashed in SQLite (`HttpOnly`, `SameSite=Lax`), paired with in-memory `X-CSRF-Token` validation and same-origin `Origin` verification.
- **Encrypted BYOK Vault**: API keys are encrypted at rest with **AES-256-GCM** (`data/.master.key`, mode `0600`) and masked in responses.
- **Headers & Input Hygiene**: Strict `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Permissions-Policy`, sliding-window rate limiting, Zod validation, public `http(s)` URL checks, video upload magic-byte verification, path-traversal containment, and argument-array `execFile` for FFmpeg.

## Local Setup

Prerequisites: Node.js `>=24.15` (for native `node:sqlite`) and `ffmpeg` on `PATH` for video rendering.

```bash
npm install
npm run build
npm start
```

Open `http://127.0.0.1:4173/`.
