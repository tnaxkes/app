# replit.md

## Overview

This is a personal productivity and fitness tracking application built for Russian-speaking users. The app helps users set daily goals, track focus tasks, log workouts, and view progress statistics. It features a mobile-first design with a dark monochrome theme and emerald accent colors.

The application consists of three main sections:
- **Focus (Фокус)**: Daily goal setting and task tracking with streak system (no week cycles)
- **Goal Detail (/goal/:id)**: Detailed view for individual goals with notes, progress adjustment, and completion
- **Sport (Спорт)**: Workout logging with exercise tracking and progress visualization
- **Profile (Профиль)**: User statistics and progress overview

### Goal System
- Goals support bipolar progress tracking (-100% to +100%) with ±10% and ±25% adjustment buttons
- Clickable goal cards on Focus page navigate to /goal/:id detail page
- Goal detail page includes notes textarea and "Цель выполнена" (Goal completed) button
- Completed goals are hidden from Focus page but counted in Stats
- Shared GoalData type defined in `client/src/types/goals.ts`

### Guest Mode & Auth
- Users can browse all tabs (Focus/Sport/CheckIn/Stats) without registration
- Auth modal (email-only) appears only when user tries to save/modify data
- AuthContext (`client/src/contexts/AuthContext.tsx`) provides `useAuth()` hook with `requireAuth(fn)` pattern
- `requireAuth(fn)`: if authed, runs fn immediately; otherwise opens modal and runs fn after successful auth
- Auth state stored in localStorage: `auth_email`, `auth_user_id`
- API endpoint: POST `/api/register` with `{email}` body
- Auth API module: `client/src/lib/authApi.ts`
- Save buttons show small "Аккаунт" badge with Lock icon when not authenticated

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight React router)
- **State Management**: React hooks with localStorage persistence for MVP simplicity
- **Styling**: Tailwind CSS with custom CSS variables for theming
- **UI Components**: shadcn/ui component library with Radix UI primitives
- **Animations**: Framer Motion for smooth transitions and list animations
- **Build Tool**: Vite with custom plugins for Replit integration

### Backend Architecture
- **Runtime**: Node.js with Express 5
- **API Pattern**: RESTful endpoints defined in `shared/routes.ts`
- **Server**: HTTP server with Vite middleware in development, static file serving in production

### Data Storage
- **Primary Storage**: localStorage (MVP approach for data persistence without backend database)
- **Schema Definition**: Drizzle ORM with PostgreSQL schema (prepared for future database migration)
- **Custom Hooks**: Data access abstracted through React hooks (`use-tasks.ts`, `use-exercises.ts`, `use-weeks.ts`, `use-workouts.ts`)

### Project Structure
```
client/           # React frontend application
  src/
    components/   # Reusable UI components
    hooks/        # Custom React hooks for data management
    pages/        # Route-level page components
    lib/          # Utility functions and query client
server/           # Express backend
shared/           # Shared types, schemas, and route definitions
```

### Design Decisions
- **localStorage over Database**: Chosen for MVP speed; schema is Drizzle-ready for PostgreSQL migration
- **Russian Language Only**: All UI text is in Russian per user requirements
- **Mobile-First Design**: Max-width container with bottom navigation mimics native app experience
- **Shared Schema**: Types defined once in `shared/schema.ts` and used across frontend/backend

## External Dependencies

### UI Framework
- **Radix UI**: Full suite of accessible, unstyled primitives
- **shadcn/ui**: Pre-built component patterns using Radix + Tailwind
- **Lucide React**: Icon library

### Data & State
- **TanStack React Query**: Server state management (configured but localStorage used for MVP)
- **Zod**: Schema validation for API inputs
- **Drizzle ORM**: Database schema and type generation (prepared for PostgreSQL)
- **date-fns**: Date manipulation utilities

### Build & Development
- **Vite**: Frontend build tool with HMR
- **esbuild**: Server bundling for production
- **TypeScript**: Full type safety across codebase

### Database (Prepared)
- **PostgreSQL**: Target database (requires `DATABASE_URL` environment variable)
- **Drizzle Kit**: Database migration tooling via `npm run db:push`
- **connect-pg-simple**: Session storage (when auth is needed)