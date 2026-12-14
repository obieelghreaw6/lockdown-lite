import OpenAI from 'openai';
import { Ratelimit } from '@upstash/ratelimit';
import { getUser } from '@/lib/session';
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const limiter = new Ratelimit({ limiter: Ratelimit.slidingWindow(20, '1 h') });

export async function POST(req: Request) {
  const user = await getUser(req);
  if (!user) return new Response('Unauthorized', { status: 401 });
  const { success } = await limiter.limit(user.id);
  if (!success) return new Response('Too many requests', { status: 429 });
  const { messages } = await req.json();
  const completion = await openai.chat.completions.create({ model: 'gpt-4o', messages, max_tokens: 600 });
  return Response.json(completion.choices[0].message);
}
