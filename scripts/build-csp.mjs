// Astro inlines small modules as well as the theme and reveal scripts.
// Hash the final HTML so every build authorizes just its own inline code.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const hashes = new Set();
for (const file of readdirSync('dist', { recursive: true })) {
  if (!file.endsWith('.html')) continue;
  const html = readFileSync(join('dist', file), 'utf8').replace(/\r\n?/g, '\n');
  for (const [, attrs, code] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (!code.trim() || /\bsrc\s*=|application\/ld\+json/i.test(attrs)) continue;
    hashes.add("'sha256-" + createHash('sha256').update(code).digest('base64') + "'");
  }
}
if (!hashes.size) throw new Error('Expected Astro inline scripts in dist');

const policy = [
  "default-src 'self'",
  // wasm-unsafe-eval lets the page run WebAssembly (the Oalith demo), and
  // nothing else: JavaScript eval stays blocked.
  "script-src 'self' 'wasm-unsafe-eval' https://static.cloudflareinsights.com " + [...hashes].sort().join(' '),
  "connect-src 'self' https://cloudflareinsights.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join('; ');
writeFileSync('portfolio-csp.conf', 'add_header Content-Security-Policy "' + policy + '" always;\n');
