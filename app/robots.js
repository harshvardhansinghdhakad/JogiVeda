import { origin } from '../lib/store';

export const dynamic = 'force-dynamic';

export default function robots() {
  return {
    rules: { userAgent: '*', allow: ['/', '/api/product-images/'], disallow: ['/admin', '/account', '/checkout', '/api/', '/reset-password', '/webhooks/'] },
    sitemap: origin() + '/sitemap.xml'
  };
}
