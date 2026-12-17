# Cloudflare Pages

The [public demo](https://sunaar-khata-growth.pages.dev/) builds from the root of
`kgsharma7417/sunaar-khata-growth`. Pushes to `main` deploy automatically.
GitHub Actions requests a build using the project-specific deploy hook in the
`GROWTH_PAGES_DEPLOY_HOOK` repository secret. The workflow needs no checkout
or Cloudflare account token. Check the build result in Cloudflare Pages.
Preview deployments for other branches are disabled.

The Pages build uses Node 24, runs `node cloudflare/build.mjs` and publishes
`dist`. For a local build check, run `node --env-file=.env.local cloudflare/build.mjs`
after `npm ci`. Only Firebase web configuration belongs in `VITE_FIREBASE_*`.
Keep local environment files and service account keys out of Git.

## Demo dashboard

Enable Firebase Email/Password and Google login and authorize the Pages hostname.
Set the Firebase web app variables on Pages and set `SUPERADMIN_UID` and
`SUPERADMIN_EMAIL` as server secrets. Use the verified owner's matching account.
The Pages Function verifies the Firebase ID token and account state before
applying the same ownership and ledger rules as the local Vite API.

Production requires the `nodejs_compat` compatibility flag and a D1 binding
named `GROWTH_DB`. Initialize a new database once using `cloudflare/schema.sql`.
The D1 simulation uses one ledger row with conditional writes. This is for
small tests with fictional data. It does not sync to Firestore or local SQLite.

Sign in at `/#admin`, create a funding round and review simulated submissions.
Record a simulated cash reserve before completing withdrawals. Investors use
`/#register` or `/#login`. No actual deposits, transfers or payouts are processed.
