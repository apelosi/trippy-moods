# Mood Calendar Application

## Overview

This is a mood tracking application that allows users to record and manage their daily emotional state. The application features a **psychedelic cosmic UI** with neon gradients, liquid animations, and a laid-back lava lamp vibe. Users can navigate through dates, view their mood for specific days, and create, edit, or delete mood entries.

**Key Features:**
- **Daily Mood Tracking**: Navigate dates from November 1, 2024 to present, add/edit/delete mood entries
- **Meme Integration**: When creating or updating a mood, the server fetches a meme from API League and caches the URL in the `meme_url` column. This prevents repeated API calls and saves credits. Shows a Grateful Dead dancing bear fallback when no mood exists for a day.
- **Comprehensive Analytics Dashboard**: Toggle between Daily and Analytics views with timeframe-based statistics (week/month/year/all-time)
- **Visualizations**: Week grid, monthly calendar, yearly heatmaps showing mood completion
- **Wrapped Insights Carousel**: Spotify Wrapped-style insights with navigation (total moods, favorite mood, longest streak, etc.)

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework & Build Tools**
- **React 18** with TypeScript for type-safe component development
- **Vite** as the build tool and development server, providing fast HMR and optimized production builds
- **Wouter** for lightweight client-side routing (single main route to MoodCalendar page)

**UI Component System**
- **shadcn/ui** component library (New York style variant) built on Radix UI primitives
- **Tailwind CSS** for utility-first styling with custom design tokens
- **CSS Variables** for theming, supporting light/dark mode through HSL color values
- Component structure follows atomic design principles with reusable UI primitives in `client/src/components/ui/`

**State Management & Data Fetching**
- **TanStack Query (React Query)** for server state management, caching, and data synchronization
- Custom query client configuration with infinite stale time and disabled refetch behaviors
- Local component state using React hooks for UI interactions (dialogs, navigation)

**Design System**
- Typography: System fonts (Inter/SF Pro) with responsive sizing (text-2xl to text-4xl for headers)
- Spacing: Tailwind units (2, 4, 6, 8, 12, 16) for consistent vertical rhythm
- Breakpoints: Mobile (<768px), Tablet (768-1024px), Desktop (>1024px)
- Layout: Max-width container (672px) with centered, single-column reading experience

### Backend Architecture

**Server Framework**
- **Express.js** HTTP server with TypeScript
- Custom middleware for JSON parsing, request logging with timestamps, and body verification
- Development mode uses Vite middleware for HMR and SSR of React application
- Production mode serves pre-built static assets from `dist/public`

**API Design**
- RESTful endpoints under `/api` namespace
- Mood Routes:
  - `GET /api/moods/:date` - Retrieve mood entry for specific date (YYYY-MM-DD format)
  - `POST /api/moods` - Create new mood entry (validates against existing entries, returns 409 on conflict)
  - `PATCH /api/moods/:date` - Update existing mood entry
  - `DELETE /api/moods/:date` - Remove mood entry
- Analytics Routes:
  - `GET /api/analytics?range=week|month|year|all&date=YYYY-MM-DD&year=YYYY` - Get analytics data for specified timeframe
  - `GET /api/analytics/wrapped?year=YYYY` - Get Spotify Wrapped-style insights for a year
- Input validation using Zod schemas derived from Drizzle ORM models
- Standardized error responses with appropriate HTTP status codes

**Build Process**
- **esbuild** bundles server code with selective dependency bundling (allowlist for cold start optimization)
- Dual-mode execution: development uses `tsx` for on-the-fly TypeScript execution, production runs compiled CommonJS bundle
- Single-command build script compiles both client (Vite) and server (esbuild) assets

### Data Storage

**Database**
- **PostgreSQL** (via Neon serverless) as primary data store
- **Drizzle ORM** for type-safe database queries and schema management
- Schema-first approach with TypeScript types inferred from database schema

