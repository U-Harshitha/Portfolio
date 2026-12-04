// robots.txt, pointing at the sitemaps on whatever domain the site is deployed to.
// /research is Open Research Nexus (proxied); its private app routes stay out of search.
import type { APIRoute } from 'astro';

export const GET: APIRoute = ({ site }) =>
  new Response(
    `User-agent: *\nAllow: /\nDisallow: /research/workspace\nDisallow: /research/join/\nDisallow: /research/og-card/\n\n` +
      `Sitemap: ${new URL('sitemap-index.xml', site)}\nSitemap: ${new URL('research/sitemap.xml', site)}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
