# Portfolio engineering guide

- Use the Next.js App Router with strict TypeScript. Render public content in Server Components and put pointer, dialog, and form behavior in small Client Components.
- Keep Firebase Admin and authorization server-only. Every protected page and mutation must verify the session cookie and administrator UID. Reject cross-origin mutations, bound request bodies, and validate each collection before saving.
- Keep published records, drafts, and private operations separate. Use atomic writes for publication and event associations. Preserve record IDs, unique slugs, and optimistic revision checks.
- Never put a private résumé, phone number, API credentials, or unreviewed certificates in public assets. Use approved HTTPS media or reviewed local files. Treat CTF participation, completion, placement, and professional credentials as distinct facts.
- Use monochromatic design tokens, Geist and Geist Mono, a 12-column hero, editorial layouts, and visible keyboard focus. Reserve colored states for genuine feedback.
- Register swarm targets on semantic DOM elements. The overlay is decorative, pointer-transparent, and skipped for reduced motion. It follows user scroll, reveals focused content, and removes observers and animation frames when it ends.
- Keep WebGL optional and lazy. Supply the SVG topology, respect reduced motion, and suspend the scene when offscreen or hidden.
- Run lint, strict type checking, unit tests, Playwright, emulator rules tests, and a production build for changes that affect their surfaces. Use only demo Firebase projects for tests.
