# MACA ERP — BCA & BCS Departmental Paperless System

Official **Landing Screen Foundation** for the **Department of Computer Science & Applications (BCA & BCS)** at **Maulana Azad College of Arts, Science & Commerce, Aurangabad (Chhatrapati Sambhajinagar)**.

## Theme Direction

Aligned with the official college website (`https://www.maca.ac.in/`) branding assets (`Poppins` typography, official circular maroon crest logo, Dr. Rafiq Zakaria Campus photography, NAAC/UGC/Dr. BAMU institutional credentials) and the **Maroon + Warm Ivory + Heritage Gold** ERP design direction:

| Token | Hex | Usage |
|---|---|---|
| `maroon-900` | `#4A080F` | Primary crest maroon, top bar, hero scrim, footer |
| `maroon-800` | `#5E0C15` | Primary buttons, portal icon badges |
| `maroon-700` | `#7A1420` | Interactive hover accents |
| `gold` | `#C8A252` | Ticker border, heritage highlights, active focus rings |
| `ivory` | `#FAF6F1` | Primary page canvas |
| `cream` | `#F3ECE3` | Alternating editorial sections |

## Current Scope

Per project instructions, the previous prototype modules were removed (preserved safely in git history at commit `db9a3af`) so the team can rebuild cleanly against **Master Blueprint v2.0**:

- **Farnaaz** — Backend, Database (PostgreSQL 16), ASP.NET Core 8 API, Auth/RBAC, Workers, PDF/QR Engine, Exports & Deployment
- **Rumana** — Core Frontend Architecture & Hard/Complex Interactive Components (20 modules + shared plumbing)
- **Aahiya** — Landing Screen, Responsive Shell, UI Kit & Standard/Content-Driven Frontend Components (26 modules)

## Commands

```bash
npm install
npm run dev
npm run build
```
