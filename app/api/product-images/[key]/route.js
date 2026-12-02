import { createHash } from 'node:crypto';
import { identity } from '../../../../lib/http';
import { imageExtension, imageKey, productImages } from '../../../../lib/product-images';
import { origin, productById, updateProductField } from '../../../../lib/store';

const limit = 5 * 1024 * 1024;
const mime = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

export async function GET(request, { params }) {
  const { key } = await params;
  if (!imageKey.test(key)) return new Response(null, { status: 404 });
  const object = await productImages()?.get('products/' + key);
  if (!object) return new Response(null, { status: 404 });
  return new Response(object.body, { headers: {
    'Content-Type': mime[key.split('.').pop()],
    'Cache-Control': 'public, max-age=31536000, immutable',
    'X-Content-Type-Options': 'nosniff',
  } });
}

export async function POST(request, { params }) {
  if (request.headers.get('origin') !== origin(request.url) || !await identity('admin')) {
    return new Response(null, { status: 403 });
  }
  const bucket = productImages();
  if (!bucket) return new Response('Photo storage abhi configure nahi hai.', { status: 503 });
  const { key: id } = await params;
  if (id!=='library' && (!/^[1-9]\d*$/.test(id) || !await productById(Number(id)))) return new Response(null, { status: 404 });
  const reader = request.body?.getReader();
  if (!reader) return new Response(null, { status: 400 });
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > limit) {
      await reader.cancel();
      return new Response('Photo 5 MB se chhoti honi chahiye.', { status: 413 });
    }
    chunks.push(value);
  }
  const bytes = Buffer.concat(chunks, size);
  const extension = imageExtension(bytes);
  if (!extension) return new Response('JPG, PNG ya WebP photo chunein.', { status: 415 });
  const key = createHash('sha256').update(bytes).digest('hex') + '.' + extension;
  await bucket.put('products/' + key, bytes, { httpMetadata: { contentType: mime[extension] } });
  const url = '/api/product-images/' + key;
  if(id!=='library')await updateProductField(Number(id), 'img', url);
  return Response.json({ url });
}
