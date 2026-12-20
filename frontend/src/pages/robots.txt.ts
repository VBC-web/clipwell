import type { APIRoute } from 'astro';
import { SITE_URL } from '../lib/seo';

export const GET: APIRoute = () => {
  const robots = `# Clipwell
# Content-Signal expresses AI crawling preferences (search allowed, model training not allowed).
User-agent: *
Content-Signal: search=yes, ai-train=no
Allow: /
Disallow: /api/

# Download endpoints are not crawlable pages.
User-agent: GPTBot
Content-Signal: search=yes, ai-train=no
Allow: /
Disallow: /api/

Sitemap: ${SITE_URL}/sitemap-index.xml
`;

  return new Response(robots, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
