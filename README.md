# Clipper — Barbershop Hub & Real-Time Scheduling

[![Status](https://img.shields.io/badge/status-in__development-orange.svg)]()
[![.NET Version](https://img.shields.io/badge/.NET-10.0-blue.svg)](https://dotnet.microsoft.com/)
[![React](https://img.shields.io/badge/React-19-61DAFB.svg)](https://react.dev/)

**Clipper** is a full-stack barbershop discovery and real-time scheduling ecosystem (`clipper-api` + `clipper-web`). It connects clients to nearby barbershops that match their style and preferences, while giving barbershops a neutral, curated stage to highlight their own identity and manage appointments without friction.

## 💡 Business Model & Value Proposition

Clipper operates as a **neutral discovery hub and real-time scheduling layer** for independent barbershops and studios:

- **For Clients:** Discover nearby barbershops on a live map, filter by style, location, service, and immediate availability, inspect individual barbers' schedules, and book a chair in seconds (with or without creating an account).
- **For Barbershops (Two Flexible Paths):**
  1. **Native Clipper Scheduling:** Studios without an online booking system can use Clipper's built-in B2B dashboard (`CLIPPER B2B`) to manage barbers, services, live chair timelines, QR check-in, and time blocks (`TimeBlocks`).
  2. **Open Platform Integration:** Barbershops that **already use an external online booking platform** do not need to migrate or abandon their existing workflow. They can integrate their current scheduling tool with Clipper so their shop appears on Clipper's map and showcase, and every booking made on Clipper is synchronized directly into the platform they already use.

## ✨ Key Features

- **Centralized Multi-Barbershop Hub:** Connects partner barbershops of distinct aesthetics (classic, street/surf, minimalist) under a clean, neutral discovery interface.
- **Live Map & Discovery Radar (`/radar`):** Interactive map and filterable feed to find nearby barbershops with open chairs right now.
- **Dynamic Real-Time Scheduling:** Queries and books time slots based on live availability per barber, service duration, and hygiene buffers, preventing double-bookings.
- **Frictionless Booking Flow:** Supports both authenticated users (auto-filled profile and Digital Pass with QR Code) and guest checkout.
- **B2B Studio Management (`/b2b`) & Partner Onboarding (`/para-barbearias`):** Dedicated workspace for barbershop owners to manage live benches, staff schedules, services, and `TimeBlocks`, plus clear onboarding for native or external-API integration.
- **Relational Data Modeling & RESTful API:** Structured .NET 10 backend with JWT authentication, refresh tokens, and PostgreSQL persistence.

## 🛠️ Tech Stack

### Backend (`clipper-api`)
- **Framework:** .NET 10 Web API
- **Language:** C#
- **Database:** PostgreSQL
- **ORM:** Entity Framework Core (EF Core + Npgsql)
- **API Docs:** Scalar / OpenAPI

### Frontend (`clipper-web`)
- **Framework:** React 19 + TypeScript
- **Build Tool:** Vite 8
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`) + Lucide Icons
- **Routing:** React Router v7

## 🗺️ Frontend Routes (`clipper-web`)

| Route | Purpose |
| :--- | :--- |
| `/` | Editorial landing page with live map preview, barbershop showcase, open integration overview, and style filters |
| `/radar` | Full live discovery feed and interactive urban map with filters |
| `/barbearia/:id` | Barbershop profile, multi-select services (with smart combo handling), barber selection, and live slot grid |
| `/checkout` | Fast booking confirmation with guest form or auto-filled authenticated session and Digital Pass preview |
| `/para-barbearias` | Partner advantages, studio signup guide, and external booking platform integration steps |
| `/login` & `/register` | Customer and Barbershop Owner authentication |
| `/meus-agendamentos` | Protected client dashboard with active Digital Pass QR Code, 1-click re-booking, and history |
| `/b2b` | Protected barbershop owner command center (live multi-barber timeline, team, services, and `TimeBlocks`) |

## 🗄️ Database Model Insights

The relational database focuses heavily on temporal scheduling logic:
- `Barbershops` 1 ── N `Barbers`
- `Barbershops` 1 ── N `Services`
- `Barbers` 1 ── N `Schedules/Availability` & `TimeBlocks`
- `Appointments` linking `Clients`, `Barbers`, `Barbershops`, and specific `Services`.

## 🚀 Getting Started (Local Development)

### Prerequisites
- [.NET 10 SDK](https://dotnet.microsoft.com/download)
- [Node.js 20+](https://nodejs.org/)
- [Docker](https://www.docker.com/) (or a local PostgreSQL 17+ instance)

### Setup Instructions

1. Clone the repository:
   ```bash
   git clone https://github.com/your-username/clipper.git
   cd clipper
   ```

2. Start PostgreSQL via Docker Compose:
   ```bash
   docker compose up -d
   ```

3. Apply migrations and run the API (`clipper-api`):
   ```bash
   dotnet tool restore
   dotnet ef database update --project clipper-api --startup-project clipper-api
   dotnet run --project clipper-api
   ```

4. Install dependencies and run the Frontend (`clipper-web`):
   ```bash
   cd clipper-web
   npm install
   npm run dev
   ```
