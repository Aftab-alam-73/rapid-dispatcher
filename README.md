# Rapid Dispatch — Emergency Ambulance Booking & Dispatch System

Built for the **RED.Health SDE 1 Full Stack Take-Home Assignment** (Hyderabad city operations).

## Architecture Overview

- **Frontend (`frontend/`):** React 19 + TypeScript (strict mode) + Tailwind CSS dispatcher console with live polling (every 3s), priority-pinned booking board, status timeline modal/drawer, daily metrics header, and fleet tracker.
- **Backend (`backend/`):** Node.js + Express 5 + TypeScript (strict mode) structured with **Controller → Service → Repository → Domain Strategy** layers and dependency injection (`src/DIs/`).
- **Database (`PostgreSQL 16`):** Auto-migrates schema and seeds 12 ambulances across Hyderabad on startup, enforcing row-level locking (`FOR UPDATE SKIP LOCKED`), partial unique indexes (`one_active_booking_per_ambulance`), and full `booking_status_history` audit logs.
- **Event Queue & Worker (`ElasticMQ / AWS SQS` + Transactional Outbox):** `booking.assigned` and `booking.completed` events are persisted atomically in `outbox_events`, relayed asynchronously to an SQS-compatible queue (`ElasticMQ`), and consumed by a separate `worker` process that logs patient SMS notifications.

---

## Quick Start (One Command)

```bash
docker compose up --build
```

Once running:
- **Dispatcher Web App:** http://localhost:5173
- **Backend REST API:** http://localhost:3000/api (Health check: http://localhost:3000/health)
- **PostgreSQL:** `localhost:5433` (`rapiddispatch`, user `dispatch` / password `dispatch`)
- **SQS (ElasticMQ):** `localhost:9324`

### Running Locally Without Docker

1. **Start PostgreSQL and ElasticMQ** (or run `docker compose up postgres queue -d` from root).
2. **Backend API & Worker:**
   ```bash
   cd backend
   npm install
   npm run dev          # Terminal 1: API on port 3000 (runs migrations + Hyderabad seed automatically)
   npm run dev:worker   # Terminal 2: SQS SMS Notification Worker
   ```
3. **Frontend:**
   ```bash
   cd frontend
   npm install
   npm run dev          # Terminal 3: Vite dev server on http://localhost:5173
   ```

### Running Automated Tests

```bash
cd backend
npm test               # Unit tests (status transition matrix, ALS/BLS nearest strategy, Haversine & ETA)
npm run test:all       # Unit + PostgreSQL integration tests (concurrency, transactions, outbox, daily summary)
```

---

## Design Choices & Assignment Decisions

1. **Double-Assignment Prevention (Defense in Depth):**
   - `BookingService.assign` locks the booking row (`FOR UPDATE`), ranks free ambulances via `NearestAmbulanceStrategy` (prioritizing **ALS** over **BLS** for `critical` bookings), and claims candidates atomically with `UPDATE ... WHERE id = (SELECT ... FOR UPDATE SKIP LOCKED)`.
   - A partial unique index `one_active_booking_per_ambulance` in PostgreSQL guarantees at the storage layer that no ambulance can ever hold two active trips simultaneously.
2. **Transactional Outbox + SQS (`ElasticMQ`):**
   - Instead of dual-writing to PostgreSQL and SQS (which can lose events if SQS is momentarily unreachable), events are inserted into `outbox_events` inside the exact same DB transaction as the booking state change. `OutboxRelay` reliably publishes them to ElasticMQ (drop-in compatible with AWS SQS by clearing `SQS_ENDPOINT`), and `worker.ts` consumes them idempotently with DLQ support.
3. **ETA & Daily Summary Bonus Features Implemented:**
   - Assignment computes road-adjusted straight-line ETA (`estimateEtaMinutes`) and displays it on booking cards and SMS notifications.
   - `GET /api/bookings/summary/daily` powers live operational KPIs (total bookings today, counts per status, and average minutes from `requested` to `at_pickup`).

## Known Gaps & What I Would Improve With More Time

- **Real-Time Push (SSE / WebSockets):** Replace 3-second polling on the dispatcher board with Server-Sent Events or WebSockets for instant multi-dispatcher updates.
- **Road-Network Routing & Live GPS Telemetry:** Integrate OSRM or Google Maps Distance Matrix API for traffic-aware ETAs and stream live ambulance GPS coordinates onto an interactive Hyderabad map (Leaflet/Mapbox).
- **Authentication & Role-Based Access:** Add JWT/session authentication and audit trails identifying which dispatcher triggered each booking or status change.
