# Portfolio development

[Portfolio showcase](../README.md) · [Deployment guide](../deploy.md)

Use Node.js 24.12 or newer. The Firebase emulators also need Java 21 or newer. Run commands from the repository root.

## Preview the public site

In a fresh checkout without Firebase configuration, run `npm ci` and then `npm run dev`. Visit [localhost:3000](http://localhost:3000). This mode reads [the bundled records](../src/content/seed.json) and offers an email fallback for inquiries. The live site reads published records from Firebase, so its content can differ.

## Run the full demo

On Windows, double-click [run.bat](../run.bat) for the local demo. On first launch it creates a missing `.env.local` with a generated demo password, checks dependencies, starts or reuses the emulators, seeds the demo, and runs Next.js.

### Manual setup

1. Install dependencies with `npm ci`.
2. If `.env.local` does not exist, copy [the environment template](../.env.example) to `.env.local`. Set a local-only `SEED_ADMIN_PASSWORD`. Keep both emulator hosts and the `demo-sachin` project from the template.
3. In the first terminal, run `npm run emulators` and wait for Authentication and Realtime Database to start.
4. In a second terminal, run `npm run seed` followed by `npm run dev`. Seeding initializes empty emulators and preserves existing records. Seed again after restarting without an import.
5. Open [the local site](http://127.0.0.1:3000). To test the editor, use the demo email and password from your local configuration in the [local Control Room](http://127.0.0.1:3000/user/who/admin).

### Eve and chat

The [greetings](../public/audio/eve) are local audio clips. To enable generated replies, set `GROQ_API_KEY` in the ignored `.env.local` file and restart the development server. Keep this value server-only. Questions and recent replies go to Groq, so use sample questions without personal information.

## How the site works

- Next.js Server Components deliver public pages, metadata, sitemaps, and JSON-LD. Client components handle filters, dialogs, theme preferences, and forms.
- The cursor swarm assigns work to ten desktop cursors or four mobile cursors using element positions and scroll progress. GSAP coordinates the intro. A single frame loop drives cursor motion and drawing progress.
- Three.js and React Three Fiber render Eve. The [static companion](../public/images/companion.webp) provides a fallback when the scene is unavailable. Motion handles the pointer response on the hero button, inspired by [React Bits Magnet](https://reactbits.dev/animations/magnet).
- Firebase Authentication verifies sign-in. Firebase Admin issues an HttpOnly session cookie. Protected operations check the administrator UID. Realtime Database stores published records under `portfolio/content/public`, drafts under `portfolio/content/drafts`, and operations such as inquiries and audit activity under `portfolio/private`.
- Transactions keep related records together when they move. The [database rules](../database.rules.json) restrict client reads to the published branch. The server handles writes.

The cursor interaction draws inspiration from [Swarm Rebuild](https://github.com/DhvanilPatel/swarm-cursors) and [Joel Califa’s Swarm](https://github.com/califa/swarm-site). The task scheduler, physics, glyphs, and public artwork are original to this project.

## Control Room

Open `/user/who/admin` directly. Search modules with Ctrl+K or Command+K.

- **Projects** accepts summaries, case study sections, media URLs, and source links. Set publication status to Draft or Published. Use Display order and Featured to curate the home page. Generate a slug from the title or edit it before publication.
- **CTF events** records supported participation, dates, formats, and results. Create separate certificate or write-up records and select their event. Event deletion supports detaching to drafts, reassigning, or deleting related records.
- **CTF certificates** accepts a reviewed image, PDF, or both. The gallery supports zoom, keyboard navigation, and full-screen viewing. Add a verification URL if the issuer provides one. Keep professional credentials in their own collection.
- **CTF write-ups** supports draft Markdown, an editing preview, code formatting, and cited links. Check competition permissions and remove private material before publishing. Draft URLs return 404.
- **Contact inbox** searches and filters the latest 500 messages. It supports read state, stars, follow-up, archive, replied state, notes, bulk actions, and CSV export for visible or selected records. Opening a mail client leaves replied state for the administrator to set.
- **Website settings** manages SEO, section order, hidden sections, and optional anonymous aggregate analytics. Sections missing published records are omitted where applicable.
- **Résumé manager** accepts a reviewed PDF URL. The bundled public copy has its telephone number removed. Preserve the original outside the repository. Inspect new PDFs visually and check extracted text, links, embedded files, and metadata before adding them.

### Publishing and backups

Changing the bundled sample content does not update an initialized database. Review individual edits in the Control Room before publishing. For hosting configuration and launch checks, use the [deployment guide](../deploy.md).

Export published content and drafts before major edits or migrations using a trusted Firebase administrator. Treat any export containing `portfolio/private` as sensitive and store it under restricted access. Keep local assets and the rules under version control. To back up the emulators, run `npx firebase emulators:export ./tmp/emulator-backup --project demo-sachin`. Restore a demo with `npm run emulators -- --import ./tmp/emulator-backup`.

## Checks

```powershell
npm run lint
npm run typecheck
npm test
npm run build
npm run test:e2e
```

Playwright defaults to installed Chrome. Run tests only against the local demo. To include integration and database rules tests, keep the seeded emulators running and use PowerShell.

```powershell
$env:RUN_FIREBASE_TESTS = "1"
node --env-file=.env.local node_modules/@playwright/test/cli.js test --trace=off
```

Use `PLAYWRIGHT_BASE_URL` to target an existing local demo server. The tests create temporary emulator-only event, certificate-viewer, project, write-up, and contact fixtures, then remove them.
