// The pixel size of an image in public/, read at build time, so the page can
// reserve its space and nothing jumps when it loads.
import { join } from 'node:path';
import sharp from 'sharp';

export async function imageSize(src: string) {
  const { width, height } = await sharp(join(process.cwd(), 'public', src)).metadata();
  return { width, height };
}
