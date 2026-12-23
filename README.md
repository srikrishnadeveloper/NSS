# NSS — National Sports School Management Application

An operations-center application for a national sports school: manage students, staff, sports, schedules, fees, attendance evidence and parent communication from one responsive web app. The interface uses a matchday operations visual system rather than the default scaffold theme.

**Live deployment:** [nss-portal.appwrite.network](https://nss-portal.appwrite.network)

## Stack

React + TypeScript + Vite, styled with Tailwind CSS and the shadcn/ui component set; stateless frontend prototype with an explicit browser continuity layer.

## Getting started

```bash
npm install
npm run dev      # dev server
npm run build    # production build
npm run lint     # eslint; currently exits clean with template fast-refresh warnings only
npx tsc --noEmit -p tsconfig.app.json  # strict TypeScript check
```

## Development

Standard local workflow — Node.js and npm required. `npm test` runs the vitest contract suite; `npm run build` produces the static production bundle.

## Operations workflow

- **Matchday access console:** role-first administrator, coach and parent entry with explicit demo-access guidance.
- **Admin command deck:** live roster, fee-collection, message-delivery and training-proof metrics above student, payment, WhatsApp and attendance ledgers.
- **Coach session lane:** check-in context, batch attendance submission and publishable activity updates in a responsive desktop/mobile control layout.
- **Parent console:** the same registered child appears with attendance, pending fees, coach details and shared activity updates.

## Demo continuity layer

The current prototype is frontend-only, so demo registrations are stored explicitly in browser `localStorage` under `nss-demo-*` keys. This makes the review workflow continuous without pretending to be a production backend. The registration form validates the full child profile, but the demo deliberately keeps only operational continuity fields (student name, parent contact, sport, group/batch and school) in browser storage; sensitive profile details such as birth date, address, body measurements, sex, nationality and school type are not added to `localStorage`. Generated parent passwords are shown once, generated with browser cryptographic randomness and stored only as salted PBKDF2-HMAC-SHA256 verifiers. Legacy plaintext credentials and previously persisted non-continuity child-profile keys are migrated away automatically. Browser continuity rows carry stable student/roll identifiers so attendance, payment and parent evidence do not merge when two children share the same display name; ambiguous legacy rows are retained but not guessed onto a child:

1. An admin registers a student and receives generated parent credentials.
2. The student appears in admin student, payment-invoice and WhatsApp-onboarding views.
3. A coach can mark that student present/absent and publish batch activity updates.
4. The parent can sign in with the generated credentials and see the same child, attendance, fee and coach-update evidence.
5. The administration Student Management surface includes **Clear demo data**, a confirmed destructive action that removes browser-created registrations, parent access, logs, attendance, shared activities and active family sign-in while preserving built-in sample records.

This is demo persistence only. Hashing the generated parent verifier reduces casual local-storage disclosure, but it does not create production identity security: a production deployment still needs authenticated server-side accounts, authorization rules, audit logging and a database.

## License

MIT
