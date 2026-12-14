import { createServerClient } from '@/lib/supabase-server';

export async function POST(req: Request) {
  const db = await createServerClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) return new Response('Unauthorized', { status: 401 });
  const { body } = await req.json();
  const { data } = await db.from('notes').insert({ body: String(body).slice(0, 2000), user_id: user.id }).select();
  return Response.json(data);
}
