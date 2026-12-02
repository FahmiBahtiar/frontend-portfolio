import { NextResponse } from 'next/server';
import { proxyToBackend } from '@/lib/admin-proxy';

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  let body: { reply?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, message: 'Invalid JSON payload' },
      { status: 400 },
    );
  }
  return proxyToBackend(`/contact-messages/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify({ reply: body?.reply, status: 'replied' }),
  });
}
