# VANTEX

VANTEX is a production-oriented trading platform project. The intended product includes live market access and real trading through supported, authorised provider integrations, alongside an optional demo-trading mode for customers.

## Technology foundation

- Next.js App Router + React + TypeScript
- Supabase (PostgreSQL and authentication)
- Deriv API integration planned for supported market data and trading workflows
- Responsive web interface

## Local development

1. Install Node.js 20.9 or newer.
2. Install dependencies with `npm install`.
3. Copy `.env.example` to `.env.local` and configure the required credentials.
4. Start the development server with `npm run dev`.

## Project status

This repository currently contains the application foundation and initial interface only. Authentication, KYC, funding, live market feeds, order execution, portfolio services, and administration must be implemented and tested before production trading is enabled.

Never store provider secrets in browser code or commit real credentials.
