# Booking App

An appointment scheduling app (Calendly-style) built with Next.js, Express, and PostgreSQL.

> Work in progress.

## Tech stack

- **Web:** Next.js, TypeScript, Tailwind CSS
- **API:** Node.js, Express, TypeScript
- **Database:** PostgreSQL, Prisma
- **Tooling:** pnpm workspaces, ESLint, Prettier

## Getting started

Requirements: Node.js 20+ and pnpm.

    pnpm install
    pnpm dev

- Web: http://localhost:3000
- API: http://localhost:4000/health

`pnpm test` needs Docker running (it uses a separate `booking_app_test` database).
