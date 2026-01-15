import { verifyToken } from '$lib/server/auth';
import { prisma } from '$lib/server/prisma';
import type { Handle } from '@sveltejs/kit';

export const handle: Handle = async ({ event, resolve }) => {
    const token = event.cookies.get('token');

    if (token) {
        const decoded = verifyToken(token);
        if (decoded) {
            const user = await prisma.user.findUnique({
                where: { id: decoded.userId },
                select: { id: true, email: true, name: true, theme: true }
            });
            if (user) {
                event.locals.user = user;
            }
        }
    }

    const response = await resolve(event);
    return response;
};
