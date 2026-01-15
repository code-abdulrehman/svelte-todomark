import { prisma } from '$lib/server/prisma';
import { createToken } from '$lib/server/auth';
import { fail, redirect } from '@sveltejs/kit';
import bcrypt from 'bcryptjs';

export const actions = {
    default: async ({ request, cookies }) => {
        const data = await request.formData();
        const email = data.get('email') as string;
        const password = data.get('password') as string;

        if (!email || !password) {
            return fail(400, { message: 'Missing fields' });
        }

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user) {
            return fail(400, { message: 'Invalid credentials' });
        }

        const valid = await bcrypt.compare(password, user.password);
        if (!valid) {
            return fail(400, { message: 'Invalid credentials' });
        }

        const token = createToken(user.id);
        cookies.set('token', token, {
            path: '/',
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            maxAge: 60 * 60 * 24 * 30
        });

        throw redirect(303, '/');
    }
};
