import { NextRequest, NextResponse } from 'next/server';

/**
 * Chat proxy — forwards requests from public-facing UI components
 * to the admin app's /api/chat endpoint.
 *
 * The frontend never calls the AI provider directly.
 * API keys live ONLY on the admin server.
 */
export async function POST(request: NextRequest) {
  const adminUrl = process.env.ADMIN_API_URL;
  const adminKey = process.env.ADMIN_API_KEY;

  if (!adminUrl || !adminKey) {
    return NextResponse.json(
      { success: false, error: 'Admin API is not configured on this server.' },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();

    // Strip any apiKey the client may have accidentally included
    const { apiKey: _dropped, config: _droppedConfig, ...safeBody } = body;
    void _dropped;
    void _droppedConfig;

    const response = await fetch(`${adminUrl}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${adminKey}`,
      },
      body: JSON.stringify(safeBody),
    });

    const data = await response.json();
    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    console.error('[Chat Proxy]', error);
    return NextResponse.json(
      { success: false, error: 'Failed to reach AI service.' },
      { status: 502 }
    );
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}
