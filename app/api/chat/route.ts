import { NextRequest } from 'next/server';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { baseUrl, apiKey, model, messages } = body ?? {};
    if (!baseUrl || !apiKey || !model || !Array.isArray(messages)) {
      return Response.json({ error: 'Informe Base URL, API Key, modelo e mensagens.' }, { status: 400 });
    }
    const normalizedBase = String(baseUrl).trim().replace(/\/+$/, '');
    const endpoint = normalizedBase.endsWith('/chat/completions')
      ? normalizedBase
      : `${normalizedBase}/chat/completions`;
    const upstream = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ model, messages, stream: true }),
      cache: 'no-store',
    });
    if (!upstream.ok) {
      const detail = await upstream.text();
      return Response.json({ error: detail || `O provedor respondeu com HTTP ${upstream.status}.` }, { status: upstream.status });
    }
    if (!upstream.body) return Response.json({ error: 'O provedor não retornou um fluxo de dados.' }, { status: 502 });
    return new Response(upstream.body, {
      headers: {
        'Content-Type': upstream.headers.get('content-type') || 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        'X-Accel-Buffering': 'no',
      },
    });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : 'Falha ao conectar ao provedor.' }, { status: 500 });
  }
}
