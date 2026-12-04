# bloomie.

**A little better, together.**
*Your companion. Your memories. Your growth.*

Bloomie is an offline-first, cross-platform personal growth companion built with React Native, Expo, TypeScript, and SQLite, featuring **Milo** (an animated red panda companion), **Bloom Memory** (a lifelong personal memory engine), **Bloom Guide** (deterministic + optional AI coaching), **Daily Blooms** (habit tracking), **Bloom Loop** (habit stacking), **ReBloom** (compassionate recovery), **Bloom Garden** (non-punitive companion world), **Bloom Notes** (private journaling), and **Focus Bloom** (focus timer).

> Note: Bloomie evolved from the previously conceptualized `HabitOS` repository (`mailshaown/HabitOS`). The repository was initialized empty, so Bloomie is initialized fresh while preserving the `HabitOS` repository origin.

---

## Core Philosophy

- **Progress over perfection**
- **Consistency over intensity**
- **Encouragement over punishment**
- **Privacy over unnecessary data collection**
- **User autonomy over automated decision-making**

Milo never becomes sick, hungry, or angry if you miss a day, and plants in Bloom Garden never die or wither.

---

## Tech Stack

- **Mobile:** React Native, Expo (SDK 52+), TypeScript (strict), Expo Router
- **Animations & Graphics:** React Native Reanimated, React Native Gesture Handler, `react-native-svg`
- **State & Data:** Zustand, TanStack Query, Expo SQLite, Expo SecureStore
- **Backend (Optional Cloud Sync & AI):** Supabase (PostgreSQL, Auth, RLS, Edge Functions)
- **Testing:** Jest, React Native Testing Library, TypeScript (`tsc --noEmit`), ESLint

---

## Project Structure

```text
app/                        # Expo Router screens & 5-tab navigation
src/
  components/               # Reusable UI primitives & Milo mascot
  features/                 # Domain modules (habits, routines, memory, coaching, etc.)
  database/                 # SQLite schema, migrations, repositories
  services/                 # AI abstraction, sync, notifications
  stores/                   # Zustand state stores
  hooks/                    # Custom React hooks
  types/                    # Shared TypeScript interfaces
  theme/                    # Light, Dark, and Automatic theme tokens
  security/                 # Local privacy, export, deletion, locks
  utilities/                # Date, ID, and formatting helpers
assets/                     # Branding, fonts, icons, mascot assets
supabase/                   # PostgreSQL migrations & Edge Functions
native/                     # Native iOS WidgetKit / WatchOS & Android Glance / WearOS templates & docs
tests/                      # Unit & integration tests
docs/                       # Extended documentation
```

---

## Getting Started

### Prerequisites

- Node.js 22+
- npm 10+
- Expo CLI (`npx expo`)

### Installation

```bash
npm install
```

### Run & Verify

```bash
# TypeScript check
npm run typecheck

# Linting
npm run lint

# Unit & integration tests
npm test

# Start Expo dev server
npx expo start
```

---

## Documentation

- [PRODUCT_REQUIREMENTS.md](./PRODUCT_REQUIREMENTS.md)
- [ARCHITECTURE.md](./ARCHITECTURE.md)
- [IMPLEMENTATION_PLAN.md](./IMPLEMENTATION_PLAN.md)
- [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md)
- [BLOOM_MEMORY.md](./BLOOM_MEMORY.md)
- [MASCOT_ANIMATION.md](./MASCOT_ANIMATION.md)
- [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md)
- [SECURITY.md](./SECURITY.md)
- [PRIVACY.md](./PRIVACY.md)
- [TESTING.md](./TESTING.md)
- [PROGRESS_TRACKER.md](./PROGRESS_TRACKER.md)
- [CHANGELOG.md](./CHANGELOG.md)
- [AGENTS.md](./AGENTS.md)
