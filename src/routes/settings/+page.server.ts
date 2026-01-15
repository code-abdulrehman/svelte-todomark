import { prisma } from '$lib/server/prisma';
import { fail } from '@sveltejs/kit';
import bcrypt from 'bcryptjs';

export const actions = {
    updateProfile: async ({ request, locals }) => {
        if (!locals.user) return fail(401);

        const data = await request.formData();
        const name = data.get('name') as string;
        const theme = data.get('theme') as string;

        await prisma.user.update({
            where: { id: locals.user.id },
            data: { name, theme }
        });

        return { success: true };
    },
    changePassword: async ({ request, locals }) => {
        if (!locals.user) return fail(401);

        const data = await request.formData();
        const currentPassword = data.get('currentPassword') as string;
        const newPassword = data.get('newPassword') as string;

        const user = await prisma.user.findUnique({ where: { id: locals.user.id } });
        if (!user) return fail(401);

        const valid = await bcrypt.compare(currentPassword, user.password);
        if (!valid) {
            return fail(400, { message: 'Current password incorrect' });
        }

        const hashedPassword = await bcrypt.hash(newPassword, 10);
        await prisma.user.update({
            where: { id: locals.user.id },
            data: { password: hashedPassword }
        });

        return { success: true };
    }
};
