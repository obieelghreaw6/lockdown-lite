import jwt from 'jsonwebtoken';
const secret = process.env.JWT_SECRET!;
export const sign = (id: string) => jwt.sign({ id }, secret, { expiresIn: '1h' });
export const who = (t: string) => jwt.verify(t, secret);
