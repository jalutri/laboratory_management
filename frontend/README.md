# LIMS BMI — Laboratory Information Management System (Frontend)

Enterprise frontend application for **PT Bumi Menara Internusa** QA/QC Laboratory operations (Fish, Shrimp, and Crab processing).

## Tech Stack

- **React 18** + **TypeScript** + **Vite**
- **Tailwind CSS** + **Radix UI / shadcn/ui**
- **Lucide React** (icons)
- **Recharts** (analytics & trend charts)
- **React Router v7** (routing)
- **React Hook Form** + **Zod** (form validation)
- **Axios** (prepared RESTful API client)

## Getting Started

```bash
cd frontend
npm install
npm run dev
```

### Build for Production

```bash
npm run build
```

## Environment Variables

Configure the Laravel backend API URL in `.env`:

```env
VITE_API_BASE_URL=http://localhost:8000/api
```

## Project Structure

```
src/
├── components/     # Reusable UI & shared components (Sidebar, Header, StatusBadge, etc.)
├── contexts/       # RoleContext (demo role switching) & SidebarContext
├── data/           # Centralized mock data for seafood LIMS workflows
├── hooks/          # Custom React hooks
├── layouts/        # AppLayout shell
├── lib/            # Utility helpers (cn)
├── pages/          # Feature modules (Dashboard, Samples, Testing, Approvals, Equipment, Reports, Admin)
├── routes/         # Application route definitions
├── schemas/        # Zod validation schemas
├── services/       # Axios client, mockApi, and Laravel API service stubs
├── types/          # TypeScript interfaces
└── utils/          # Formatting and status helpers
```

## Demo Role Switching

Use the role switcher in the top header to preview navigation and actions for:
1. **Laboratory Analyst**
2. **Laboratory Supervisor**
3. **QA/QC Manager**
4. **System Administrator**

> **Note:** Frontend role switching is for demonstration only. Actual authorization must be enforced by the Laravel backend.
