import { db } from '@/lib/db';

export async function POST(req: Request) {
  const lead = await req.json();
  await db.from('leads').insert(lead);
  return Response.json({ ok: true });
}
