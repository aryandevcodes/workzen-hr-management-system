# WorkZen HRMS

**WorkZen** is a full-stack **Human Resource Management System (HRMS)** built with **Java 21, Spring Boot 3.5, Spring AI, PostgreSQL (`pgvector`), React 18, TypeScript, and Tailwind CSS** featuring a modern **glassmorphism UI**, **4-role RBAC**, Indian payroll & TDS computation, and an **RBAC-scoped HR Policy AI Assistant (RAG)**.

> Finalist — **IIT Gandhinagar × Odoo Hackathon 2025**

---

## Screenshots

| Login (Aurora Glassmorphism) | Dashboard |
| :---: | :---: |
| ![WorkZen Login](docs/screenshots/login.png) | ![WorkZen Dashboard](docs/screenshots/dashboard.png) |

| Policy AI Assistant (RBAC-Scoped RAG) | Payroll Management |
| :---: | :---: |
| ![WorkZen Policy AI](docs/screenshots/policy-ai.png) | ![WorkZen Payroll](docs/screenshots/payroll.png) |

---

## Key Features

- **Glassmorphic SaaS Interface:** Frosted-glass cards, translucent top bar, dark gradient glass sidebar, ambient aurora login canvas, and responsive layouts with **zero console noise** and form validation via `react-hook-form` + `zod`.
- **RBAC-Scoped HR Policy AI (Spring AI RAG):**
  - Upload PDF policies (`ADMIN` / `HR_MANAGER`) extracted via **Apache PDFBox** and chunked at word/newline boundaries (`TextChunker`).
  - 768-dimension embeddings generated via **Google Gemini (`gemini-embedding-001`)** and stored in **Supabase PostgreSQL `pgvector`**.
  - Strict role-filtered retrieval (`allowedRole in ['ALL', role]`; `ADMIN` sees all) so restricted documents never leak to unauthorized roles in either the UI or vector search.
  - Grounded LLM answers rendered with an XSS-safe formatter supporting headings, bullet lists, inline code, and styled Markdown tables.
- **Role-Based Access Control (4 Roles):** `ADMIN`, `HR_MANAGER`, `PAYROLL_OFFICER`, and `EMPLOYEE`, enforced across JWT authentication, Spring Security endpoints, and sidebar navigation.
- **Workforce & Operations:** Employee onboarding, attendance check-in/check-out with live header status indicator, leave approvals (`leave_year` schema-safe balances), performance reviews, and reporting.
- **Indian Payroll & TDS Engine:** Configurable salary components (Basic, HRA, allowances, PF), tax-slab TDS calculations, payrun generation, CSV export, and client-side PDF payslips.
- **13 Relational JPA Entities** including `HrPolicyDocument` for RAG policy metadata.

---

## Tech Stack

- **Backend:** Java 21, Spring Boot 3.5.7, Spring Security 6 (JWT), Spring Data JPA / Hibernate, Spring AI 1.0.0 (`pgvector` + OpenAI-compatible chat via Groq), Apache PDFBox 3.0.4, Maven
- **Database:** PostgreSQL 15+ / Supabase with `pgvector` (H2 used strictly for `test` scope)
- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui, TanStack Query, React Hook Form, Zod, Axios
- **Testing:** JUnit 5, Mockito (`./mvnw test` — 11 tests passing)

---

## Project Structure

