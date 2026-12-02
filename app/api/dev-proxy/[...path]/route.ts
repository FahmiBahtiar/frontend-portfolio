import { NextRequest, NextResponse } from 'next/server';
import { INTERNAL_API_URL } from '@/lib/config';

export const dynamic = 'force-dynamic';

const ALLOWED_METHODS = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']);

async function handleProxy(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> },
) {
  if (process.env.NODE_ENV !== 'development') {
    return NextResponse.json(
      { success: false, message: 'Not found' },
      { status: 404 },
    );
  }

  if (!ALLOWED_METHODS.has(request.method)) {
    return NextResponse.json(
      { success: false, message: 'Method not allowed' },
      { status: 405 },
    );
  }

  const { path } = await context.params;
  if (!path || path.length === 0 || path.some((seg) => seg === '..' || seg === '.')) {
    return NextResponse.json(
      { success: false, message: 'Invalid proxy path' },
      { status: 400 },
    );
  }

  let targetUrl: URL;
  try {
    const baseUrl = new URL(INTERNAL_API_URL);
    const joinedPath = path.map((seg) => encodeURIComponent(seg)).join('/');
    targetUrl = new URL(`/${joinedPath}${request.nextUrl.search}`, baseUrl);
    if (targetUrl.origin !== baseUrl.origin) {
      return NextResponse.json(
        { success: false, message: 'Invalid proxy target' },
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

  const hasBody = request.method !== 'GET' && request.method !== 'HEAD';
  const body = hasBody ? await request.arrayBuffer() : undefined;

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

export const GET = handleProxy;
export const POST = handleProxy;
export const PUT = handleProxy;
export const PATCH = handleProxy;
export const DELETE = handleProxy;
