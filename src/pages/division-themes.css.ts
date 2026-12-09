// Generates one CSS class per division from src/data/divisions.ts, so the
// accent colours live in exactly one place and no inline styles are needed
// (keeps the Content-Security-Policy strict).
import type { APIRoute } from 'astro';
import { divisions } from '../data/divisions';

export const GET: APIRoute = () => {
  const css = divisions
    .map((d) => `.theme-${d.key}{--accent:${d.accent}}`)
    .join('\n');
  return new Response(css + '\n', { headers: { 'Content-Type': 'text/css; charset=utf-8' } });
};
