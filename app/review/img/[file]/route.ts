import { readFile } from 'node:fs/promises';
import path from 'node:path';

// Development only: serves the local Street View images for the review page.
// They are never deployed (Google's terms; data/streetview is gitignored).
export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  if (process.env.NODE_ENV !== 'development') return new Response('Not found', { status: 404 });
  const { file } = await params;
  if (!/^[\w.-]+\.jpg$/.test(file)) return new Response('Bad request', { status: 400 });
  const body = await readFile(path.join(process.cwd(), 'data/streetview', file)).catch(() => null);
  if (!body) return new Response('Not found', { status: 404 });
  return new Response(body, { headers: { 'content-type': 'image/jpeg' } });
}
