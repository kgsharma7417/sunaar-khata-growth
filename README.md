# Sunaar Khata – Growth Community

A bilingual React and JavaScript prototype. All money flows are simulations. Use fictional records only. The app has no bank, UPI or real cash collection integration. See [Cloudflare setup](cloudflare/README.md) for the deployed demo.

## Run locally

Set `GROWTH_BACKEND=pages` in `.env.local` to share the deployed demo ledger at
`sunaar-khata-growth.pages.dev`. Local actions will change the shared data.
This setting takes precedence over `VITE_FIREBASE_DEMO` and requires no local
service account. Leave it blank for an isolated SQLite or Firestore demo.

Use Node 24 and npm. In the project folder run `npm ci`, copy `.env.example` to `.env.local` only if needed, set the Firebase web configuration and run `npm run dev`. Enable Google and Email/Password in your project's Firebase Authentication settings and authorize localhost.

- [Investor sign in](http://localhost:5173/#login) and [registration](http://localhost:5173/#register) require Firebase Authentication. Accounts start with zero holdings.
- [Superadmin](http://localhost:5173/#admin) requires both server-only settings `SUPERADMIN_UID` and `SUPERADMIN_EMAIL`. Use the UID from Firebase Authentication and the same verified email. Missing values disable owner access. The owner is excluded from investor counts.
- In the admin overview create the first funding round. Users can submit a simulated investment with a unique reference. Approve it in Awaiting action to issue an investment. Withdrawals require a separately recorded cash reserve. The two portals refresh on focus and every five seconds while visible outside dialogs.
- The server uses the current India date. The default SQLite database at `~/.sunaar-khata/<project-id>.sqlite` is shared across browsers on this machine. The old browser demo records and local test credentials are isolated and are never imported.
- For Firestore set `VITE_FIREBASE_DEMO=true` with server Application Default Credentials. Review and deploy the relevant Firestore rules first. Browser clients must have no direct access. This mode starts a separate ledger in `growthDemo/accounts-v2`. The single document is for small internal tests. Switching storage does not migrate existing records.
- The Vite API runs on localhost only. Static hosting alone cannot run it. Keep credentials and personal data outside the repository.

## Local Firestore setup

1. Confirm that the target database is dedicated to this demo. Publish the complete `firestore.rules` file in Firebase Console under Firestore Database → Rules. This blocks direct client access to every collection. The backend uses IAM permissions.
2. Configure Application Default Credentials for the server. Prefer a dedicated service account with only the necessary Firestore data access and Firebase Authentication user lookup permissions. Keep any local credential file outside the project and never put its contents in a `VITE_` variable.
3. In `.env.local`, set `VITE_FIREBASE_DEMO=true` and restart Vite. The local server automatically checks `~/.sunaar-khata/firebase-admin.json` when `GOOGLE_APPLICATION_CREDENTIALS` is unset. For a different location, set the path in PowerShell before starting the server.

```powershell
$env:GOOGLE_APPLICATION_CREDENTIALS = "$HOME\.sunaar-khata\firebase-admin.json"
npm run dev
```

The PowerShell variable lasts for the current terminal session. To return to the local SQLite ledger, set the flag to `false` and restart. Changes in one ledger do not sync to the other.

The API checks the authenticated identity on each request. Owner sessions require a fresh sign-in after 30 minutes, even if Firebase refreshes the ID token. Sign out on shared devices. Anyone using an unlocked admin session can see the records available to that admin.

## Demo assumptions

- INR amounts use integer paise. Simple interest uses 12% annually at 12 months, 7% annually for investor withdrawal from one month to before maturity, and 0% before one month. Eligible early shop settlement uses 12% annually.
- Estimates use calendar anniversaries, elapsed days divided by 365 before maturity, a one-year cap and nearest-paisa rounding. Interest freezes on request. These day-count and rounding conventions remain provisional.
- A shop settlement before one month and a positive funding balance under ₹2,000 await policy decisions. No exception is applied automatically.
- Admin verification, payment references, notifications and receipts are simulations. The public demo does not solicit investments. Legal, financial, privacy and operating reviews are pending.

## Checks

Run `npm run test:rules` with Firebase CLI and Java to verify that only the server can access the demo ledger. This uses a local Firestore emulator and needs no production credentials.

Run `npm test`, `npm run build` and `npm run smoke` with the development server running and Chrome installed. Run `npm run test:firebase` with Firebase CLI, Chrome and Java for isolated browser tests with the Firebase emulators. Tests cover both SQLite in memory and Firestore, new registration, access separation, payment review, withdrawal, retry, receipts and sign-in after logout.
