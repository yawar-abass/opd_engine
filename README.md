# OPD Elastic Token Allocation Engine 🏥

**Intelligent Healthcare Resource Management System**

---

## Project Overview 📌

This project is a production-grade Elastic Token Allocation Engine designed for modern hospital Outpatient Departments (OPD). Unlike static FIFO (First-In-First-Out) systems, this engine treats time as a dynamic resource, adjusting patient schedules in real-time based on clinical urgency, doctor velocity, and emergency disruptions.

---

## Core Engine Logic — The "Elastic" Algorithm ⚙️

The heart of the system is a dynamic re-segmentation algorithm that continuously re-calculates token start times when the queue or clinician state changes.

### Prioritization Matrix

| Tier | Source         | Logic                                                                                                                 |
| ---- | -------------- | --------------------------------------------------------------------------------------------------------------------- |
| P0   | Emergency      | **Bypass**: Inserted at the immediate head of the current queue. Triggers a "Ripple Shift" for all subsequent tokens. |
| P1   | Paid Priority  | **Elastic Capacity**: Allowed to exceed standard slot capacity by compressing time allocated to lower-tier tokens.    |
| P2   | Online Booking | **Anchor Tokens**: Fixed into slots to ensure appointment reliability.                                                |
| P3   | Follow-up      | **Gap Fillers**: Shorter estimated durations, used to optimize doctor downtime.                                       |
| P4   | Walk-in        | **Standard**: Strictly enforced by hourly hard limits.                                                                |

### Time Compression & Expansion

- **Overrun Ripple:** If a doctor exceeds the average consult minutes for a patient, the engine computes a Delay Delta and re-calculates `est_start_time` for the remaining queue.
- **Elastic Slot:** When a Paid Priority patient is added to a full slot, the engine reduces gaps between existing tokens by a calculated factor so the session finishes on time.

---

## Technical Stack 🛠️

- **Backend:** FastAPI (high-performance async Python)
- **ORM:** SQLAlchemy with SQLite (relational integrity and complex token links)
- **Frontend:** Next.js 14 (App Router), Tailwind CSS, shadcn UI
- **Real-time:** Voice Synthesis API for automated patient calling

---

## API Design & Data Schema 📡

### Data Models

- **Doctor:** id, name, specialty, avg_consult_minutes
- **DoctorSchedule:** links doctors to 1-hour windows with `slot_capacity`
- **Token:** central entity tracking `est_start_time`, `source`, and status (`WAITING`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`)

### Key Endpoints

| Method | Endpoint                   | Purpose                                                         |
| ------ | -------------------------- | --------------------------------------------------------------- |
| POST   | `/tokens/book`             | Validates capacity and generates an elastic token               |
| POST   | `/emergency`               | Injects an emergency patient and triggers a queue rebalance     |
| POST   | `/tokens/{id}/complete`    | Finalizes a visit and computes any "overrun" delays             |
| GET    | `/dashboard/public-status` | Optimized endpoint for TV/public displays with real-time arrays |

---

## Simulation — A Day in the Life 🧪

The system was simulated across three departments: Cardiology, Pediatrics, and Orthopedics.

- **Morning Rush:** 9:00 AM slots filled via Online/Walk-ins (hard limits enforced).
- **Emergency:** At 9:20 AM, an emergency in Cardiology injected and all 9:00 AM tokens were shifted forward by ~15 minutes.
- **Overrun:** Pediatrics doctor took 25 minutes for a 15-minute patient; dashboard detected the overrun and notified waiting patients of a 10-minute delay.
- **No-show:** A walk-in cancelled; the gap closed immediately and the next patient was pulled 15 minutes earlier.

---

## Practical Reasoning & Trade-offs 🚀

- **Polling vs WebSockets:** Chose 5s polling for the frontend to reduce server overhead in a small-scale hospital environment (< 20 doctors) while keeping a near-real-time feel.
- **Unique Constraints:** Enforced phone uniqueness on patients using a "get-or-create" pattern to prevent duplicate records.
- **Speech Synthesis:** Implemented client-side voice calling to avoid expensive audio streaming hardware and to leverage the user's local audio system.

---

## Project Structure 📂

```text
backend/
├── main.py         # API routes & logic
├── models.py       # SQLAlchemy database schema
├── schemas.py      # Pydantic data validation
├── engine.py       # Rebalance & overrun algorithm
└── seed.py         # Simulation data (3 doctors, full day)

frontend/
├── app/
│  ├── doctor/      # Doctor's station
│  ├── reception/   # Booking portal
│  └── status/      # Public dashboard
```

---

## 🚀 Setup & Execution Guide

### 1. Prerequisites

- **Python 3.10+**
- **Node.js 18+**
- **pnpm** (Recommended) or **npm**

### 2. Backend Setup (FastAPI)

```bash
cd backend

uv sync

uv run alembic upgrade head  # Apply migrations

uv run python -m app.seed  # Seed simulation data

uv run fastapi dev

```

### 3. Frontend Setup (Next.js)

```bash
cd frontend
pnpm install  # or npm install
pnpm dev      # or npm run dev
```

## Conclusion 🏁

This engine addresses the core hospital scheduling problem: static scheduling in a dynamic environment. By combining hard capacity limits with elastic time recalculation, it reduces patient anxiety and optimizes clinician throughput.

### 🖼️ System Preview

#### Home Page

![Public Status Board](./docs/img/home.png)

#### Doctor's Station

![Doctor Dashboard](./docs/img/doctor.png)
![Doctor Dashboard](./docs/img/doctor2.png)

#### Reception & Booking

![Reception Portal](./docs/img/reception.png)
