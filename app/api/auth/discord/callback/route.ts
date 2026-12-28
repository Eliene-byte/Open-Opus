import { NextRequest } from 'next/server';
import { originOf } from '../../../../lib/origin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const origin = originOf(request);
  const fail = (motivo: string) => Response.redirect(`${origin}/?auth=erro&motivo=${motivo}`, 302);

  const clientId = process.env.DISCORD_CLIENT_ID;
  const clientSecret = process.env.DISCORD_CLIENT_SECRET;
  if (!clientId || !clientSecret) return fail('configuracao');

  const code = request.nextUrl.searchParams.get('code');
  const state = request.nextUrl.searchParams.get('state');
  const cookieState = request.cookies.get('op_oauth_state')?.value;
  if (!code || !state || !cookieState || state !== cookieState) return fail('estado');

  try {
    const tokenResponse = await fetch('https://discord.com/api/v10/oauth2/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: 'authorization_code',
        code,
        redirect_uri: `${origin}/api/auth/discord/callback`,
      }),
      cache: 'no-store',
    });
    if (!tokenResponse.ok) return fail('token');
    const token = (await tokenResponse.json()) as { access_token?: string };
    if (!token.access_token) return fail('token');

    const meResponse = await fetch('https://discord.com/api/v10/users/@me', {
      headers: { Authorization: `Bearer ${token.access_token}` },
      cache: 'no-store',
    });
    if (!meResponse.ok) return fail('usuario');
    const me = (await meResponse.json()) as {
      id: string;
      username: string;
      global_name: string | null;
      avatar: string | null;
    };

    const defaultIndex = Number((BigInt(me.id) / BigInt(4194304)) % BigInt(6));
    const avatar = me.avatar
      ? `https://cdn.discordapp.com/avatars/${me.id}/${me.avatar}.png?size=64`
      : `https://cdn.discordapp.com/embed/avatars/${defaultIndex}.png`;
    const name = me.global_name || me.username;
    const payload = Buffer.from(JSON.stringify({ id: me.id, n: name, a: avatar }), 'utf8').toString('base64url');

    return new Response(null, {
      status: 302,
      headers: {
        Location: `${origin}/?auth=discord&user=${payload}`,
        'Set-Cookie': 'op_oauth_state=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax',
      },
    });
  } catch {
    return fail('excecao');
  }
}
