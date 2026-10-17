# SynchroGov — Autonomous Civic Reliability Platform
> **Hackathon Operations Center & Tamper-Evident Civic Workflow System**  
> *Zero Cloud Subscriptions (₹0 Budget) // Air-Gapped Local Stack // Deterministic SLA Engine // Cryptographic Audit Ledger*

---

## 1. System Overview

SynchroGov is an autonomous civic reliability platform designed to eliminate statutory SLA breaches across mission-critical citizen service workflows (e.g. Income Certificates, Senior Citizen Pensions, Trade Licences, Land Mutations).

Built on a **₹0 cloud budget**, SynchroGov runs completely on a local stack:
- **Frontend**: React 19 + Craco + Tailwind CSS (SynchroGov Command dark-first design system)
- **Backend**: FastAPI (Python 3.14 / 3.11+) + Pydantic v2 schemas
- **Storage**: SQLite 3 configured with Write-Ahead Logging (`WAL`), `synchronous=NORMAL`, and foreign key enforcement
- **Security**: Sequential SHA-256 cryptographic audit chaining with genesis verification
- **Zero PII**: 100% synthetic civic records with deterministic risk evaluations

---

## 2. Platform Modules

1. **Operations Overview Dashboard**: Real-time KPI telemetry, department capacity limits, active bottleneck flags, and SLA risk distributions.
2. **Applications Registry**: Paginated, filterable civic dossier table with statutory timeline inspection and priority expedite actions.
3. **SLA Risk Intelligence Deep Dive**: Stage dwell bottleneck detection, penalty factor explainability, and automated self-healing recommendations.
4. **Citizen Tracking Portal**: Citizen-facing milestone tracking with statutory SLA deadlines, progress bars, and verifiable cryptographic SHA-256 seals.
5. **System Health & Fault Injection Terminal**: Microservice latency telemetry, SQLite WAL checkpoint monitor, and safe synthetic fault injection harness with automated recovery tracking.
6. **Governance & Tamper-Evident Audit Ledger**: Sequential SHA-256 hash-chained immutable audit log, on-demand cryptographic integrity verifier, and honest RBAC persona mapping.

---

## 3. Environment Prerequisites

- **macOS / Linux / Windows WSL**
- **Python 3.11+** (Tested on Python 3.14.2)
- **Node.js 18+** & **npm 9+**
- **SQLite 3** (Included standard with Python)

---

## 4. Quickstart & Clean-Start Procedure

### A. Backend Setup & Verification

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Create virtual environment and install dependencies:
   ```bash
   python3 -m venv .venv
   source .venv/bin/activate
   pip install -r requirements.txt
   ```

3. Run automated backend test suite (59 test cases):
   ```bash
   pytest tests
   ```

4. Database Synthetic Seeding (Safe & Idempotent):
   > **Note**: Database already includes 3,142 synthetic applications and 1,420+ audit events. Running the seed script without `--force` is completely safe and will not duplicate existing records.
   ```bash
   PYTHONPATH=. .venv/bin/python app/services/seed_synthetic.py
   ```

5. Launch FastAPI REST API server (Port 8000):
   ```bash
   .venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000
   ```
   API Documentation & Swagger UI available at: `http://127.0.0.1:8000/docs`

---

### B. Frontend Setup & Verification

1. In a new terminal, navigate to the frontend directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Run automated frontend test suite (7 suites, 66 tests):
   ```bash
   npm test -- --watchAll=false
   ```

4. Validate production bundle compilation:
   ```bash
   npm run build
   ```

5. Launch React development command center (Port 3000):
   ```bash
   npm start
   ```
   Opens browser at: `http://localhost:3000`

---

## 5. Architectural & Governance Disclosures

- **Simulated Role View**: The hackathon evaluation environment operates with open endpoints (zero bearer tokens required) for rapid local demonstration. In production deployment, persona boundaries are enforced via API Gateway zero-trust token exchange.
- **Synthetic Demonstration Records**: All 3,142 applications and 1,420+ audit logs are synthetic; zero citizen personally identifiable information (PII) is collected or stored.
- **Hardware Telemetry Profile**: Host metrics reflect the local execution environment (Apple M4 Silicon profile) combined with deterministic simulated workload pools.
- **Self-Healing MTTR**: Recovery estimates (~8.4s MTTR) are benchmarked heuristics derived from container and thread recycling loops.
