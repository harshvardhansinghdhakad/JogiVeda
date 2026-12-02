import { catalogueText } from '../../lib/source-seo';
import { origin, catalog } from '../../lib/store';

export const dynamic = 'force-dynamic';

export async function GET() {
  return new Response(await catalogueText(origin(), await catalog(), true), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' }
  });
}
