import { NextRequest, NextResponse } from 'next/server';
import { INTERNAL_API_URL } from '@/lib/config';

export const dynamic = 'force-dynamic';

const ALLOWED_PUBLIC_GET_PATHS = new Set([
  'api/hero/profile',
  'api/hero/social',
  'api/about/passions',
  'api/about/highlights',
  'api/about/skills',
  'api/about/lanyard',
  'api/education/records',
  'api/education/achievements',
  'api/education/publications',
  'api/experience/flights',
  'api/experience/projects',
  'contact-info',
  'gallery',
  'spotify/now-playing',
]);

const ALLOWED_PUBLIC_POST_PATHS = new Set([
  'contact-messages',
  'chat/stream',
]);

const CHAT_SESSION_PATTERN = /^chat\/session\/[A-Za-z0-9_-]{1,128}$/;

function isAllowedPublicPath(method: string, joinedPath: string): boolean {
  if (method === 'GET') {
    return (
      ALLOWED_PUBLIC_GET_PATHS.has(joinedPath) ||
      CHAT_SESSION_PATTERN.test(joinedPath)
    );
  }
  if (method === 'POST') {
    return ALLOWED_PUBLIC_POST_PATHS.has(joinedPath);
  }
  return false;
}

async function handlePublicProxy(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path } = await context.params;
  if (
    !path ||
    path.length === 0 ||
    path.some((seg) => !seg || seg === '..' || seg === '.' || seg.includes('/'))
  ) {
    return NextResponse.json(
      { success: false, message: 'Invalid path' },
      { status: 400 },
    );
  }

  const joinedPath = path.join('/');
  if (!isAllowedPublicPath(request.method, joinedPath)) {
    return NextResponse.json(
      { success: false, message: 'Not found' },
      { status: 404 },
    );
  }

  let targetUrl: URL;
  try {
    const baseUrl = new URL(INTERNAL_API_URL);
    const encodedPath = path.map((seg) => encodeURIComponent(seg)).join('/');
    targetUrl = new URL(`/${encodedPath}${request.nextUrl.search}`, baseUrl);
    if (targetUrl.origin !== baseUrl.origin) {
      return NextResponse.json(
        { success: false, message: 'Invalid target' },
        { status: 400 },
      );
    }
  } catch {
    return NextResponse.json(
      { success: false, message: 'Invalid backend URL configuration' },
      { status: 500 },
    );
  }

  const forwardHeaders = new Headers();
  const contentType = request.headers.get('content-type');
  if (contentType) {
    forwardHeaders.set('content-type', contentType);
  }
  const accept = request.headers.get('accept');
  if (accept) {
    forwardHeaders.set('accept', accept);
  }

  const body =
    request.method === 'POST' ? await request.arrayBuffer() : undefined;

  try {
    const upstream = await fetch(targetUrl.toString(), {
      method: request.method,
      headers: forwardHeaders,
      body: body && body.byteLength > 0 ? body : undefined,
      cache: 'no-store',
      signal: request.signal,
    });

    const responseHeaders = new Headers();
    const upstreamContentType = upstream.headers.get('content-type');
    if (upstreamContentType) {
      responseHeaders.set('content-type', upstreamContentType);
    }
    const cacheControl = upstream.headers.get('cache-control');
    if (cacheControl) {
      responseHeaders.set('cache-control', cacheControl);
    }

    return new Response(upstream.body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: responseHeaders,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      return NextResponse.json(
        { success: false, message: 'Request aborted' },
        { status: 499 },
      );
    }
    return NextResponse.json(
      { success: false, message: 'Upstream backend request failed' },
      { status: 502 },
    );
  }
}

export const GET = handlePublicProxy;
export const POST = handlePublicProxy;
