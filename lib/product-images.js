import { getCloudflareContext } from '@opennextjs/cloudflare';

export const imageKey = /^[a-f0-9]{64}\.(jpg|png|webp)$/;

export function productImages() {
  if (globalThis.navigator?.userAgent !== 'Cloudflare-Workers') return null;
  return getCloudflareContext().env.PRODUCT_IMAGES;
}

export function imageExtension(bytes) {
  if (bytes.length < 12) return null;
  const is = (offset, signature) => signature.every((value, i) => bytes[offset + i] === value);
  if (is(0, [255, 216, 255])) return 'jpg';
  if (is(0, [137, 80, 78, 71, 13, 10, 26, 10])) return 'png';
  if (is(0, [82, 73, 70, 70]) && is(8, [87, 69, 66, 80])) return 'webp';
  return null;
}
