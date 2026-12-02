import { describe, it, expect, vi, afterEach } from 'vitest';
import { NextRequest } from 'next/server';
import { GET, POST } from './route';

describe('/api/public/[...path] allowlist proxy', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('rejects non-allowlisted admin or internal paths with 404', async () => {
    const req = new NextRequest('http://localhost:3000/api/public/api/admin/users');
    const res = await GET(req, {
      params: Promise.resolve({ path: ['api', 'admin', 'users'] }),
    });
    expect(res.status).toBe(404);
  });

  it('rejects path traversal segments with 400', async () => {
    const req = new NextRequest('http://localhost:3000/api/public/api/../admin');
    const res = await GET(req, {
      params: Promise.resolve({ path: ['api', '..', 'admin'] }),
    });
    expect(res.status).toBe(400);
  });

  it('rejects POST to read-only endpoints with 404', async () => {
    const req = new NextRequest('http://localhost:3000/api/public/gallery', {
      method: 'POST',
      body: JSON.stringify({}),
    });
    const res = await POST(req, {
      params: Promise.resolve({ path: ['gallery'] }),
    });
    expect(res.status).toBe(404);
  });

  it('forwards allowlisted public GET requests to INTERNAL_API_URL', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ success: true, data: [] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    const req = new NextRequest('http://localhost:3000/api/public/api/about/passions');
    const res = await GET(req, {
      params: Promise.resolve({ path: ['api', 'about', 'passions'] }),
    });

    expect(res.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][0])).toMatch(/\/api\/about\/passions$/);
  });
});
