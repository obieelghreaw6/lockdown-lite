'use client';
import { useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';

const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

export default function AdminPanel({ bio }: { bio: string }) {
  const [ok, setOk] = useState(false);
  useEffect(() => { setOk(localStorage.getItem('isAdmin') === 'true'); }, []);
  if (!ok) return null;
  return <div dangerouslySetInnerHTML={{ __html: bio }} />;
}
