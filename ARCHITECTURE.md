# QMS Pro Architecture

QMS Pro is a static front-end demo with localStorage-based data separation for demo users. The codebase is organized so the main entry file stays small and feature logic is grouped by responsibility.

## Main folders

- `components/`: reusable UI helpers such as panel switching, alerts and safe HTML helpers.
- `data/`: demo dataset and seed helpers.
- `services/`: AI provider/proxy configuration and AI request helpers.
- `css/`: global styling.
- `js/core/`: application state, lifecycle, auth, reset helpers and local role helpers.
- `js/features/`: business feature logic such as AI actions, stock/waste/complaints, DÖF workflow, dashboard and exports.
- `js/modules/`: larger extension modules for platform admin, quality modules, KPI analytics, governance and PDF generation.
- `server/`: optional backend proxy skeleton for AI/API calls.

## Load order

`index.html` loads shared helpers first, then core state/lifecycle/auth files, then feature files, then extension modules. `js/modules/bootstrap.js` calls `init()` only after the other scripts are loaded.

## Current data model

This demo uses `localStorage` and demo accounts. It is suitable for portfolio/demo review, not production multi-tenant use. The planned production direction is Supabase Auth + Supabase Database + RLS so each user can only access their own company records.

## Credential mail draft flow

Platform Admin can create a company workspace and assign a Company Admin with two addresses:

- QMS Pro login e-mail: generated/managed by the platform for system login.
- Personal e-mail: used only as the recipient for the prepared onboarding mail draft.

The demo does not send real e-mails. It stores credential mail drafts in `localStorage` so the Platform Admin can copy and send them manually. Newly created Company Admin accounts are marked with `mustChangePassword: true`, so the first login opens a forced password-change modal before the user can continue.

In production, this flow should move to backend-controlled invitation tokens, Supabase Auth password reset/invite flows, and a server-side mail service such as Resend or SendGrid. Temporary passwords should not be stored or exposed in frontend storage in a live system.

## Quality scope modules added in this build

The static demo now includes three additional quality-management scope modules:

- `responsibilityRecords`: responsibility matrix / RACI-style process ownership.
- `supplierRecords`: supplier risk, approval, document status, score and action status.
- `competencyRecords`: employee training and competency matrix records.

These are stored in the same company-scoped localStorage state as the other demo records. They are intentionally suitable for portfolio/demo use only.

## Supabase migration boundary

The UI and static record flows are implemented in this build. The following items are intentionally left for the Supabase phase:

- Supabase Auth invitations and first-login password-reset flow.
- Database tables for companies, members, DÖF, complaints, audit findings, documents, suppliers, competencies and immutable audit logs.
- RLS policies so each company can only access its own records.
- Supabase Storage for evidence files and document uploads.
- Edge Functions for e-mail notifications, onboarding mails and secure AI proxy calls.


## FMEA / SPC ve Process Mining hazırlığı

Statik demo sürümünde `js/modules/advancedQualityTools.js` FMEA RPN hesaplama, SPC Cpk takibi ve process mining entegrasyon durumunu localStorage üzerinde tutar. Gerçek zamanlı veri akışı, event log tablosu, değiştirilemez audit trail ve process mining çıktıları Supabase Auth + Database + RLS + Edge Functions aşamasında tamamlanacaktır.
