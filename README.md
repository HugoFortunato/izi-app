# izi

A modern scheduling platform for professionals. Share your availability link, let clients book appointments, and manage everything from a clean dashboard.

<p align="center">
  <img src="./public/izi-logo.png" alt="izi" width="400" />
</p>

## What is izi?

izi is a self-service scheduling tool built for professionals (barbers, consultants, therapists, tutors, etc.) who need a simple way to manage appointments. You set your available days and time slots, share a unique link with your clients, and they book directly — no back-and-forth messaging needed.

Clients receive a WhatsApp confirmation link after booking, keeping communication simple and direct.

## Features

### For Professionals

- **Shareable scheduling link** — one unique URL clients use to book
- **Availability management** — configure which days and time slots you're available
- **Edit schedule** — add or remove time slots from your existing agenda
- **Appointments dashboard** — view, edit, and cancel upcoming appointments
- **Delete appointments by date** — bulk remove all bookings for a specific day
- **Password management** — change password from the dashboard
- **Password recovery** — forgot-password flow via email
- **Monthly plan** — Stripe Checkout, R$ 14,99/mês, 7-day trial after signup

### For Clients

- **Book via shared link** — select a day, pick a time slot, fill in contact info
- **WhatsApp confirmation** — after booking, get a pre-filled WhatsApp message link
- **No account required** — clients don't need to sign up

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 15 (App Router) |
| Language | TypeScript |
| UI | React 19, Tailwind CSS 4, Radix UI |
| Backend / Auth / DB | Supabase (PostgreSQL + Auth + SSR) |
| Payments | Stripe Checkout (test mode) |
| Date handling | date-fns |
| Notifications | Sonner (toasts) |
| Icons | Lucide React |
| Deployment | Vercel |

## Prerequisites

- [Node.js](https://nodejs.org/) 18+
- [npm](https://www.npmjs.com/)
- A [Supabase](https://supabase.com/) project

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/HugoFortunato/izi-app.git
cd izi-app
```

### 2. Install dependencies

```bash
npm install
```

### 3. Set up environment variables

Create a `.env.local` file in the project root:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
NEXT_PUBLIC_URL=http://localhost:3000
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_PRICE_ID=price_...
BILLING_TRIAL_SECONDS=2
```

You can find the Supabase values under **Settings > API**. Stripe keys come from the Dashboard in **Test mode**. Create one recurring Price of **BRL 14.99 / month** and paste the `price_...` id.

Local webhooks:

```bash
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```

Use the `whsec_...` printed by the CLI as `STRIPE_WEBHOOK_SECRET`.

### 4. Set up the database

In the Supabase SQL Editor, create the required tables:

```sql
CREATE TABLE professionals (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  available_days JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE appointments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  professional_id UUID REFERENCES professionals(id) ON DELETE CASCADE,
  client_name VARCHAR(255) NOT NULL,
  client_phone VARCHAR(50),
  date DATE NOT NULL,
  time VARCHAR(10) NOT NULL,
  reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

The `available_days` column stores a JSON object like:

```json
{
  "10/04": ["08:00", "08:40", "09:20", "10:00"],
  "11/04": ["14:00", "14:40", "15:20"],
  "14/04": ["08:00", "09:20", "10:40"]
}
```

Keys are dates in `DD/MM` format, values are arrays of available time slots.

Then run the billing SQL in [`docs/stripe/sql/billing.sql`](./docs/stripe/sql/billing.sql). It creates `subscriptions`, a 7-day trial trigger on `auth.users`, RLS (users can read their own row), and `professionals.user_id`.

### 5. Configure Supabase Auth

1. In the Supabase dashboard, go to **Authentication > URL Configuration**
2. Set **Site URL** to `http://localhost:3000`
3. Add `http://localhost:3000/auth/callback` to **Redirect URLs**

### 6. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Project Structure

```
src/
├── app/
│   ├── (auth)/                     # Auth pages (no layout nesting)
│   │   ├── signin/                 # Sign in           → /signin
│   │   ├── signup/                 # Sign up           → /signup
│   │   ├── forgot-password/        # Forgot password   → /forgot-password
│   │   ├── reset-password/         # Reset password    → /reset-password
│   │   ├── auth/callback/          # OAuth callback    → /auth/callback
│   │   └── confirm/                # Email confirm     → /confirm
│   │
│   ├── (private)/                  # Authenticated pages (shared header)
│   │   ├── dashboard/              # Main dashboard    → /dashboard
│   │   ├── availability/           # Manage time slots → /availability
│   │   ├── appointments/           # View bookings     → /appointments
│   │   └── change-password/        # Change password   → /change-password
│   │
│   ├── (schedule)/
│   │   └── schedule/[id]/          # Public booking    → /schedule/:id
│   │
│   ├── (settings)/
│   │   └── settings/               # Initial setup     → /settings
│   │
│   ├── (billing)/
│   │   ├── subscribe/              # Paywall / plan    → /subscribe
│   │   └── checkout/success/       # Post-checkout     → /checkout/success
│   │
│   ├── api/
│   │   ├── checkout/               # Create Stripe session
│   │   └── webhooks/stripe/        # Stripe webhooks
│   │
│   ├── logout/                     # Logout action
│   └── error/                      # Error page        → /error
│
├── components/
│   ├── ui/                         # Base UI (Button, Dialog, Select, etc.)
│   ├── header.tsx                  # App header with avatar and logout
│   ├── settings-form.tsx           # Availability setup form
│   ├── schedule-form.tsx           # Client booking form
│   ├── edit-schedule-dialog.tsx    # Add/remove time slots dialog
│   ├── time-slot-actions.tsx       # Per-slot edit/delete actions
│   ├── appointments-content.tsx    # Appointments list
│   └── ...                         # Other feature components
│
├── utils/supabase/                 # Supabase client (server, client, middleware)
├── types/                          # TypeScript types
├── hooks/                          # Custom React hooks
└── lib/                            # Utilities
```

## Available Scripts

```bash
npm run dev           # Start development server
npm run build         # Production build
npm run start         # Start production server
npm run lint          # Run ESLint
npm run format        # Format code with Prettier
npm run format:check  # Check formatting
```

## Deployment

The app is designed for [Vercel](https://vercel.com):

1. Connect your GitHub repository to Vercel
2. Add the environment variables (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_ID`)
3. Update the **Site URL** and **Redirect URLs** in Supabase to match your production domain
4. Deploy

See [DEPLOY.md](./DEPLOY.md) for detailed instructions.

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) for guidelines.

## License

MIT — see [LICENSE](./LICENSE).
