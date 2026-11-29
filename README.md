# FitCoach AI

An adaptive personal trainer, nutrition coach and progress tracker. It's a mobile-first web app that installs on a phone like a native app (PWA), and it's set up to become an Android and iOS app with Capacitor.

**Stack:** React 19 · TypeScript · Vite · React Router · Zustand · vite-plugin-pwa · Vitest · Capacitor · Node/Express (AI coach server)

## Features

- **Onboarding:** body metrics, goal, activity, experience, training location, equipment, schedule, diet, allergies, foods to avoid, injuries and medical notes.
- **Daily workouts:** warm-up, main exercises (sets, reps, rest, suggested load) and a cool-down. Session types are strength, hypertrophy, HIIT, cardio, mobility and recovery, built from weekly templates for each goal.
- **Adaptive programming:**
  - Loads go up when you hit the top of the rep range, and down when your reps drop.
  - Total volume follows how hard sessions feel.
  - Every 4th week is a deload.
  - A daily readiness check-in lightens the session or suggests a recovery day.
  - Exercises that load an injured joint are left out.
- **Logging:** sets, reps, weight, distance, duration and calories, with a rest timer and quick logging for other activities.
- **Progress:** personal records (estimated 1RM), weekly volume, a body-weight trend, a monthly summary, and day and week streaks.
- **Nutrition:**
  - Works out BMR (Mifflin-St Jeor or Katch-McArdle), TDEE, calories, protein, carbs and fat.
  - Daily meal plans fit your diet and allergies, with portions scaled to your target.
  - Track meals eaten, water and extra foods. There's a weekly shopping list too.
  - Calories adjust from your weight trend.
- **Safety:** calories never go below a safe floor or your BMR, and under-18s stay at maintenance.
- **Exercise guide:** animated illustrations, form cues and a video-demo search link for 68 exercises.
- **AI coach chat:** answers using your profile, today's plan and recent logs (needs the coach server).
- **Offline and installable:** "Add to Home Screen" on iOS and Android. Data is stored on the device, with backup and restore.

## Getting started

```bash
npm install
npm run dev          # http://localhost:5173
npm test             # engine tests (nutrition, planning, progression)
npm run build        # production build in dist/
```

### Turn on the AI coach (optional)

The coach server keeps your Anthropic API key private, so it never ships inside the app.

```bash
cd server
cp .env.example .env          # add ANTHROPIC_API_KEY and ALLOWED_ORIGINS
npm install
npm start                     # http://localhost:8787
```

Then, in the project root, create `.env.local` with:

```
VITE_API_URL=http://localhost:8787
```

To use it in production, deploy `server/` to any Node host (Render, Railway, Fly.io and similar). Then set `VITE_API_URL` to its URL as a GitHub Actions variable. The server has a basic per-IP rate limit, and it only accepts the origins you list.

## Deploy to GitHub Pages

1. Push this repo to GitHub.
2. Go to **Settings → Pages → Source** and choose **GitHub Actions**.
3. Every push to `main` then runs the tests, builds the app and publishes it to `https://<you>.github.io/<repo>/`.

The build uses relative paths and hash routing, so it works under any repo name with no extra configuration.

## Make it a phone app (Capacitor)

```bash
# 1. Set your own appId in capacitor.config.ts (e.g. com.yourname.fitcoach)
npm i @capacitor/android @capacitor/ios
npx cap add android            # needs Android Studio
npx cap add ios                # needs a Mac with Xcode
npm run cap:sync               # build + copy the web app into the native projects
npx cap open android           # run on a device or emulator, then build a release
```

For the native app, set `VITE_API_URL` to your deployed server (not localhost) before `npm run cap:sync`.

## Project structure

```
src/
  data/        exercise library, form cues, meals, weekly templates, form options
  engine/      pure logic with tests: training.ts, nutrition.ts, progress.ts
  figures/     animated exercise figures (pose keyframes + SVG renderer)
  store/       Zustand store, persisted to localStorage
  components/  layout, nav, rings, macro bars, Figure, WeightChart
  pages/       Today, Train, Fuel, Progress, Coach, Guide, Settings, ProfileForm
  services/    coach API client
server/        Express + Anthropic SDK coach endpoint
tests/         Vitest engine tests
```

The engine functions are pure: they take the app data and return results, or mutate a copy. That makes them easy to test, and easy to reuse in a different front end later.

## Roadmap ideas

- **Accounts and cloud sync:** swap the `persist` storage in `src/store/useApp.ts` for Supabase or Firebase.
- **Notifications:** workout reminders using `@capacitor/local-notifications`.
- **Health data:** Apple Health and Google Fit import via Capacitor plugins.
- **Barcode scanning:** food logging by barcode.

## Important

FitCoach gives general fitness and nutrition guidance, not medical advice. If you publish it, add a privacy policy. Under UK GDPR, health and body data is special category data, so you need explicit consent, secure storage, and a way for users to export and delete their data. Export and delete are already built in, under Settings.
