# Project status

## Implemented

- Next.js public routes, monochromatic themes, responsive navigation, project and CTF detail pages, accessible media viewer, and sanitized résumé.
- DOM-driven cursor swarm and lazy WebGL terrain with SVG fallback.
- Firebase Auth sessions, RTDB publication and drafts, Control Room editors, contact inbox, and optional aggregate analytics.
- Unit tests, Playwright browser tests, and local Firebase rules and integration tests.

## Deployment inputs

The supplied Firebase web configuration and Realtime Database URL are stored locally in `.env`. Production still needs a trusted Firebase service identity, administrator UID, rate-limit secret, and canonical deployment URL. No cloud writes or deployment were made.

The CTF event, competition certificate, write-up, and platform-profile collections start empty. The attached résumé verifies participation in aggregate but does not establish named events, ranks, or platform usernames. The professional Hackviser CORE credential is supported by its issuer certificate.

## Locked versions

| Area         | Versions                                               |
| ------------ | ------------------------------------------------------ |
| Application  | Next.js 16.4.6, React 19.3.1, TypeScript 5.9.3         |
| UI           | Tailwind CSS 4.3.5, Lucide 1.82.0, Zod 4.6.7           |
| Motion       | GSAP 3.15.1, Motion 14.14.0                            |
| WebGL        | Three.js 0.186.1, React Three Fiber 9.8.2, Drei 10.7.9 |
| Backend      | Firebase Admin 14.5.1, Firebase CLI 15.37.0            |
| Verification | Playwright 1.65.1, Node.js test runner                 |

## Design and research

Used the Sites local workflow, Frontend Design, UI UX Pro Max, shadcn, Vercel React Best Practices, and PDF skills. Context7 was unavailable in this session. Official framework and Firebase documentation supplied the API references. The desktop MCP supplied the PDF runtime inventory, and the GitHub connector verified the repository and permissions.

## Verification

- Production build, strict type checking, ESLint with zero warnings, and formatting checks passed.
- All six unit tests and all five Playwright tests passed. The browser suite exercised Firebase security rules, administrator sign-in, contact persistence and inbox access, project and write-up visibility, multiple certificates per event, and related-record archival.
- Reviewed desktop and mobile dark/light views, the swarm introduction and scrolled state, a project detail page, CTF Arena, administrator sign-in, the dashboard, and the project editor in Chrome.
- Confirmed the SVG topology fallback with WebGL disabled. The homepage stayed within the viewport at 360, 390, 768, 1024, 1440, 1920, and 2560 px.
- In four unthrottled loopback measurements from the production build, the 1440 px and 390 px homepage views returned HTTP 200 with no horizontal overflow or browser page errors. Time to first byte was 48–154 ms and DOMContentLoaded was 107–658 ms. Encoded HTML was about 16 KB. These timings are for local HTML navigation.
- Visually reviewed the public résumé and verified the redaction in text, links, metadata, embedded files, and decoded PDF objects.
- The runtime dependency audit reported zero advisories. The full dependency audit reported 14 moderate advisories in development tooling and zero high or critical advisories.

## Operating limits

Certificate and project media use reviewed local assets or trusted HTTPS URLs. A published asset URL remains accessible independently of the CMS record that references it. The inbox view and CSV export cover the latest 500 inquiries. The server sign-in flow uses Firebase email/password authentication.
