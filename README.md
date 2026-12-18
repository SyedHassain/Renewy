# Renewy

**Renewy** is a cross-platform personal **Subscription & EMI Tracker** designed to manage recurring and non-recurring renewals in one place—including domains, hosting, OTT platforms, mobile apps, AI tools, loan EMIs, standing instructions (SI), and free/complimentary subscriptions.

It runs as a **Desktop Web App** (hosted on GitHub Pages) and an **Android Mobile App** (built with Capacitor), supporting browser notifications on desktop and native local notifications/alarms on Android.

---

## Key Features

- **Custom Categories & Sub-Options:** Pre-loaded categories (Domains & Hosting, OTT, Mobile Apps, AI Tools, Loan EMIs/SI, Free/Complimentary) with full CRUD support to add custom categories and providers.
- **Flexible Plan & Renewal Tracking:** Supports `Paid`, `Free`, `Complimentary`, and `Trial` plans across `Auto-Debit`, `Standing Instruction (SI)`, and `Manual Renewal` modes.
- **Smart Reminders & Evening Alarms:**
  - Early warnings (1–2 days before due date).
  - Priority evening/night alarm (configurable, default `8:00 PM`) the day before a renewal or EMI is due.
  - Special highlight for `Trial / Free` subscriptions ending soon.
- **Dashboard & Quick Actions:** Monthly/yearly spend summaries, upcoming 7-day renewals, search/filters, and one-tap **Mark as Paid** (auto-advances next due date).
- **Dual-Mode Data Layer:** Works out of the box offline with `localStorage` and JSON Import/Export backups, with ready-to-use **Supabase (PostgreSQL + Auth)** sync.
- **Zero-Cost Hosting:** Designed for GitHub Pages + Supabase Free Tier.

---

## Tech Stack

- **Frontend:** React (Vite) + Tailwind CSS + Lucide React
- **Routing:** `HashRouter` (GitHub Pages compatible)
- **Mobile Wrapper:** Capacitor (`@capacitor/local-notifications`)
- **Backend & Database:** Supabase (PostgreSQL + RLS) with `localStorage` fallback
- **CI/CD & Hosting:** GitHub Pages & GitHub Actions (Web deploy + Cloud Android APK build)

---

## Getting Started (GitHub Codespaces / Local)

1. **Install dependencies:**
   ```bash
   npm install
   ```

## Folder structure

```text
src/
  pages/       Dashboard, subscriptions, categories, settings
  services/    Storage, Supabase, notifications
  utils/       Date and currency helpers
.github/workflows/
  deploy.yml
  build-apk.yml
supabase_schema.sql
capacitor.config.json
```

## Run locally

```bash
npm run dev
```

Open the URL printed by Vite. The app starts with sample data in `localStorage`.

## Supabase setup

Run `supabase_schema.sql` in the Supabase SQL editor, then optionally create `.env.local`:

```text
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

The app uses localStorage until a Supabase-authenticated session is established.

## Deploy to GitHub Pages

Push `main` to GitHub and set **Settings > Pages > Source** to **GitHub Actions**. The deploy workflow runs automatically.

```bash
npm run build
```

## Build the Android APK

```bash
npx cap add android
npm run android:sync
npm run android:open
```

In Android Studio, use **Build > Build APK(s)**. The GitHub Actions workflow also builds `assembleDebug` on pushes to `main` and uploads `app-debug.apk`.