**Data Models**
- `users` table: id (UUID), username (unique), password (hashed)
- `moods` table: id (UUID), date (unique date field), mood (varchar 20 characters), journalEntry (text, optional)
- Schemas defined in `shared/schema.ts` for cross-environment type sharing
- Validation schemas automatically generated using `drizzle-zod`

**Migration Strategy**
- Drizzle Kit manages schema migrations in `migrations/` directory
- `db:push` script synchronizes schema changes to database without migration files

**Storage Layer Abstraction**
- `IStorage` interface defines data access contract
- `MemStorage` implementation handles in-memory user storage (development/testing)
- Mood operations execute directly against Drizzle database client
- Database connection pooling handled by Neon's serverless driver

### External Dependencies

**Database Services**
- **Neon Serverless PostgreSQL** (`@neondatabase/serverless`) - Cloud-hosted PostgreSQL with connection pooling and serverless-optimized drivers
- Connection configured via `DATABASE_URL` environment variable

**UI Component Libraries**
- **Radix UI** - Comprehensive set of unstyled, accessible primitives (dialogs, popovers, dropdowns, navigation, etc.)
- **Lucide React** - Icon library for UI elements (chevrons, calendar, trash, pencil icons)
- **date-fns** - Date manipulation and formatting (navigation between days, date display formatting)

**Form & Validation**
- **React Hook Form** (`@hookform/resolvers`) - Form state management with validation integration
- **Zod** - Runtime type validation for API inputs and form data
- **drizzle-zod** - Automatic Zod schema generation from Drizzle ORM models

**Development Tools**
- **Replit plugins** for runtime error overlay, cartographer (development mapping), and dev banner
- **PostCSS** with Tailwind CSS and Autoprefixer for CSS processing
- **TypeScript** with strict mode enabled across client, server, and shared code

**Utility Libraries**
- **clsx** and **tailwind-merge** - Conditional CSS class name composition
- **class-variance-authority** - Type-safe variant API for component styling
- **nanoid** - Unique ID generation for cache busting in development

**AI Services**
- **OpenAI via Replit AI Integrations** - Uses gpt-5.1 model for mood generation from journal entries
- No personal API key required - charges billed to Replit credits
- Environment variables: `AI_INTEGRATIONS_OPENAI_BASE_URL`, `AI_INTEGRATIONS_OPENAI_API_KEY`

## Automated Testing

### Dev-Only Test Endpoints

The application includes development-only endpoints for automated browser testing. These endpoints are **only available when `NODE_ENV !== 'production'`** and solve the bcrypt hash mismatch problem that occurs when trying to seed test users directly in the database.

**Why These Exist:**
- Direct DB seeding with precomputed bcrypt hashes fails because the app's storage layer controls salt rounds
- Hashes generated outside the app (e.g., in test fixtures) don't match what `bcrypt.compare()` expects
- These endpoints use the same code paths as real signup/login, ensuring password verification works

**Available Endpoints:**

1. **POST `/api/test/bootstrap-user`** - Creates and authenticates a test user
   ```json
   {
     "email": "test@example.com",
     "password": "TestPassword123!",
     "name": "Test User",
     "colorPreference": "cosmic"
   }
   ```
   - Creates user with proper bcrypt hashing
   - Auto-confirms email (skips email verification flow)
   - Sets session cookie (user is immediately authenticated)
   - Returns 201 with user data

2. **DELETE `/api/test/cleanup-user`** - Removes a test user by email
   ```json
   {"email": "test@example.com"}
   ```

**Testing Workflow:**
1. Call `POST /api/test/bootstrap-user` with unique test credentials (use nanoid for email uniqueness)
2. Browser is now authenticated via session cookie
3. Run your authenticated flow tests
4. Call `DELETE /api/test/cleanup-user` to clean up

**Important Notes:**
- Always generate unique emails for each test run to avoid conflicts
- These endpoints are disabled in production (guarded by NODE_ENV check)
- The session cookie set by bootstrap-user works immediately for browser navigation