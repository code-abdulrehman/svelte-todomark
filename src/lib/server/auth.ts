import jwt from 'jsonwebtoken';
import { JWT_SECRET } from '$env/static/private';

export function createToken(userId: string) {
    return jwt.sign({ userId }, JWT_SECRET, { expiresIn: '30d' });
}

export function verifyToken(token: string) {
    try {
        return jwt.verify(token, JWT_SECRET) as { userId: string };
    } catch {
        return null;
    }
}
