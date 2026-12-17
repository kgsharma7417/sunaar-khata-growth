# Cloudflare Pages

The [public portal](https://sunaar-khata-growth.pages.dev/) builds from the root of
`kgsharma7417/sunaar-khata-growth`. Pushes to `main` deploy automatically.
GitHub Actions requests a build using the project-specific deploy hook in the
`GROWTH_PAGES_DEPLOY_HOOK` repository secret. The workflow needs no checkout
or Cloudflare account token. Check the build result in Cloudflare Pages.
Preview deployments for other branches are disabled.

The Pages build uses Node 24, runs `node cloudflare/build.mjs` and publishes
`dist`. For a local build check, run `node --env-file=.env.local cloudflare/build.mjs`
after `npm ci`. Only Firebase web configuration belongs in `VITE_FIREBASE_*`.
Keep local environment files and service account keys out of Git.

## Account dashboard

Enable Firebase Email/Password and Google login and authorize the Pages hostname.
Set the Firebase web app variables on Pages and set `SUPERADMIN_UID` and
`SUPERADMIN_EMAIL` as server secrets. Use the verified owner's matching account.
The Pages Function verifies the Firebase ID token and account state before
applying the same ownership and ledger rules as the local Vite API.

Production requires the `nodejs_compat` compatibility flag and a D1 binding
named `GROWTH_DB`. Initialize the account tables with `cloudflare/live.sql` before deploying. The old simulation table is not read or migrated. Keep it isolated. The current Pages deployment retires /api/demo and accepts account actions only at /api/account.

## Operating the portal

1. Sign in at /#admin and review each investor in /#admin-users after verifying identity and eligibility outside the app. An account becomes visible after its first dashboard sign-in.
2. In New round enter the target and dates. Choose a reusable business UPI QR image to read its UPI ID and name locally. Fill the account holder name if absent. To enable bank transfers use the manual form with IFSC. Check entries independently. A receiving account is fixed for that round. Pause or close the round to stop new reservations.
3. A reviewed investor reserves an amount, transfers once outside the app and can enter the sending UPI ID for UPI payments or the last four digits of the sending account for bank transfers. A screenshot can be submitted alone or alongside those details. The bank account field sends only the last four digits. Crop screenshots to hide unrelated private information. Unpaid reservations hold capacity until explicitly cancelled. Check with the payer and bank before releasing a reservation. Existing holds can be reconciled after round closure.
4. In /#admin-payments compare the sender details and any screenshot against actual credits and the destination. Record the payer, amount and UTR from the bank statement. Resolve ambiguous matches directly with the payer before approving. Confirm only settled payments. Resolve disputed funds outside the portal before rejecting. The app calculates interest from confirmation.
5. Record reserves and review withdrawals. Verify the original payer’s return account independently using the original UTR. Move a request into processing before transferring outside the app. Check the statement again before retrying or completing a payout. Record the outgoing UTR and amount once. Never retry an uncertain transfer.
6. Reconcile transactions with bank records. Restrict access to exports and backups. The portal stores business payment instructions, investor information and transaction references. It never needs banking passwords, PINs or OTPs.

Payment screenshots are resized on the device, stored in separate image rows in the same transaction as submission and returned only on request to the submitting investor or the owner. The dashboard and JSON exports exclude image data. Review image retention and monitor storage as volume grows.

The D1 writer stores individual records with a revision check in one SQL statement. Polls check the revision before reading the ledger. State changes currently reconstruct the ledger in memory. Load-test for the expected volume and plan indexed, scoped reads before large-scale rollout.
