import { createClient } from '@supabase/supabase-js';
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);

export async function POST(req: Request) {
  const body = await req.json();
  const { data } = await db.from('notes').insert(body).select();
  return Response.json(data);
}

export async function DELETE(req: Request) {
  const { id } = await req.json();
  await db.from('notes').delete().eq('id', id);
  return Response.json({ ok: true });
}
