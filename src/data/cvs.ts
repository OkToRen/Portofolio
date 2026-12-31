// The CVs in public/, one per kind of role. Used by the header menu and the
// home page's closing section.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// Cloudflare caches the CVs for hours under their plain URL, so a rebuilt CV
// would keep serving the old file. Versioning the link by content hash makes
// every rebuilt PDF a new URL that the cache has never seen.
const versioned = (file: string) =>
  `/${file}?v=${createHash('sha1').update(readFileSync(join(process.cwd(), 'public', file))).digest('hex').slice(0, 8)}`;

export const cvs = [
  { role: 'Software Engineering', file: 'cv.pdf' },
  { role: 'Backend Engineering', file: 'cv-backend.pdf' },
  { role: 'AI Engineering', file: 'cv-ai.pdf' },
].map(({ role, file }) => ({
  role,
  href: versioned(file),
  download: `Darren_Haryanto_${role.replaceAll(' ', '_')}_CV.pdf`,
}));
