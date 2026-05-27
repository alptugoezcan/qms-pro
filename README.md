# QMS Pro — Food Quality Management System

> For detailed technical architecture and Supabase migration preparation, see: `ARCHITECTURE.md`

AI-powered, single-page, multi-company food quality operations dashboard.

CAR/CAPA · Complaint Management · Stock Tracking · Waste Analysis · Jar Breakage PPM · Responsibility Matrix · Supplier Risk · Competency Matrix · FMEA/SPC · Demo AI / API Key / Backend Proxy

---

## Credits

QMS Pro was developed collaboratively by **Alptuğ Yakup Özcan** and **İncinur Zeynep Kocabaşa**.

---

## Live Demo

Demo login credentials and roles:

```text
Operator:          operator@qmspro.demo  / operator123
Quality Specialist: quality@qmspro.demo  / demo123
Quality Manager:   manager@qmspro.demo  / mudur123
Company Admin:     company.admin@qmspro.demo / firma123
Platform Admin / System Owner: admin@qmspro.demo / admin2026
```

Demo mode allows you to explore the interface, record flows, and intelligent analysis features without an API key. To use real AI, switch to **Own API Key** mode or **Backend Proxy** mode from the Connection & API Settings section in the top bar.

Multi-company demo flow:

```text
Platform Admin:    Sees all companies, creates new companies, selects active company;
                   does not perform company-level quality operations such as closing or editing CARs.
Company Admin:     Manages only users and roles within their own company.
Quality roles:     See only quality records within their own company's workspace.
User who creates a new company: automatically becomes the Company Admin.
```

---

## Key Features

| Module | Description | AI Support |
|---|---|---|
| CAR / CAPA | FR-07 digital form, 5-Why analysis | Auto-fill + action suggestion via AI |
| Complaints | Customer records categorized as F/B/C | Professional response letter draft |
| Stock | Inbound/outbound tracking, critical alerts | Critical stock supplier email generation |
| Waste | Line and product-based chart analysis | Auto CAR suggestion when exceeding 5% |
| Jar Breakage | PPM calculation, breakage point distribution | Repeating pattern detection alert |
| Responsibility Matrix | Process owner, support role, decision authority, and review tracking | Rule-based scope/KPI view |
| Supplier Risk | Supplier score, risk level, document status, and action tracking | Highlighting risky suppliers on dashboard |
| Competency Matrix | Employee training/competency levels, assessment and renewal tracking | Making training gaps visible |
| FMEA / SPC | RPN, Cpk, process risk, and process mining readiness | Advanced analyses shown at demo level |
| AI Assistant | Free-form quality advisory panel | HACCP, ISO 9001, FSSC 22000, training |

---

## Security Status

The frontend login can no longer be bypassed with an empty email. Users can create new accounts; passwords are compared using SHA-256 hashing instead of plain text; accounts are locked for 1 minute after 5 failed attempts, and sessions expire after 4 hours.

This version includes a multi-company demo architecture: Platform Admin can create multiple companies/workspaces; Company Admin manages only the users and quality processes within their own company. CAR, complaint, stock, waste, and jar breakage records are stored under separate localStorage keys per company workspace, so different companies cannot see each other's demo data.

A role-based authorization system has been implemented: Operator can open CARs and edit their own open records; Quality Specialist can manage reviews, actions, and effectiveness checks; Quality Manager can close/cancel CARs; Company Admin manages users roles and quality operations within their own company; Platform Admin / System Owner is the top-level platform role but cannot close, cancel, reopen, or edit company-level CARs. New accounts joining an existing company start with the Operator role; the first user who creates a new company becomes the Company Admin.

Since GitHub Pages is static hosting, this account system is local/demo-level: records are stored in the user's own browser and do not automatically transfer to other devices. For real enterprise use, user authentication and data storage should be moved to Firebase Auth, Supabase Auth, or a backend + database solution.

---

## Tasks Left for Live Supabase System

The portions achievable within this zip have been added as a static demo: responsibility matrix, supplier risk records, competency matrix, dashboard scope card, and demo dataset.

For the live SaaS phase, the main tasks to be done on the Supabase side:

```text
Supabase Auth:     Real user accounts, invitations, and password reset
Supabase Database: CAR, complaint, document, supplier, competency, and audit tables
RLS:               Each company can only see its own records
Supabase Storage:  PDF/Word/photo evidence files stored as real files
Edge Functions:    Email notifications, onboarding invitations, and secure AI proxy
Immutable audit log: Non-deletable/non-modifiable operation history
```

