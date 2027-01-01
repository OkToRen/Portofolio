// ---------------------------------------------------------------------------
// Project data + documentation
// ---------------------------------------------------------------------------
// Single source of truth for the /projects listing, the /projects/[slug]
// documentation pages, and the "Selected Projects" preview on the home page.
// ---------------------------------------------------------------------------

export interface ProjectLink {
  label: string;
  href: string;
}

export interface DocSection {
  heading: string;
  /** Rendered as paragraphs, in order. */
  paragraphs?: string[];
  /** Rendered as a bulleted list under the paragraphs. */
  bullets?: string[];
}

export interface Project {
  slug: string;
  name: string;
  /** One-line hook shown on cards and at the top of the detail page. */
  tagline: string;
  /** The hardest problem and how it was solved. Home page and detail page. */
  hard?: string;
  /** Longer intro paragraph on the detail page. */
  summary: string;
  year: string;
  role: string;
  status: 'Live' | 'In Development' | 'Completed' | 'Maintained' | 'Archived';
  /** Featured projects are highlighted first and shown on the home page. */
  featured?: boolean;
  /** Tech stack tags. */
  tech: string[];
  /** Quick-glance bullet points shown near the top of the detail page. */
  highlights: string[];
  /** External links (repo, live site, landing page). */
  links: ProjectLink[];
  /** Optional screenshot gallery shown on the detail page. */
  images?: { src: string; alt: string }[];
  /** Full write-up, rendered section by section. */
  documentation: DocSection[];
}

