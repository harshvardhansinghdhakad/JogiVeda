import { readdirSync } from 'node:fs';

// OpenNext compiles project dotenv files into the Worker bundle.
const dotenvFiles = readdirSync(new URL('../', import.meta.url)).filter(
  (name) => name !== '.env.example' && (name === '.env' || name.startsWith('.env.')),
);
if (dotenvFiles.length) {
  throw new Error('Build the Worker from a clean checkout. Configure runtime credentials in Cloudflare Worker secrets.');
}
