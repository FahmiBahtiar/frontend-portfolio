import { NextResponse } from 'next/server';
import { INTERNAL_API_URL } from '@/lib/config';


// Use new Supabase backend endpoint
const BACKEND_URL = INTERNAL_API_URL;

export async function GET() {
  try {
    // Supabase backend endpoint (new)
    const response = await fetch(`${BACKEND_URL}/contact-info`, {
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) {
      throw new Error('Failed to fetch contact information');
    }

    // Data from Supabase already uses 'id', no _id transform needed
    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Error fetching contact information:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch contact information' },
      { status: 500 }
    );
  }
}