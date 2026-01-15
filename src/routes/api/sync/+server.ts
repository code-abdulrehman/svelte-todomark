import { prisma } from '$lib/server/prisma';
import { json } from '@sveltejs/kit';

export async function GET({ locals }) {
    if (!locals.user) {
        return json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Fetch everything including soft-deleted items so clients can sync the deletion
    const todos = await prisma.todo.findMany({
        where: { userId: locals.user.id },
        orderBy: { createdAt: 'asc' }
    });

    return json({ todos });
}

export async function POST({ request, locals }) {
    if (!locals.user) {
        return json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { todos } = await request.json();

    if (!Array.isArray(todos)) {
        return json({ error: 'Invalid data' }, { status: 400 });
    }

    try {
        const dbTodos = await prisma.todo.findMany({
            where: { userId: locals.user.id },
        });
        const dbMap = new Map(dbTodos.map(t => [t.id, t]));

        await prisma.$transaction(async (tx) => {
            for (const incoming of todos) {
                const existing = dbMap.get(incoming.id);

                let incomingUpdateAt = new Date(incoming.updatedAt);
                if (isNaN(incomingUpdateAt.getTime())) {
                    incomingUpdateAt = new Date();
                }

                // SOFT DELETE & LATEST WINS
                // Only update if it doesn't exist OR incoming is strictly newer
                if (!existing || incomingUpdateAt > existing.updatedAt) {
                    await tx.todo.upsert({
                        where: { id: incoming.id },
                        update: {
                            text: incoming.text,
                            completed: incoming.completed,
                            deleted: incoming.deleted || false,
                            parentId: incoming.parentId || null,
                            order: incoming.order || 0,
                            updatedAt: incomingUpdateAt
                        },
                        create: {
                            id: incoming.id,
                            text: incoming.text,
                            completed: incoming.completed,
                            deleted: incoming.deleted || false,
                            parentId: incoming.parentId || null,
                            order: incoming.order || 0,
                            userId: locals.user.id,
                            updatedAt: incomingUpdateAt
                        },
                    });
                }
            }

            // We NO LONGER deleteMany based on incoming request.
            // Deletions are handled by the 'deleted' flag syncing.
            // This prevents Browser 90 from deleting items it hasn't seen yet.
        });

        const refreshedTodos = await prisma.todo.findMany({
            where: { userId: locals.user.id },
            orderBy: { createdAt: 'asc' }
        });

        return json({ todos: refreshedTodos });
    } catch (error) {
        console.error('Sync error:', error);
        return json({ error: 'Sync failed' }, { status: 500 });
    }
}
