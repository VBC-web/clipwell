import type { APIRoute } from 'astro';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export const prerender = true;

// Single source of truth: public/llms.txt, served as text/markdown at /llms.md.
// `npm run build` runs with the frontend package as its working directory.
const markdown = readFileSync(resolve(process.cwd(), 'public', 'llms.txt'), 'utf-8');

export const GET: APIRoute = () =>
  new Response(markdown, {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
