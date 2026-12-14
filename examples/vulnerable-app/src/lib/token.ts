import jwt from 'jsonwebtoken';
export const sign = (id: string) => jwt.sign({ id, admin: true }, 'secret');
export const who = (t: string) => jwt.decode(t);
