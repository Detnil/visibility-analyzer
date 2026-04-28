# Visibility/Index — AI-Native SEO + GEO Analyzer

Score any website's traditional **SEO** performance and its **GEO** readiness — whether it survives the retrieval, understanding, and citation logic of generative engines like ChatGPT, Perplexity, and Google AI Overviews.

Built with React + Vite + Tailwind CSS. Powered by the Anthropic API with live web search.

## What it does

1. **Analyzes** any URL across 11 dimensions (5 SEO + 6 GEO)
2. **Scores** each dimension 0–100 with specific notes
3. **Recommends** prioritized actions (high/medium/low)
4. **Generates** a full implementation report — Claude Code-ready Markdown with schema templates, content patterns, file manifest, and execution plan

## Prerequisites

- An [Anthropic API key](https://console.anthropic.com/settings/keys) with web search access
- Node.js 18+ (for local development)

## Quick start (local)

```bash
git clone https://github.com/YOUR_USERNAME/visibility-analyzer.git
cd visibility-analyzer
npm install
npm run dev
```

Open `http://localhost:5173/visibility-analyzer/` and enter your API key in the header.

## Deploy to GitHub Pages

1. Push this repo to GitHub
2. Go to **Settings → Pages → Source** and select **GitHub Actions**
3. Push to `main` — the workflow builds and deploys automatically
4. Your site will be live at `https://YOUR_USERNAME.github.io/visibility-analyzer/`

> **Note:** Update the `base` in `vite.config.js` if your repo name differs from `visibility-analyzer`.

## How the API key works

The key is entered at runtime in the browser and sent **only** to `api.anthropic.com`. It is never stored on disk, sent to any other server, or included in the build. Each user provides their own key.

## Tech stack

- **React 18** — UI components
- **Vite 6** — build tooling
- **Tailwind CSS 3** — utility styling
- **Anthropic API** — Claude Sonnet with web search for live analysis
- **GitHub Actions** — CI/CD to GitHub Pages

## Framework

Based on the AutoGEO + E-E-A-T visibility framework:

| Track | Dimensions |
|-------|-----------|
| SEO | Technical Foundation, Content & Keyword Authority, Backlink Profile, On-Page Structure, UX Signals |
| GEO | Conclusion-First Architecture, Schema & Structured Data, E-E-A-T & Author Signals, Information Density, Topical Authority Network, AI Citation Frequency |