---

## AI Modes

In this version, the AI system operates in three modes:

```text
Demo Smart Analysis  → No API key required, runs serverlessly.
Own API Key          → Uses real AI for student demos/testing.
Backend Proxy        → Recommended secure setup for real products.
```

The default mode is **Demo Smart Analysis**. In this mode, the system does not call the real API; it produces rule-based analysis based on quality records and runs on GitHub Pages.

**Own API Key** mode is for students or developers to test real OpenAI / Gemini / Claude calls. Since the API key is stored in the browser, this is not an approach suitable for public production products.

**Backend Proxy** mode is recommended for real systems. In this mode, vendor API keys are not held in the frontend. The browser only sends prompts to the backend proxy endpoint. Real keys are stored in the backend's `.env` file.

Supported providers:

```text
anthropic → Claude / Anthropic
openai    → OpenAI
gemini    → Gemini
```

The working mode and provider are selected from the Connection & API Settings section in the top bar. If the backend is on the same server, the default endpoint can remain:

```text
/api/ai
```

If the backend is on a separate server, for example:

```text
https://your-backend-address.com/api/ai
```

## Running with Local Backend

Easiest way on Windows:

```text
Double-click start_backend_windows.bat
```

On first launch it creates the `.env` file. Write your API key into `server/.env` and run it again.

To run via terminal:

```bash
cd server
cp .env.example .env
npm install
npm start
```

Then open in your browser:

```text
http://localhost:8787
```

In `.env`, you only need to write the key for the provider you'll use:

```text
ANTHROPIC_API_KEY=...
OPENAI_API_KEY=...
GEMINI_API_KEY=...
```

---

## GitHub Pages Deploy

GitHub Pages only publishes the frontend. For the AI proxy, you additionally need a Node.js-supporting environment such as Render, Railway, Fly.io, Vercel, or a VPS. This zip also includes a `render.yaml` example for Render.

Frontend deploy:

```bash
chmod +x deploy.sh
./deploy.sh
```

Then in your GitHub repository:

```text
Settings → Pages → Deploy from branch → main / root → Save
```

---

## Project Structure

```text
qms-pro/
├── index.html              # Main page, login, and application
├── css/
│   └── style.css           # Dark theme, layout, animations
├── js/
│   ├── app.js              # Small startup hook file
│   ├── core/               # State, lifecycle, auth, reset
│   ├── features/           # CAR, dashboard, stock/waste/complaints, AI actions
│   └── modules/            # Platform admin, quality modules, KPI, governance, PDF, scope modules
├── services/
│   └── aiService.js        # Demo AI, user API key mode, backend proxy, and AI output formatting
├── server/
│   ├── server.js           # Node.js AI proxy backend
│   ├── package.json
│   └── .env.example
├── components/
│   └── ui.js
├── data/
│   └── demoData.js
├── assets/
│   └── README.md
├── deploy.sh
├── start_backend_windows.bat
├── render.yaml
├── portfolio_metni.md
└── README.md
```

---

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | Vanilla HTML/CSS/JS |
| Charts | Chart.js |
| AI Proxy | Node.js + Express |
| AI Providers | Claude / OpenAI / Gemini |
| Storage | Company/workspace-based localStorage demo layer |
| Frontend Deploy | GitHub Pages |
| Backend Deploy | Render / Railway / Vercel / VPS |

---

## Portfolio Notes

This project was developed to combine food quality assurance processes with digital system logic. It demonstrates record, analysis, pattern detection, and action suggestion flows from a CAR, HACCP, ISO 9001, and FSSC 22000 perspective.

Notable design decisions:

- When the waste rate exceeds 5%, the system automatically generates a CAR suggestion.
- When 3+ records occur at the same jar breakage point, a pattern alert is triggered.
- When stock drops to a critical level, a supplier email is generated.
- The default demo AI mode runs without a server.
- If desired, real AI can be tested with a personal API key.
- For real products, API keys remain in backend environment variables.

---

## License

MIT — feel free to use, fork, and extend.

---

## Code Architecture

In this version, quality system layers that were bundled into single files have been separated out.

