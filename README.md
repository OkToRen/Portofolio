# Darren Oliver P. Haryanto - Portfolio

A modern, interactive portfolio website showcasing my professional experience, education, and skills as a Computer Science student and Lab Resource Management Officer at Bina Nusantara.

## 🚀 Tech Stack

- **[Astro](https://astro.build)** - Fast, modern static site framework
- **[Tailwind CSS](https://tailwindcss.com)** - Utility-first CSS framework (v4)
- **[Three.js](https://threejs.org)** - The 3D laptop on the home page (`src/scripts/machine.ts`)
- **[Lenis](https://lenis.darkroom.engineering)** - Smooth scrolling
- **TypeScript** - Type-safe JavaScript

## ✨ Features

- Modern, responsive design
- A task box on the Oalith page that runs Oalith's Rust parser in the browser (`src/components/TaskDemo.astro`, rebuilt with `wasm/oalith-parser/build.sh`)
- Two PCs you can disconnect, edit and reconnect on the Oalith page, merged by Oalith's own Rust code (`src/components/SyncDemo.astro`, same build script)
- A 3D laptop that comes apart into the technical stack as you scroll
- Fallbacks for no WebGL and for reduced motion
- Showcase of professional experience
- Education and skills display
- Contact information

## 🛠️ Installation

1. Clone the repository:
```sh
git clone <your-repo-url>
cd portofolio
```

2. Install dependencies:
```sh
npm install
```

3. Start the development server:
```sh
npm run dev
```

The site will be available at `http://localhost:4321`

## 📜 Available Commands

| Command              | Action                                      |
| :------------------- | :------------------------------------------ |
| `npm install`        | Install dependencies                        |
| `npm run dev`        | Start local dev server at `localhost:4321`  |
| `npm run build`      | Build production site to `./dist/`          |
| `npm run preview`    | Preview your build locally before deploying |
| `npm run astro ...`  | Run CLI commands like `astro add`           |

## 📁 Project Structure

```text
/
├── public/          # Static assets
├── src/
│   ├── assets/      # Images and other assets
│   ├── components/  # Astro components
│   ├── layouts/     # Page layouts
│   ├── pages/       # Route pages
│   └── styles/      # Global styles
└── package.json
```

## 📧 Contact

- **Email**: darrenharyanto@gmail.com
- **LinkedIn**: [darren-haryanto](https://www.linkedin.com/in/darren-haryanto)

## 📝 License

This project is open source and available for personal and educational use.
