# Sunaar Khata – Growth Community

A bilingual React and JavaScript prototype for internal review. All money flows are simulations. Use fictional records only. The app has no bank, UPI or real cash collection integration.

## Run locally

Use Node 22.12+ or Node 24 and npm. Run these commands in the project folder.

```powershell
npm ci
npm run dev
```

Open [the homepage](http://localhost:5173/). Select **Explore investor demo** or **Admin demo** to review fictional data. The sample user can switch between both roles. Test accounts created via [registration](http://localhost:5173/#register) have investor access only. Sign out via the profile menu to switch accounts. The demo starts on 18 September 2027. The local server keeps a separate sample ledger per browser profile under the ignored `.demo` folder. Demo admins in that browser can see fictional records and test email addresses. Use a test password that you don't use anywhere else.

## Try the main flows

1. From **Explore investor demo**, in **Funding Rounds**, record a simulated payment with a unique reference such as `TEST-9001`. Switch to **Admin Panel → Payments** to confirm or reject it. Confirmation marks the simulated receipt date and rechecks the limit.
2. In **My Investments**, open the investment, print its draft certificate or request full withdrawal. Complete each stage in **Admin Panel → Withdrawals**. A simulated payout requires a sufficient reserve and a new reference. Reserve balances are recorded separately.
3. To test renewal, advance the admin demo clock to a maturity date. Create a funding round with enough room, switch back to the investor, and choose renewal from the mature investment. An approved renewal issues a new ID. If capacity changes while a renewal is pending, completion is blocked pending manual policy review.
4. **Admin overview** tracks total principal, reserves after pending requests, interest liability, upcoming maturities and open funding. Search investors by test email, name or ID. Use the other screens to review individual payment references, withdrawals, investment history and audit entries.
5. **Calculator** uses proportional months to reproduce the example amounts. **Reports & Audit** includes a one-year profit and loss illustration and JSON report exports in paise.

## Demo assumptions

- INR amounts use integer paise. Simple interest uses 12% annually at 12 months, 7% annually for investor withdrawal from one month to before maturity, and 0% before one month. Eligible early shop settlement uses 12% annually.
- Estimates use calendar anniversaries, elapsed days divided by 365 before maturity, a one-year cap and nearest-paisa rounding. Interest freezes on request. These day-count and rounding conventions remain provisional.
- A shop settlement before one month and a positive funding balance under ₹2,000 await policy decisions. No exception is applied automatically.
- Admin verification, payment references, notifications and receipts are simulations. No real investor solicitation or public deployment is intended. Legal, financial, privacy and operating reviews are pending.

## Optional test services

No external configuration is required for the local demo. Copy `.env.example` to `.env.local` only if you do not have one. Restart Vite after changes.

- Firebase web configuration initializes the SDK. Analytics stays off unless `VITE_FIREBASE_ANALYTICS=true`. All VITE-prefixed values are visible to the browser.
- For Google sign-in, configure the Firebase web settings in `.env.local`, enable the Google provider in Firebase Authentication and include localhost in the authorized domains. The sign-in popup uses Firebase. The server verifies the ID token before linking a local demo profile. The local ledger stores a hashed Google UID and a generic display name. Email registration in local mode is simulated on this computer.
- To test shared Firebase mode, use a test project with Firestore, Email/Password and Google providers enabled and localhost configured. Set `VITE_FIREBASE_DEMO=true` and supply server-side Application Default Credentials outside the project. The API verifies the Firebase ID token. Only test users with the boolean `admin` custom claim can use the admin panel. Review the supplied Firestore rules with existing project rules before enabling this mode. The browser needs no direct access to the ledger.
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
