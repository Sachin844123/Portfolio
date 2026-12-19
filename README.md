<h1 align="center">Sachin Singh · Cybersecurity Portfolio</h1>

<p align="center">
  <strong><a href="https://sachin-singh-security.vercel.app/">Visit the portfolio ↗</a></strong>
  &nbsp; · &nbsp; <a href="https://sachin-singh-security.vercel.app/projects">Case studies</a>
  &nbsp; · &nbsp; <a href="https://sachin-singh-security.vercel.app/ctf">CTF Arena</a>
  &nbsp; · &nbsp; <a href="https://sachin-singh-security.vercel.app/api/resume/download">Download résumé</a>
</p>

<a href="https://sachin-singh-security.vercel.app/">
  <picture>
    <source media="(prefers-color-scheme: light)" srcset="docs/screenshots/hero-light.png">
    <img width="100%" src="docs/screenshots/hero-dark.png" alt="Sachin Singh’s portfolio home page with Eve waving beside the headline Beyond the surface. Beneath the system.">
  </picture>
</a>

I’m Sachin, a B.Sc. Information Technology student focused on web application security. I build tools that help people reconstruct incidents, review suspicious messages, and decide which security findings to investigate first.

## Selected work

### [Attack Chain Autopsy Engine ↗](https://sachin-singh-security.vercel.app/projects/attack-chain-autopsy-engine)

How do you piece together an incident when the evidence is scattered across systems? This workspace connects security events in a graph. Scrub through the timeline to see when each system enters the picture and where the sequence branches.

[![The Attack Chain Autopsy Engine dashboard shows a timeline filter, an event graph and a summary of affected systems.](docs/screenshots/feature.png)](https://sachin-singh-security.vercel.app/projects/attack-chain-autopsy-engine)

*The dashboard uses simulated events. Built with Python, LangGraph, Neo4j, and React.*

| More case studies | What I worked on | Core tools |
| --- | --- | --- |
| [Echo](https://sachin-singh-security.vercel.app/projects/echo-local-first-document-memory-and-retrieval-research) | Find a document by describing what you remember about it. Indexing and search run on the user’s device. | FastAPI, SQLite FTS5, FAISS |
| [ScamShield](https://sachin-singh-security.vercel.app/projects/scamshield) | Flag signs of phishing in messages that mix Indian languages. This hackathon prototype works on the web and in Telegram. | Flask, Amazon Bedrock, Amazon Comprehend |
| [VulnScanner](https://sachin-singh-security.vercel.app/projects/vulnscanner) | Match findings to affected assets and public CVE records so reviewers can prioritize follow-up. | Flask, SQLite, NVD API, Chart.js |

## Experience and competitions

| [About me](https://sachin-singh-security.vercel.app/#about) | [CTF Arena](https://sachin-singh-security.vercel.app/ctf) |
| --- | --- |
| [![Sachin’s portrait and current areas of study](docs/screenshots/bio.png)](docs/screenshots/bio.png) | [![CTF Arena showing competition history, team results and filters](docs/screenshots/events.png)](docs/screenshots/events.png) |
| I worked as a [Web Developer Intern at Unified Mentor](https://sachin-singh-security.vercel.app/#experience). My [credentials](https://sachin-singh-security.vercel.app/#credentials) page collects my training certificates and issuer details. | My team, **Mind Twister**, placed **6th** in the University of Arizona CTF 2026 and **811th of 6,744** in Cyber Apocalypse 2026. The arena separates team placements from participation records. |

## Meet Eve

Eve is the portfolio’s interactive 3D companion. Move your pointer to catch her eye, select **Say hi to Eve** for a short greeting, or open **Ask about Sachin** and try *“What did he do at Unified Mentor?”* Her text replies draw on my published work and public résumé.

<p align="center">
  <a href="docs/screenshots/home-mobile.png"><img width="31%" src="docs/screenshots/home-mobile.png" alt="Mobile portfolio in dark mode with Eve and the chat launcher"></a>
  <a href="docs/screenshots/chat-mobile.png"><img width="31%" src="docs/screenshots/chat-mobile.png" alt="Ask Eve on mobile with questions about projects, internship and coursework"></a>
  <a href="docs/screenshots/light-mobile.png"><img width="31%" src="docs/screenshots/light-mobile.png" alt="Mobile portfolio in light mode with the greeting control"></a>
</p>

<p align="center">
  <a href="https://sachin-singh-security.vercel.app/">Try Eve on the live site</a>
  &nbsp; · &nbsp; <a href="https://sachin-singh-security.vercel.app/audio/eve/hello.wav">Hear Eve say hello</a>
</p>

## Inside the portfolio

- **Interface** — Next.js 16, React 19, TypeScript, and Tailwind CSS 4. The site pairs Geist and Geist Mono with obsidian and champagne gold.
- **Motion** — Three.js and React Three Fiber bring Eve to life. A swarm of cursors reveals sections as you scroll. Reduced motion keeps the content visible without the build sequence.
- **Chat** — The [chat panel](src/components/public/portfolio-chat.tsx) sends questions to a server route that uses Groq and a [portfolio knowledge base](src/lib/chat-knowledge.ts). The [voice greetings](src/components/public/eve-voice.tsx) play on request.
- **Publishing** — Firebase Authentication and Realtime Database power a private Control Room for drafts, published work, and inquiries. Vercel hosts the site.

<details>
<summary><strong>Run a local preview</strong></summary>

With Node.js 24.12+ and a fresh checkout, run these commands from the repository root.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Without Firebase settings, the preview uses [sample content](src/content/seed.json). The live portfolio may include newer projects.

For the full demo on Windows, install Java 21+ and double-click [run.bat](run.bat). See the [development guide](docs/DEVELOPMENT.md) for emulator setup, chat configuration, and tests.

</details>

[Development guide](docs/DEVELOPMENT.md) · [Deployment guide](deploy.md)

---

<p align="center">
  <strong>Get in touch</strong><br>
  <a href="https://sachin-singh-security.vercel.app/#contact">Contact Sachin</a>
  &nbsp; · &nbsp; <a href="https://www.linkedin.com/in/sachin-singh-5977b5306/">LinkedIn</a>
  &nbsp; · &nbsp; <a href="https://github.com/Sachin844123">GitHub</a>
</p>