export const projects: Project[] = [
  {
    slug: 'homelab',
    name: 'Homelab',
    tagline: 'One Ubuntu server runs my web apps, APIs, bots, databases and game servers.',
    hard: 'Visitors reach my apps, but my home network accepts no incoming connections. Each app connects outwards to Cloudflare instead, and every deployment carries its Git commit, so I know exactly what is running.',
    summary: 'I run more than 40 containers across about 25 Docker Compose stacks. The same machine hosts my Git repositories, builds my software and serves it to visitors. It also gives me a place to experiment with machine learning and infrastructure.',
    year: 'Ongoing',
    role: 'Infrastructure & Operations',
    status: 'Live',
    tech: ['Ubuntu Server', 'Docker Compose', 'Cloudflare Tunnels', 'Gitea Actions', 'PostgreSQL 16', 'pgvector', 'MariaDB', 'Redis', 'Valkey', 'SeaweedFS', 'Uptime Kuma'],
    highlights: [
      'About 15 of my own apps and bots run alongside Minecraft and Palworld servers',
      'Public apps use outbound Cloudflare Tunnels without opening inbound ports on my home network',
      'Deployments carry the Git commit ID so I can trace a running version back to its source',
    ],
    links: [],
    documentation: [
      {
        heading: 'From a commit to a running app',
        paragraphs: [
          'I host Git, an Actions runner and a private container registry in Gitea. A push to main triggers the project workflow. For apps that use the registry, the runner tests the code, builds an image, tags it with the commit SHA and deploys it.',
          'I manage Compose stacks in Portainer and run long-lived Node.js workers as systemd services. Uptime Kuma checks service availability, and I use n8n to automate routine workflows.',
        ],
      },
      {
        heading: 'Networking and storage',
        paragraphs: [
          'Cloudflare Tunnels serve public apps, while dynamic DNS keeps records current when my home IP changes. I use Tailscale and WireGuard for private administration and SSH keys for server access.',
          'I run PostgreSQL 16 with pgvector for embeddings, MariaDB, Redis and Valkey. SeaweedFS provides S3-compatible object storage through its gateway.',
        ],
      },
      {
        heading: 'Hardware and experiments',
        paragraphs: [
          'The December 2026 snapshot covers a single Ubuntu 24.04 LTS machine with a six-core Ryzen 5 2600, 64 GB of RAM, a 256 GB NVMe system drive and a 1 TB data disk.',
          'I set up a GPU-backed PyTorch and Jupyter environment on a GTX 1050 and experimented with Ollama. I also wrote a Terraform configuration for a k3s cluster on local virtual machines. The cluster remains a design experiment.',
        ],
      },
    ],
  },
  {
    slug: 'oalith',
    name: 'Oalith',
    tagline: 'Capture a task in one line, in English or Indonesian, without leaving your Windows app.',
    hard: 'Two PCs can edit the same task while both are offline. Every field keeps its own clock, so a new title from one PC and a new deadline from the other both survive.',
    summary: 'I built Oalith for the moment a follow-up lands in the middle of something else. A shortcut opens a small panel over your work. Type a task, check the date and press Enter. Everything works offline without an account, and tasks stay on your PC unless you enable sync.',
    year: '2026',
    role: 'Desktop & Backend Developer',
    status: 'Live',
    featured: true,
    tech: ['Rust', 'Tauri 2', 'Svelte 5', 'SQLite', 'TypeScript', 'Axum'],
    highlights: [
      'Preview dates, priorities and tags while typing in English, Indonesian or both',
      'Turn selected text into a draft, then add a checklist or a deadline',
      'Review the week in Planner and sync tasks through an optional self-hosted server',
    ],
    links: [
      { label: 'Microsoft Store', href: 'https://apps.microsoft.com/detail/9NSLTKLN0JGZ' },
      { label: 'Oalith website', href: 'https://oalith.darrenharyanto.com/' },
    ],
    images: [
      { src: '/screenshots/oalith/a-quick-add.webp', alt: 'Quick Add separates Call Sam from Friday, 2 PM, high priority and the work tag' },
      { src: '/screenshots/oalith/b-all-tasks-dark.webp', alt: 'All tasks in dark mode with due times, tags and an overdue reminder' },
      { src: '/screenshots/oalith/c-task-details.webp', alt: 'Task editor with a deadline and a three-step sprint demo checklist' },
      { src: '/screenshots/oalith/d-planner-dark.webp', alt: 'Planner in dark mode with two tasks due on the selected day' },
    ],
    documentation: [
      {
        heading: 'One line, two languages',
        paragraphs: [
          'I wanted to capture a reminder in the language I was already using. “Send report tomorrow 9am” and “Kirim laporan besok jam 9 pagi” set the same due time. Oalith shows the words it recognized so you can keep a date in the title if you meant it literally.',
          'I built the tray panel with Tauri and Svelte. For a memorable setup, assign Alt+O to Hotkey and Alt+Shift+O to Capture selection in Settings → General. The second shortcut turns highlighted text into a draft you can review before saving.',
        ],
      },
      {
        heading: 'Saving first, syncing later',
        paragraphs: [
          'Each edit updates the local SQLite database and queues a change in the same transaction. The panel can return to work immediately, even when the network is down.',
          'For optional sync, I built a Rust server with Axum. Reconnecting devices request the changes they missed. Each task field has its own clock, so changing a title on one PC and a deadline on another preserves both edits.',
        ],
      },
    ],
  },
  {
    slug: 'lively',
    name: 'Lively',
    tagline: 'Five minutes of strength a day, sent to Indonesian elders over WhatsApp.',
    hard: 'Elders won’t install another app, so everything happens in a WhatsApp chat. WhatsApp allows free-form messages only for 24 hours after a reply, so check-ins outside that window use approved templates.',
    summary:
      'Lively coaches Indonesian elders through a short daily strength routine over WhatsApp, the app they already open every day. There is no install, no account, and no new interface to learn. Behind the friendly chat, every check-in is quietly measured so family can follow along from a companion mobile app. Built for Garuda Hacks 7.0 on the Health track.',
    year: '2026',
    role: 'Backend, Bot & Landing Developer',
    status: 'Live',
    featured: true,
    tech: ['Expo (React Native)', 'TypeScript', 'Fastify', 'PostgreSQL', 'WhatsApp Cloud API', 'OpenAI'],
    highlights: [
      'Coaches elders over WhatsApp, no app install required',
      'Four services in one monorepo: backend, bot, mobile, landing',
      'Official Meta WhatsApp Cloud API integration',
      'Companion family app with progress charts and alerts',
    ],
    links: [
      { label: 'Live landing page', href: 'https://lively.darrenharyanto.com' },
      { label: 'LivelyHub on GitHub', href: 'https://github.com/LivelyHub' },
    ],
    images: [
      { src: '/screenshots/lively/00-landing.jpg', alt: 'Lively landing page: five minutes of strength, sent as a text' },
      { src: '/screenshots/lively/01-setup-elder.webp', alt: 'Family app: setting up the elder profile' },
      { src: '/screenshots/lively/02-setup-persona.webp', alt: 'Family app: choosing the companion persona' },
      { src: '/screenshots/lively/03-setup-health.webp', alt: 'Family app: setting health flags' },
      { src: '/screenshots/lively/04-setup-personalize.webp', alt: 'Family app: personalizing the daily routine' },
      { src: '/screenshots/lively/05-home.webp', alt: 'Family app: home screen' },
      { src: '/screenshots/lively/06-chat.webp', alt: 'Family app: read-only chat monitor' },
      { src: '/screenshots/lively/07-progress.webp', alt: 'Family app: progress charts' },
      { src: '/screenshots/lively/08-alerts.png', alt: 'Family app: alerts' },
      { src: '/screenshots/lively/09-whatsapp-chat-1.webp', alt: 'WhatsApp conversation with the elder (1 of 3)' },
      { src: '/screenshots/lively/10-whatsapp-chat-2.webp', alt: 'WhatsApp conversation with the elder (2 of 3)' },
      { src: '/screenshots/lively/11-whatsapp-chat-3.webp', alt: 'WhatsApp conversation with the elder (3 of 3)' },
    ],
    documentation: [
      {
        heading: 'Overview',
        paragraphs: [
          'Lively is an elder-care companion that runs entirely inside WhatsApp. Each day it messages the elder in their own language: a warm check-in, a nudge to do a 30-second chair-stand test, and a gentle reminder about medication. The elder never installs an app or learns a new interface, they simply reply in the chat they already use.',
          'Every interaction is measured in the background. The elder never sees scores or streaks; that layer belongs to the adult child, who opens the companion mobile app to see exercise streaks, medication adherence, a chair-stand fitness trend, and an alert when a day is missed or the elder mentions pain or dizziness. Family stays in the loop without hovering.',
          'Lively was built for Garuda Hacks 7.0 on the Health track.',
        ],
      },
      {
        heading: 'Architecture',
        paragraphs: ['Four services live in one monorepo, each with a clear responsibility:'],
        bullets: [
          'backend (Fastify): owns the WhatsApp connection, the Neon Postgres database, family accounts, scoring, and alerts.',
          'bot: a stateless reply engine that loads each elder\'s persona and health flags, calls OpenAI, and fires tool calls back to the backend to log exercise, record chair-stand reps, or raise an alert.',
          'mobile (Expo): the family app, with a setup wizard, a read-only chat monitor, and weekly and monthly progress reports.',
          'landing: a static pitch page.',
        ],
      },
      {
        heading: 'WhatsApp integration',
        paragraphs: [
          'The WhatsApp side uses the official Meta WhatsApp Cloud API, configured through the Meta for Developers console rather than an unofficial library.',
        ],
        bullets: [
          'Outgoing messages go through Meta\'s Graph API using a permanent access token and a phone-number ID.',
          'Incoming messages arrive over a verified Meta webhook, with each request HMAC-checked against the app secret so only genuine Meta traffic is trusted.',
          'Messages sent outside the 24-hour service window use pre-approved templates, and the webhook always acknowledges quickly to stay within Meta\'s rules.',
        ],
      },
      {
        heading: 'My role',
        paragraphs: [
          'I built the Fastify backend, the bot, and the WhatsApp integration through Meta for Developers, and shaped the flow of the daily coaching conversation. I also developed the Lively landing page.',
        ],
      },
    ],
  },
  {
    slug: 'dogi',
    name: 'DoGi',
    tagline: 'A travel planner for Indonesia: find destinations, lay out every day, take it with you.',
    hard: 'The payment provider doesn’t sign its messages, so anyone could fake a “paid” one. DoGi treats each message as a hint, then asks the provider what was really paid before it upgrades an account.',
    summary:
      'DoGi is a travel-planning web app for trips across Indonesia. You browse curated destinations, drag activities onto a day-by-day calendar, then sync the plan to Google Calendar or export it as a PDF to share. It runs in English and Bahasa Indonesia, has paid tiers, and is self-hosted on a home server with its own CI pipeline.',
    year: '2026',
    role: 'Full-Stack Developer',
    status: 'Live',
    featured: true,
    tech: ['Next.js 16', 'React 19', 'TypeScript', 'Tailwind CSS 4', 'Drizzle ORM', 'PostgreSQL', 'NextAuth'],
    highlights: [
      'Drag-and-drop itinerary planner on a day-by-day calendar',
      'Google Calendar sync, .ics files, and PDF export',
      'English and Bahasa Indonesia, routed per locale',
      'Free, Silver, Gold and Platinum tiers with Mayar checkout',
    ],
    links: [{ label: 'Live site', href: 'https://dogi.darrenharyanto.com' }],
    images: [
      { src: '/screenshots/dogi/01-landing.webp', alt: 'DoGi landing page: "Planning made easy with DoGi" over an aerial shot of manta rays in turquoise water' },
      { src: '/screenshots/dogi/02-destinations.webp', alt: 'Popular destinations: Bali, Labuan Bajo, Yogyakarta and Raja Ampat' },
      { src: '/screenshots/dogi/03-features.jpg', alt: 'Features wheel with the itinerary planner selected' },
      { src: '/screenshots/dogi/04-login.webp', alt: 'Sign-in page with email and Google sign-in beside a photo of a Raja Ampat shoreline' },
    ],
    documentation: [
      {
        heading: 'Overview',
        paragraphs: [
          'DoGi is an all-in-one planner for travelling in Indonesia, from Sabang to Merauke. A trip starts from a curated destination or a blank itinerary, and every activity, meal, transfer and stay lands on a calendar grid you can rearrange by dragging.',
          'When the plan is ready it leaves the app: it syncs to Google Calendar, downloads as an .ics file, or exports as a formatted PDF to send to the people coming along.',
        ],
      },
      {
        heading: 'Core features',
        bullets: [
          'Itinerary planner: a day-by-day calendar with drag and drop (dnd-kit), typed time and duration inputs, and a one-line quick add for ideas and events.',
          'Destinations: a curated catalogue with detail pages, maps (Leaflet over CARTO basemaps), and an admin editor for destinations.',
          'Calendar sync and export: Google Calendar through the Google APIs, .ics files, and PDF export with react-pdf.',
          'AI trip planner: a draft, refine and save flow that turns a trip request into a structured itinerary, behind a pluggable model provider with daily quotas per tier.',
          'Dashboard: upcoming and past trips, days travelled, profile and settings.',
        ],
      },
      {
        heading: 'Accounts and subscriptions',
        bullets: [
          'NextAuth v5 with email and password (bcrypt) or Google sign-in, and an email verification flow sent through Resend.',
          'Free, Silver, Gold and Platinum tiers, each with its own limits on trips, trip length, ideas and AI drafts.',
          'Payments through Mayar checkout. The webhook trusts only the transaction ID: who paid, how much and for which plan are read back from Mayar’s API.',
          'A plan’s end date counts from the payment itself, so replaying an old message can’t add time. Ten tests cover forged, unpaid, underpaid and repeated payments.',
        ],
      },
      {
        heading: 'Tech stack',
        bullets: [
          'Next.js 16 (App Router) with React 19, TypeScript and Tailwind CSS 4.',
          'Drizzle ORM over Neon serverless PostgreSQL, with migrations from drizzle-kit.',
          'next-intl for English and Bahasa Indonesia routing.',
          'Lenis and Framer Motion for scrolling and motion.',
        ],
      },
      {
        heading: 'Deployment',
        paragraphs: [
          'DoGi runs as a Docker container on a self-hosted server. A Gitea Actions workflow builds the image, pushes the database schema with drizzle-kit, and restarts the app on every push, with NextAuth configured to trust the reverse proxy in front of it.',
        ],
      },
      {
        heading: 'My role',
        paragraphs: [
          'I built DoGi end to end: the data model, authentication, the planner, calendar sync and PDF export, subscriptions and payments, the AI trip planner, and the self-hosted deployment. A teammate contributed early dashboard and planner interface work.',
        ],
      },
    ],
  },
  {
    slug: 'hirescope',
    name: 'HireScope',
    tagline: 'An IT career-intelligence dashboard for the Indonesian job market.',
    hard: 'Indonesian job ads write salaries as free text, like “5 juta” or “5 jt”. I parse those into ranges, so they can be compared by role.',
    summary:
      'HireScope (branded HireScope IT) is a Next.js web app that turns scraped IT job listings into a career-intelligence dashboard for Indonesia. It pairs a job board with data-driven analytics on skills, salaries, company types, and trending roles. The interface deliberately mirrors a BINUS university portal, so it reads like a campus-oriented job platform.',
    year: '2026',
    role: 'Frontend, Database & Deployment',
    status: 'In Development',
    featured: true,
    tech: ['Next.js 16', 'React 19', 'Tailwind CSS 4', 'Drizzle ORM', 'PostgreSQL', 'Recharts'],
    highlights: [
      'Job board with filtering, search, and bookmarking',
      'Market insights: skill trends, salary distributions, company types',
      'Analytics derived on the fly from scraped jobs and tags',
      'Admin panel with data import and scraper control',
    ],
    links: [{ label: 'Live site', href: 'https://intern.darrenharyanto.com' }],
    images: [
      { src: '/screenshots/hirescope/02-job-board.jpg', alt: 'HireScope job board with filters and a requested-skills chart' },
      { src: '/screenshots/hirescope/03-market-insights.jpg', alt: 'HireScope market insights: hype trend, company types, salary distribution' },
      { src: '/screenshots/hirescope/01-dashboard.jpg', alt: 'HireScope dashboard with a BINUS-style profile card and market hype predictions' },
    ],
    documentation: [
      {
        heading: 'Overview',
        paragraphs: [
          'HireScope is an IT career-intelligence dashboard for Indonesia. It collects IT job listings through a companion scraper service, stores them in a normalized database, and presents both a job board and a set of analytics on top of that data.',
          'The styling mirrors a BINUS university portal, with a profile card and campus-style language ("Running Period", "Even Term"), so it feels like a job platform built for students.',
        ],
      },
      {
        heading: 'Tech stack',
        bullets: [
          'Next.js 16 (App Router) with React 19 and Tailwind CSS 4.',
          'Drizzle ORM over a Neon serverless PostgreSQL database.',
          'Recharts for charts, lucide-react for icons, and driver.js for the guided tour.',
          'JWT auth (jose) in an auth-token cookie, bcryptjs for passwords, and optional Microsoft or Azure MSAL login.',
          'A separate scraper service the app talks to over HTTP.',
        ],
      },
      {
        heading: 'Core features',
        paragraphs: ['For members:'],
        bullets: [
          'Dashboard with a BINUS-style profile card and a market-updates widget.',
          'Job board with a filter sidebar, search, and bookmarking.',
          'Market insights: language trend lines, a company-type donut, salary distribution by role, and tech-stack demand.',
          'Saved jobs and an interactive onboarding tour.',
        ],
      },
      {
        heading: 'Admin tools',
        bullets: [
          'Admin panel to import data into tables, reset jobs, and view analytics.',
          'Scraper control to trigger and monitor the external scraper service.',
        ],
      },
      {
        heading: 'How the data works',
        paragraphs: [
          'Raw data lives in normalized tables. The analytics layer (lib/analytics.ts) derives most insights on the fly from jobs and their tags:',
        ],
        bullets: [
          'Skill demand from tag frequency.',
          'Role inference from job titles using regex rules (AI/ML, Backend, DevOps, and others).',
          'Trend predictions based on how far a role\'s posting count sits from the average role count.',
          'Salary ranges parsed from free-text salary strings, handling Indonesian units like "juta" and "jt", then aggregated per role.',
          'A backup table that archives a snapshot before every import, kept as a historical record.',
        ],
      },
    ],
  },
  {
    slug: 'pdf-processor',
    name: 'pdf-Processor',
    tagline: 'Brutalist browser-based tools for precise document surgery on PDFs.',
    summary:
      'PDF Modification Studio is a browser-based toolkit for editing PDFs. You drop files, run a transformation, and download the result instantly through a proxy-safe workflow designed for containerized deployment. Operations are grouped into categories, from everyday merging and page extraction to security, office conversion, AI, signing, and background removal.',
    year: '2026',
    role: 'Solo Developer',
    status: 'Live',
    tech: ['PDF Processing', 'Docker', 'Web App'],
    highlights: [
      'Drop files, transform, and download instantly in the browser',
      'Dozens of operations across categories: merge, extract, security, office, AI, signing',
      'Proxy-safe workflow built for containerized deployment',
      'Live backend status indicator',
    ],
    links: [{ label: 'Live site', href: 'https://pdf.darrenharyanto.com' }],
    images: [
      { src: '/screenshots/pdf-processor/01-studio.jpg', alt: 'PDF Modification Studio home with operation categories' },
      { src: '/screenshots/pdf-processor/02-operations.jpg', alt: 'Merge and extract operations with live previews' },
    ],
    documentation: [
      {
        heading: 'Overview',
        paragraphs: [
          'PDF Modification Studio is a browser-based tool for precise document work. You drop a file, pick an operation, run it, and download the result. Everything flows through a proxy-safe workflow built to run behind a reverse proxy in a containerized deployment, with a live backend status indicator on the page.',
        ],
      },
      {
        heading: 'Operations',
        paragraphs: ['The studio groups its tools into categories:'],
        bullets: [
          'Core: merge multiple PDFs into one ordered document, or extract a page range like 1,3-5,8.',
          'Basic and Advanced editing for everyday and power-user changes.',
          'Security: protect and restrict documents.',
          'Prepare and Office: document preparation and conversions.',
          'AI and Data: content-aware operations.',
          'Sign, Remove Background, and more.',
        ],
      },
      {
        heading: 'Deployment',
        paragraphs: [
          'The app runs as a containerized service. Its workflow is proxy-safe, so file uploads and downloads work correctly behind a reverse proxy, and the page shows whether the backend is online.',
        ],
      },
    ],
  },
  {
    slug: 'survace',
    name: 'SurVace',
    tagline: 'A short-video platform where a few seconds of recorded sound finds the video it came from.',
    hard: 'A recording can start anywhere in a song, with noise over it. I match pairs of sound peaks and the time between them, which stay the same wherever the recording starts.',
    summary:
      'SurVace is a short-video social platform built as Go microservices behind gRPC-Web, with a React and TypeScript frontend. People sign up, upload through a creator studio, follow, like, comment, bookmark and chat in real time. Its standout feature is ShaVam, a Shazam-style search: record a few seconds of sound in the browser and SurVace fingerprints it and finds the video whose soundtrack it matches.',
    year: '2025',
    role: 'Solo Developer',
    status: 'Completed',
    featured: true,
    tech: ['Go', 'gRPC', 'React', 'TypeScript', 'Python', 'PostgreSQL', 'NATS', 'MinIO', 'Docker'],
    highlights: [
      'Four Go microservices (users, videos, chat, AI) speaking gRPC, reached from the browser through an Envoy gRPC-Web proxy',
      'ShaVam audio search: spectrogram-peak fingerprints in Python match a recorded clip against every video soundtrack',
      'Real-time chat over the NATS message broker',
      'PASETO access and refresh tokens, Google sign-in, email verification and password reset',
      'The whole stack, from Postgres and MinIO to NATS and Envoy, starts with one docker compose command',
    ],
    links: [],
    documentation: [
      {
        heading: 'Overview',
        paragraphs: [
          'SurVace is a short-video social platform. Visitors can browse the feed and search, and signed-in users upload videos through a creator studio, follow other creators, like, comment, bookmark, and message each other in real time.',
          'Search works two ways. Typing a query ranks videos by how closely their titles match, using Jaro string similarity, so near misses still find the right video. Recording a few seconds of sound in the browser, or uploading an audio file, runs ShaVam, which identifies the video the sound comes from.',
        ],
      },
      {
        heading: 'ShaVam: finding a video by its sound',
        paragraphs: [
          'ShaVam is a small audio-fingerprinting service in Python, served with FastAPI. When a video is uploaded, ffmpeg extracts its soundtrack, and ShaVam turns it into a spectrogram with librosa, keeps the local peaks that stand out from their neighbourhood, and hashes pairs of nearby peaks together with the time between them. Those hashes are stored in PostgreSQL against the video.',
          'A search clip goes through the same steps, and its hashes are compared with every stored soundtrack. The video with the strongest agreement above a similarity threshold is returned as the match. Pairing peaks makes the fingerprint robust to noise and to where in the song the clip starts.',
        ],
      },
      {
        heading: 'Architecture',
        bullets: [
          'User service: accounts, bcrypt password hashing, PASETO access and refresh tokens, Google sign-in, and verification and reset emails over SMTP.',
          'Video service: uploads stored in MinIO object storage, the feed, title search, and likes, comments, bookmarks and follows in PostgreSQL through GORM.',
          'Chat service: one-to-one messaging delivered over NATS.',
          'AI service: a gRPC front for ShaVam, so the browser reaches audio search the same way as everything else.',
          'Protocol buffers define every service once; Go servers and TypeScript clients are generated from the same .proto files, and Envoy translates the browser’s gRPC-Web calls.',
        ],
      },
      {
        heading: 'Running it',
        paragraphs: [
          'Everything runs in Docker Compose: the four Go services with hot reload through Air, the FastAPI audio service, PostgreSQL, MinIO, NATS, Memcached, Envoy and the Vite frontend. One docker compose up builds and starts the whole platform locally, and the API is documented as a Postman collection.',
        ],
      },
      {
        heading: 'My role',
        paragraphs: [
          'I designed and built SurVace on my own between June and July 2025: the service boundaries and protobuf contracts, each Go service, the audio-fingerprinting service, and the React frontend. In November 2026 I came back to it to fix the Compose setup so the full stack starts cleanly with a single command.',
        ],
      },
    ],
  },
  {
    slug: 'portfolio',
    name: 'Portfolio',
    tagline: 'This site, where two of the demos run Oalith’s real Rust code.',
    hard: 'The 3D laptop made phones wait: the home page scored 66 for speed on mobile. Now it loads only when you scroll near it, and the score is 99.',
    summary:
      'A personal portfolio built with Astro. Its technical stack is a 3D laptop with this site on its display, and scrolling takes it apart into the layers I work in: Screen, Data, Runtime and Metal. It has light and dark themes and works without WebGL.',
    year: '2026',
    role: 'Designer & Developer',
    status: 'Live',
    tech: ['Astro', 'Three.js', 'Tailwind CSS', 'TypeScript', 'Lenis'],
    highlights: [
      'Live demos of Oalith’s parser and its sync, both compiled from Rust to WebAssembly',
      'A 3D laptop, modelled in code with Three.js, that comes apart as you scroll',
      'Static site built with Astro 7',
      'Light and dark theme using the View Transitions API',
      'Refined editorial type system with a subtle grain texture',
      'One typed data file feeds every project page',
    ],
    links: [
      { label: 'Live site', href: 'https://darrenharyanto.com' },
      { label: 'GitHub', href: 'https://github.com/OkToRen/portofolio' },
    ],
    images: [
      { src: '/screenshots/portfolio/01-hero-dark.webp', alt: 'Home page in dark mode: the name in Fraunces beside a taped photo print with a hand-drawn arrow' },
      { src: '/screenshots/portfolio/02-hero-light.webp', alt: 'Home page in light mode' },
      { src: '/screenshots/portfolio/03-demo.webp', alt: 'A task box running Oalith’s parser, with the words it understood highlighted' },
      { src: '/screenshots/portfolio/04-stack-open.webp', alt: 'Technical stack: the laptop taken apart into Screen, Data, Runtime and Metal, with hand-drawn labels' },
      { src: '/screenshots/portfolio/05-stack-slice.webp', alt: 'Picking Oalith slides out the layers that project uses' },
      { src: '/screenshots/portfolio/06-research.webp', alt: 'The research section: presenting the paper, beside its two scores as bars' },
      { src: '/screenshots/portfolio/07-sync.webp', alt: 'Two PCs editing one task while disconnected, on the Oalith page' },
      { src: '/screenshots/portfolio/06-projects-page.webp', alt: 'The projects page' },
    ],
    documentation: [
      {
        heading: 'Overview',
        paragraphs: [
          'This portfolio is the site you are looking at right now. It is a fast, static website built with Astro, styled with Tailwind CSS v4, with a technical stack drawn as a 3D laptop in Three.js.',
        ],
      },
      {
        heading: 'Tech stack',
        bullets: [
          'Astro 7: static-first framework for the pages and routing.',
          'Tailwind CSS v4: utility-first styling with custom OKLCH theme tokens.',
          'TypeScript: for the interactive client scripts.',
          'Three.js: draws the laptop. Every part is built in code, with no model files, and it loads after the page has painted.',
          'Lenis: smooths wheel scrolling and menu anchor jumps.',
        ],
      },
      {
        heading: 'Features',
        bullets: [
          'The task box under the introduction runs the real parser from Oalith: Rust compiled to WebAssembly, about 42 KB compressed, loaded only when it is near.',
          'The Oalith page has two PCs you can disconnect, edit and reconnect. Oalith’s own merge code decides what each one shows.',
          'The laptop comes apart into four layers: the display and keyboard, the memory and drives, the motherboard, and the chassis with its battery and cooling. The motherboard carries one small chip for each container that was running on my homelab when I built it.',
          'Picking a project slides out the layers its technologies belong to. Dragging the laptop turns it.',
          'Without WebGL the section is a plain list. With reduced motion the laptop stands still, already open.',
          'Light and dark themes with a circular-reveal transition powered by the View Transitions API.',
          'A refined editorial type system pairing Fraunces with Inter Tight, over a subtle film-grain texture.',
          'Restrained pointer effects — a follower ring, a content-only glow, and magnetic controls — all disabled on touch and under reduced-motion.',
          'Smooth, eased anchor scrolling and staggered reveals.',
          'A data-driven projects system where everything comes from a single typed data file.',
        ],
      },
      {
        heading: 'Pages',
        paragraphs: ['The site is three page types, all sharing one layout, type system, and theme:'],
        bullets: [
          'Home: an introduction beside my portrait, a task box you can type in, three projects, the technical stack with its 3D laptop, my research, then experience, education and my CVs.',
          'Projects: every project as a wide row with a 3D screen and what was hard about it.',
          'Project detail: what it is, the hard part, screenshots in a lightbox and a full write-up, then the next project and my CVs.',
        ],
      },
    ],
  },
];

export function getProject(slug: string): Project | undefined {
  return projects.find((p) => p.slug === slug);
}
