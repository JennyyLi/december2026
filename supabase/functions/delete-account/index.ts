// Permanently delete the signed-in user's account (FR-020; contracts/database.md).
// Deleting the auth user cascades to every field, option and answer they own.
// Uses the Auth REST API directly, so the function has no dependencies.

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const authorization = req.headers.get('Authorization') ?? '';
  if (!/^Bearer\s+\S+/i.test(authorization)) return json({ error: 'Not signed in' }, 401);

  const url = Deno.env.get('SUPABASE_URL')!;
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? serviceKey;

  // Who is calling? Ask Auth with the caller's own token.
  const me = await fetch(`${url}/auth/v1/user`, {
    headers: { Authorization: authorization, apikey: anonKey },
  });
  if (!me.ok) return json({ error: 'Not signed in' }, 401);
  const { id } = (await me.json()) as { id?: string };
  if (!id) return json({ error: 'Not signed in' }, 401);

  // Delete that user with admin rights (the service-role key never leaves the server).
  const del = await fetch(`${url}/auth/v1/admin/users/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${serviceKey}`, apikey: serviceKey },
  });
  if (!del.ok) {
    console.error('delete-account failed', del.status, await del.text());
    return json({ error: 'Could not delete account' }, 500);
  }
  return new Response(null, { status: 204, headers: corsHeaders });
});

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}
