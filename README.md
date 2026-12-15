# Interactive 3D DevOps CV

**Live site:** [https://cv.jackmyers.uk](https://cv.jackmyers.uk)

An interactive 3D desk workspace built as a DevOps & Networking portfolio/CV for **Jack Thomas Myers**, alongside a 1-click classic black-and-white PDF export.

## Features

- **3D Studio Desk (Three.js):** Orbitable perspective desk with interactive objects, dynamic day/night & spotlight lighting, procedural monitor/terminal/phone displays, and a custom 3D Imperial Navy Vulture Gunship inspector.
- **Live Technical Demos:**
  - **IPv4 Subnet & CIDR Calculator** with 32-bit binary network/host split
  - **Kubernetes vs. VMs Simulator** (pod scheduling & node failure recovery)
  - **Multi-VM & Ranorex E2E Pipeline Simulator**
  - **Interactive CLI Terminal** (`whoami`, `ls`, `cat`, `ping`, `help`)
- **6 UI Themes:** Studio Warm, Windows NT 4.0, CRT Terminal, Network Blueprint, Imperial Cogitator, and Studio Paper.
- **Accessible & Fallback-Ready:** Keyboard navigation (`1–7`, `Esc`, modal focus trapping), WCAG AA contrast, `prefers-reduced-motion` support, and a non-WebGL fallback view.
- **1-Click Classic PDF CV:** Print-formatted black-and-white CV (`window.print()`).

## Tech Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS
- **3D Graphics:** Three.js
- **Hosting:** Cloudflare Workers (static assets via `cf deploy`)

## Local Development

```bash
npm install
npm run dev
```

## Build & Lint

```bash
npm run build
npm run lint
```