```text
workzen-hr-management-system/
├── src/main/java/com/workzen/
│   ├── ai/                  # Spring AI RAG (controllers, services, GeminiEmbeddingModel, TextChunker)
│   ├── config/              # SecurityConfig (env-driven CORS), DataInitializer (!test profile)
│   ├── controller/          # REST controllers (auth, employees, attendance, leave, payroll, reviews)
│   ├── entity/              # 13 JPA entities (incl. HrPolicyDocument)
│   ├── repository/          # Spring Data JPA repositories
│   └── service/             # Business logic & NoOpEmailService fallback
├── src/test/                # Unit & context tests (TDS, TextChunker, Spring Boot context)
├── HRMS_Frontend/           # React + TypeScript + Glassmorphism Vite frontend
│   └── src/
│       ├── components/      # Layout (Sidebar, Header), shadcn/ui cards, dialogs
│       ├── contexts/        # AuthContext (JWT & role helpers)
│       ├── lib/             # API wrappers & PDF payslip generator
│       └── pages/           # Dashboard, Employees, Attendance, Leave, Payroll, PolicyAssistant, etc.
├── docs/
│   ├── screenshots/         # UI screenshots embedded in README
│   ├── workzen_hrms ER-Diagram.png
│   └── *.pdf                # Sample HR policy PDFs for RAG testing
└── .env.example             # Environment variable template (never commit .env)
```

---

## Quick Start

### 1. Prerequisites
- Java 21 (JDK)
- Node.js 18+ and npm
- PostgreSQL 15+ with `pgvector` (e.g., Supabase)

### 2. Configure Environment Variables
Copy `.env.example` to `.env` (gitignored) and provide your values:

```env
DB_URL=jdbc:postgresql://<host>:5432/postgres?sslmode=require
DB_USERNAME=postgres
DB_PASSWORD=<your-db-password>
JWT_SECRET=<base64-512-bit-secret>
APP_CORS_ORIGINS=http://localhost:8080,http://localhost:5173,http://localhost:3000

# Spring AI Policy RAG
AI_ENABLED=true
PGVECTOR_INIT_SCHEMA=true
OPENAI_BASE_URL=https://api.groq.com/openai
OPENAI_API_KEY=<your-groq-api-key>
CHAT_MODEL=openai/gpt-oss-120b
GEMINI_API_KEY=<your-gemini-api-key>
```

### 3. Run the Backend (`:8081`)
```powershell
./mvnw spring-boot:run
```

### 4. Run the Frontend (`:8080`)
```powershell
cd HRMS_Frontend
npm install
npm run dev
```

Open `http://localhost:8080` in your browser. Set `VITE_API_BASE_URL` in `HRMS_Frontend/.env` if your backend runs on a different host/port (defaults to `http://localhost:8081/api`).

### 5. Build & Test
```powershell
# Backend tests (uses isolated H2 test profile)
./mvnw test

# Frontend production build
cd HRMS_Frontend
npm run build
```

---

## Key API Summary

- **Auth:** `POST /api/auth/login`, `POST /api/auth/change-password`
- **Employees:** `GET /api/employees`, `GET /api/employees/{id}`, `GET /api/employees/statistics`
- **Attendance:** `POST /api/attendance/check-in`, `PATCH /api/attendance/check-out`, `GET /api/attendance/today/all`
- **Leave:** `GET /api/leave-applications`, `POST /api/leave-applications`, `PATCH /api/leave-applications/{id}/approve|reject`
- **Payroll:** Payrun generation, salary components, CSV export
- **HR Policy AI (RAG):**
  - `POST /api/ai/policies/ingest` (`ADMIN`, `HR_MANAGER`) — upload & index PDF with role scope (`ALL`, `ADMIN`, `HR_MANAGER`, `PAYROLL_OFFICER`, `EMPLOYEE`)
  - `GET /api/ai/policies` — list policies visible to the caller's role
  - `GET /api/ai/ask?query=...` — ask grounded policy questions scoped to the caller's role

---

## Architecture & ER Diagram

![WorkZen HRMS ER Diagram](docs/workzen_hrms%20ER-Diagram.png)

---

## Security Notes

- All secrets (`DB_PASSWORD`, `JWT_SECRET`, API keys, mail credentials) are externalized via environment variables and excluded via `.gitignore`.
- Plaintext password logging has been removed from `EmployeeService` and `AuthController`.
- Debug `EmailTestController` is gated to the `dev` profile.
- Frontend contains zero `console.*` debug output.
