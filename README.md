# NSS — National Sports School Management Application

A management application for a national sports school: manage students, staff, sports, and schedules from a single web app.

## Stack

Built with **Lovable** — React + TypeScript + Vite, styled with Tailwind CSS and the shadcn/ui component set.

## Getting started

```bash
npm install
npm run dev      # dev server
npm run build    # production build
```

## Development

This project was scaffolded with [Lovable](https://lovable.dev) and can be edited either in the Lovable editor or locally in any IDE. If you work locally, you need Node.js and npm installed.

## Demo continuity layer

The current prototype is frontend-only, so demo registrations are stored explicitly in browser `localStorage` under `nss-demo-*` keys. This makes the review workflow continuous without pretending to be a production backend:

1. An admin registers a student and receives generated parent credentials.
2. The student appears in admin student, payment-invoice and WhatsApp-onboarding views.
3. A coach can mark that student present/absent and publish batch activity updates.
4. The parent can sign in with the generated credentials and see the same child, attendance, fee and coach-update evidence.

This is demo persistence only. A production deployment still needs authenticated server-side accounts, authorization rules and a database.

## License

MIT
