# My Cybersecurity Portfolio

A public portfolio for security engineering, offensive security practice, and CTF participation. The private **SS / Control Room** manages projects, qualifications, competition records, site settings, and the inquiry inbox.

## Local startup

Use Node.js 24 (24.12 or newer recommended) and a Java runtime supported by the Firebase emulator.

```powershell
npm ci
Copy-Item .env.example .env.local
npm run emulators
```

Set a local-only password in `SEED_ADMIN_PASSWORD` in `.env.local`. In a second terminal:

```powershell
npm run seed
npm run dev
```

Open [the local portfolio](http://localhost:3000) or type `http://localhost:3000/user/who/admin` to sign in with the seed email and password. The seed command initializes empty emulators and leaves existing records intact. Re-run it when restarting emulators without an import.

For a public design preview without Firebase, run `npm run dev` before creating `.env.local`. The published baseline is served from `src/content/seed.json`. The form shows the configured public email as its fallback.

## Architecture

- Next.js Server Components deliver semantic public pages, metadata, sitemaps, and JSON-LD. Client components handle filters, accessible dialogs, theme preferences, and the form.
- The Swarm Rebuild Engine discovers construction tasks from DOM attributes. It resolves dependencies, uses document geometry and observable proximity, and assigns work to ten desktop cursors or four mobile cursors. GSAP coordinates the intro and scroll velocity. A single frame loop drives cursor springs and drawing progress.
- The hero uses Three.js, React Three Fiber, and Drei to render a single network lattice. The SVG fallback is available immediately and stays visible when WebGL or motion is unavailable. Motion handles the hero button’s small pointer response, inspired by [React Bits Magnet](https://reactbits.dev/animations/magnet).
- Tailwind, shadcn-style primitives, Lucide, Geist, safe Markdown rendering, and Zod provide the shared UI and validation layers.
- Firebase Auth verifies email/password sign-in through the server. Firebase Admin issues a short-lived HttpOnly session cookie. Data changes check the allowlisted UID. RTDB stores published records under `portfolio/content/public`, drafts under `portfolio/content/drafts`, and contacts, audit activity, rate limits, and aggregate analytics under `portfolio/private`.
- Record moves and relationship changes use a transaction. The database rules let browsers read only the published branch. The server performs authenticated writes.

The cursor interaction concept was researched from [Swarm Rebuild](https://github.com/DhvanilPatel/swarm-cursors) and [Joel Califa’s Swarm](https://github.com/califa/swarm-site). The task scheduler, physics, glyphs, and public artwork are original to this project.

## Control Room

Open `/user/who/admin` directly. Search modules with Ctrl+K or Command+K.

- **Projects** accepts summaries, case study sections, media URLs, and source links. Set publication status to Draft or Published. Use Display order and Featured to curate the home page. Generate a slug from the title or edit it before publication.
- **CTF events** records supported participation, dates, formats, and results. Create separate certificate or write-up records and select their event. Event deletion supports detaching to drafts, reassigning, or deleting related records.
- **CTF certificates** accepts a reviewed image, PDF, or both. The gallery supports zoom, keyboard navigation, and full-screen viewing. Add a verification URL if the issuer provides one. Keep professional credentials in their own collection.
- **CTF write-ups** supports draft Markdown, an editing preview, code formatting, and cited links. Check competition permissions and remove private material before publishing. Draft URLs return 404.
- **Contact inbox** searches and filters the latest 500 messages. It supports read state, stars, follow-up, archive, replied state, notes, bulk actions, and CSV export for visible or selected records. Opening a mail client leaves replied state for the administrator to set.
- **Website settings** manages SEO, section order, hidden sections, and optional anonymous aggregate analytics. Sections missing published records are omitted where applicable.
- **Résumé manager** accepts a reviewed PDF URL. The bundled public copy has its telephone number removed. Preserve the original outside the repository. Inspect new PDFs visually and check extracted text, links, embedded files, and metadata before adding them.

## Firebase and Vercel

1. Enable Email/Password in Firebase Authentication and create the nominated administrator in the Firebase console. Copy that user’s UID to `ADMIN_UID`. Add authorized domains as needed for password-reset links.
2. Create Realtime Database in locked mode and deploy `database.rules.json` with `firebase deploy --only database --project YOUR_PROJECT_ID`. Verify anonymous private reads and writes are denied.
3. Configure Firebase server identity in the deployment environment with `FIREBASE_CLIENT_EMAIL` and `FIREBASE_PRIVATE_KEY`, plus `FIREBASE_PROJECT_ID`, `FIREBASE_DATABASE_URL`, and the web API key as `NEXT_PUBLIC_FIREBASE_API_KEY` or `FIREBASE_WEB_API_KEY`. Use a dedicated service identity and restrict access to its credentials. Set a random `RATE_LIMIT_SECRET` of at least 32 characters. Define the canonical HTTPS origin in `NEXT_PUBLIC_SITE_URL`.
4. The supplied project's web values are recorded locally in the ignored `.env` file. Fill in production-only values through your secret manager. Keep emulator variables out of the Vercel environment. To deliberately seed production after configuration, run `node --env-file=.env scripts/seed.mjs --production` from a trusted terminal.
5. Import the repository as a Next.js project in Vercel. Configure the production environment and use a separate Firebase configuration or a read-only public preview for Vercel previews. Set the project’s custom domain in Vercel, apply the suggested DNS records, and set the matching canonical HTTPS origin.
6. Verify the public routes, download, password reset, admin login, contact persistence, and private-data denial on the deployed domain.

The core implementation uses Authentication and Realtime Database and requires no Cloud Storage integration. Serve reviewed uploads via local assets or trusted HTTPS URLs. External platforms and traffic beyond Firebase and Vercel allowances may have separate billing. The supplied Google Analytics measurement ID is unused. The optional in-app analytics remain off until enabled.

### Backups

Export published content and drafts before major edits or migrations using a trusted Firebase administrator. Treat any export containing `portfolio/private` as sensitive and store it under restricted access. Keep local assets and the rules under version control. To back up the emulators, run `npx firebase emulators:export ./tmp/emulator-backup --project demo-sachin`. Restore a demo with `npm run emulators -- --import ./tmp/emulator-backup`.

## Checks

```powershell
npm run lint
npm run typecheck
npm test
npm run build
npm run test:e2e
```

Playwright defaults to installed Chrome. With emulators seeded and running, include integration and security-rule tests:

```powershell
$env:RUN_FIREBASE_TESTS = "1"
node --env-file=.env.local node_modules/@playwright/test/cli.js test
```

Use `PLAYWRIGHT_BASE_URL` to target an existing server. The tests create temporary emulator-only event, certificate-viewer, project, write-up, and contact fixtures, then remove them.

See [PROJECT_STATUS.md](PROJECT_STATUS.md) for actual check results and remaining production setup.

## Roll out the recruiter-facing update

The local no-Firebase preview shows the updated baseline automatically. An initialized Firebase deployment uses its existing published records instead of the bundled baseline. To bring those records up to date without replacing other live content:

- In **Website settings**, put Projects first if a custom section order is saved. Keep any other section choices unchanged.
- In **Profile**, set the headline to the new wording in `src/content/seed.json` if you want it saved in the editor.
- In **Projects**, add the verified contribution from the matching seed record to Attack Chain Autopsy Engine. The annotated demo image is already bundled.
- In **CTF events**, review the spoiler-free Null Origin solve summary against the competition rules and add it to the event when approved. Certificates stay separate.

Do not reseed production just to apply these individual edits. Preview and review the changes before deploying.
