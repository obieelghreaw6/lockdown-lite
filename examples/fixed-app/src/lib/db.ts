import { Pool } from 'pg';
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

export async function findUser(email: string) {
  return pool.query('SELECT * FROM users WHERE email = $1', [email]);
}
