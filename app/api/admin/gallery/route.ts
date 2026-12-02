import { proxyToBackend } from '@/lib/admin-proxy';

export async function GET() {
  return proxyToBackend('/gallery');
}

export async function POST(request: Request) {
  const body = await request.text();
  return proxyToBackend('/gallery', { method: 'POST', body });
}