- `js/app.js`: Small startup hook file.
- `js/core/`: State, lifecycle, auth, and reset helpers.
- `js/features/`: CAR workflow, dashboard/export, AI actions, stock/waste/complaint modules.
- `js/modules/platformAdmin.js`: Multi-company structure, Platform Admin, Company Admin, pending setup companies.
- `js/modules/qualityScopeModules.js`: Responsibility matrix, supplier risk, and competency matrix.
- `js/modules/advancedQualityTools.js`: FMEA RPN, SPC Cpk, and process mining readiness records.
- `js/modules/qualityModules.js`: Main record flows for internal audit, quality control, document management, and training/improvement modules.
- `js/modules/platformRequests.js`: External company setup application form.
- `js/modules/kpiAnalytics.js`: KPI filters, trend charts, Pareto, and performance metrics.
- `js/modules/qualityGovernance.js`: Details, status updates, evidence/attachments, and operation history for new modules.
- `js/modules/pdfGenerator.js`: One-click PDF download layer.
- `js/modules/bootstrap.js`: Starts the application after all modules are loaded.

## AI Proxy Deploy (Render.com)

GitHub Pages only publishes the frontend. To use a real AI proxy, the `server/` folder must be run on a service such as Render, Railway, or Vercel.

Basic flow for Render:

1. Create a New Web Service on Render.com.
2. Connect your GitHub repository.
3. Set the Root Directory to `qms_pro/server` or `server` depending on your repo structure.
4. Add the required API keys in the Environment Variables section.
5. Enter the backend endpoint in the Connection & API Settings section of the frontend.

For student/demo usage, the default Demo Smart Analysis mode does not require a backend.

---

## Role & Permission Matrix

| Role | Scope | Can Do | Cannot Do |
|---|---|---|---|
| Platform Admin | Entire platform | Creates companies, assigns Company Admins, approves/closes setup requests, can delete companies | Cannot see company-level CAR/complaint/stock/waste/jar breakage/demo records |
| Company Admin | Own company | Manages users and company-level roles within their own company | Cannot manage other companies or Platform Admin settings |
| Quality Manager | Own company | Close, cancel, reopen CARs; document approval/revision processes | Cannot manage platform/company accounts |
| Quality Specialist | Own company | Conducts internal audit, quality control, root cause, action, and effectiveness check processes | Cannot manage platform |
| Operator | Own company | Opens CARs, edits their own open CAR records, adds evidence | Cannot close CARs, cannot manage quality modules |

---

## Multi-Company SaaS Simulation

This project simulates multi-company SaaS logic using localStorage before migrating to a live Supabase infrastructure.

- Each company behaves as a separate workspace.
- Company users see only quality records in their own company area.
- Platform Admin cannot see company-level quality records for privacy reasons.
- Company setup applications are received via an external form and appear in the Pending Setup section of the admin panel.
- Admin can open a company account from the application and assign the first user as Company Admin.

---

## KPI Test Notes

When testing the KPI panel with demo data, the May–June 2026 date range can be used.

Flows to check:

1. Load demo data.
2. Enter the KPI panel.
3. Set the date range to May–June 2026.
4. Test the Quality / Production / Warehouse breakdown with the department filter.
5. Check the trend chart, Pareto, average closure days, overdue action rate, and recurring nonconformance rate.

---

## QC Automatic Decision Test

Sample test for Quality Control Forms:

```text
Product/Lot: Test Lot
Parameter:   pH
Result:      4.2
Unit:        pH
Lower Limit: 3.2
Upper Limit: 3.8
```

Expected result: The system automatically suggests `Nonconforming` in the decision field. The button to create a CAR from this record becomes active.

---

## Static Panel Note

`panel-ai`, `panel-improvement`, `panel-kpi`, `panel-qc`, `panel-audit`, `panel-docs` exist as static panels in the HTML. Additionally, `platform-privacy-home` and `panel-platform` as a fallback have been added for Platform Admin. `showPanel()` now gives a warning without breaking the application when a panel cannot be found.

---

## Company Admin Login Email Draft Flow

When Platform Admin creates a new company, two separate email logics are now used:

- **QMS Pro login email**: The platform account used to log into the system.
- **Personal email**: The recipient address where the password and login credentials will be sent manually.

In this demo version, no real email is sent. When a company is created, the system prepares a mail draft containing the login credentials, and the Platform Admin can copy this draft and manually send it to the personal email. The newly created Company Admin cannot proceed to the dashboard on their first login without changing the temporary password.
