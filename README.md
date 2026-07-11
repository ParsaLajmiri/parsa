# AI Product Price Search

Node.js monorepo scaffold for an AI product price search app.

## Structure

- `web`: Next.js 14, TypeScript, Tailwind CSS, App Router
- `scraper`: Node.js, TypeScript, Fastify service with `/health` and `/search`
- `shared`: optional shared types

## Requirements

- Node.js 20+
- npm 10+

## Install

```bash
npm install
```

## Development

Run the backend scraper service:

```bash
npm run dev:scraper
```

Run the frontend in a second terminal:

```bash
npm run dev:web
```

URLs:

- Web: http://localhost:3000 or the port shown by Next.js
- Scraper health: http://localhost:8000/health
- Scraper search: http://localhost:8000/search?q=iphone