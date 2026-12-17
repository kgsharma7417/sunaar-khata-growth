# Sunaar Khata – Growth Community

A bilingual React and JavaScript prototype for internal review. All money flows are simulations. Use fictional records only. The app has no bank, UPI or real cash collection integration.

## Run locally

Use Node 22.12+ or Node 24 and npm. Run these commands in the project folder.

```powershell
npm ci
npm run dev
```

Open [the homepage](http://localhost:5173/). Select **Explore investor demo** to review fictional data. The sample user has investor access only. Test accounts created via [registration](http://localhost:5173/#register) have investor access only. Sign out via the profile menu to switch accounts. The demo starts on 18 September 2027. The local server keeps a separate sample ledger per browser profile under the ignored `.demo` folder. The verified owner can review fictional records and test email addresses for that browser. Use a test password that you don't use anywhere else.

## Superadmin access

Set the server-only `SUPERADMIN_EMAIL` in `.env.local` to a single owner email and configure the Firebase web settings. Restart Vite. Open [superadmin sign-in](http://localhost:5173/#admin) and choose Google or an existing verified Firebase email/password account. Sign out of the investor demo first or select **Switch account**. The server checks the verified email on each privileged request. No owner address means that superadmin access is disabled. Sample accounts, local email registration and an admin claim on a different account do not confer access.

## Try the main flows

1. From **Explore investor demo**, in **Funding Rounds**, record a simulated payment with a unique reference such as `TEST-9001`. Sign in as the verified owner and open **Superadmin → Payments** to confirm or reject it. Confirmation marks the simulated receipt date and rechecks the limit.
2. In **My Investments**, open the investment, print its draft certificate or request full withdrawal. Complete each stage in **Superadmin → Withdrawals**. A simulated payout requires a sufficient reserve and a new reference. Reserve balances are recorded separately.
3. To test renewal, advance the admin demo clock to a maturity date. Create a funding round with enough room, switch back to the investor, and choose renewal from the mature investment. An approved renewal issues a new ID. If the chosen round closes or loses capacity before completion, only the investor can choose a replacement round and consent to restarting review. The demo preserves the original amounts and cutoff date. This fallback is provisional.
4. **Admin overview** tracks total principal, reserves after pending requests, interest liability, upcoming maturities and open funding. Search investors by test email, name or ID. Use the other screens to review individual payment references, withdrawals, investment history and audit entries.
5. **Calculator** uses the shared proportional-month formula locally. All ledger and settlement calculations run on the server. **Reports & Audit** includes a one-year profit and loss illustration and JSON report exports in paise.
6. On **Admin overview**, use **Shop settlement** to select an eligible investment. Use **Awaiting action** or **Withdrawals** to advance each review stage. A failed payout can be retried. Only completion creates the payout, consumes the reserve and closes the original investment. Open a request for its timeline, cash and renewal split and linked receipts.
7. **Transactions** filters by reference, amount, ID, date and transaction type. The totals and CSV export in INR reflect the current filters. Reinvestments are counted separately from new deposits and cash payouts.

### Watching changes

Open the owner portal first, then open a separate tab in the same browser profile for the local investor demo. Keep the same localhost URL and port. Visible dashboards check for updates every five seconds and on focus. A change in another tab on the same origin also signals an immediate check. Forms in dialogs keep their original revision, so an outdated confirmation reloads records for another review instead of submitting twice. The demo does not combine different browser profiles. Use the shared test mode below for separate browsers.

## Demo assumptions

- INR amounts use integer paise. Simple interest uses 12% annually at 12 months, 7% annually for investor withdrawal from one month to before maturity, and 0% before one month. Eligible early shop settlement uses 12% annually.
- Estimates use calendar anniversaries, elapsed days divided by 365 before maturity, a one-year cap and nearest-paisa rounding. Interest freezes on request. These day-count and rounding conventions remain provisional.
- A shop settlement before one month and a positive funding balance under ₹2,000 await policy decisions. No exception is applied automatically.
- Admin verification, payment references, notifications and receipts are simulations. No real investor solicitation or public deployment is intended. Legal, financial, privacy and operating reviews are pending.

## Optional test services

No external configuration is required for the local demo. Copy `.env.example` to `.env.local` only if you do not have one. Restart Vite after changes.

- Firebase web configuration initializes the SDK. Analytics stays off unless `VITE_FIREBASE_ANALYTICS=true`. All VITE-prefixed values are visible to the browser.
- For Google sign-in, configure the Firebase web settings in `.env.local`, enable the Google provider in Firebase Authentication and include localhost in the authorized domains. The sign-in popup uses Firebase. The server verifies the ID token before linking a local demo profile. The local ledger stores a hashed Google UID and a generic display name. Email registration in local mode is simulated on this computer.
- To test shared Firebase mode, use a test project with Firestore, Email/Password and Google providers enabled and localhost configured. Set `VITE_FIREBASE_DEMO=true` and supply server-side Application Default Credentials outside the project. The API verifies the Firebase ID token. The same single verified owner rule applies. Review the supplied Firestore rules with existing project rules before enabling this mode. The browser needs no direct access to the ledger.
- Firestore mode uses a single transactional `growthDemo/ledger-v1` document for small tests. A scalable production ledger and independently reviewed access controls remain future work.
- The default artwork lives in `public/coins.png`. Optional Cloudinary delivery uses a cloud name and an existing public image ID. Leave both empty for local artwork. Set `VITE_COMMUNITY_URL` only for a group link intended for the demo audience.
- Keep service account files, API secrets, real identity documents and personal bank details outside the project.

## Checks

```powershell
npm test
npm run build
npm run preview
```

The Node API is mounted by Vite during development and preview on localhost. A static upload of `dist` alone cannot serve the API. With the local demo running on port 5173 and Chrome installed, run `npm run smoke` in another terminal to exercise the browser flows. The smoke test creates sample records and screenshots in the test browser's local dataset.

With Chrome, Java and Firebase CLI installed, run `npm run test:firebase` to test both storage modes against the dedicated Auth and Firestore emulators. It initializes a fresh fictional ledger for `demo-sunaar-khata`, exercises separate investor and owner accounts, and checks login, reload, payment approval, withdrawal, audit, reporting and mobile screens. The test does not use live accounts or the production database.
