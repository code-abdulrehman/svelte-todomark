import * as Y from 'yjs';
import { IndexeddbPersistence } from 'y-indexeddb';

export interface Todo {
    id: string;
    text: string;
    completed: boolean;
    createdAt: number;
    updatedAt: number;
    parentId?: string | null;
    order: number;
    deleted?: boolean; // Soft delete for better multi-device sync
}

export type SyncStatus = 'online' | 'offline' | 'syncing' | 'synced' | 'error';

export function createTodoStore(userId: string) {
    const ydoc = new Y.Doc();

    let indexeddbProvider: any = null;
    if (typeof window !== 'undefined') {
        // @ts-ignore
        indexeddbProvider = new IndexeddbPersistence(`todo-${userId}`, ydoc);
    }

    const ytodos = ydoc.getMap<Todo>('todos');

    // State runes
    let items = $state<Todo[]>([]);
    let syncStatus = $state<SyncStatus>('offline');
    let lastSyncedAt = $state<number | null>(null);
    let isLoaded = $state(false);

    // Derivation for nested structure - Filter out DELETED items here
    let nestedTodos = $derived.by(() => {
        const activeItems = items.filter(t => !t.deleted);
        const map = new Map<string, Todo & { children: any[] }>();
        const roots: any[] = [];

        activeItems.forEach(todo => {
            map.set(todo.id, { ...todo, children: [] });
        });

        map.forEach(todo => {
            if (todo.parentId && map.has(todo.parentId)) {
                map.get(todo.parentId)!.children.push(todo);
            } else {
                roots.push(todo);
            }
        });

        const sortFn = (a: any, b: any) => (a.order || 0) - (b.order || 0) || a.createdAt - b.createdAt;
        roots.sort(sortFn);
        map.forEach(todo => todo.children.sort(sortFn));

        return roots;
    });

    function updateItems() {
        items = Array.from(ytodos.values());
    }

    ytodos.observe(() => {
        updateItems();
        if (typeof window !== 'undefined' && isLoaded) {
            syncWithServer();
        }
    });

    if (indexeddbProvider) {
        indexeddbProvider.on('synced', async () => {
            updateItems();
            syncStatus = navigator.onLine ? 'online' : 'offline';
            await pullFromServer();
            isLoaded = true;
            syncWithServer();
        });
    } else {
        isLoaded = true;
    }

    async function pullFromServer() {
        if (typeof navigator !== 'undefined' && !navigator.onLine) return;

        try {
            const response = await fetch('/api/sync');
            if (response.ok) {
                const { todos } = await response.json();

                ydoc.transact(() => {
                    for (const todo of todos) {
                        const local = ytodos.get(todo.id);
                        const serverUpdatedAt = new Date(todo.updatedAt).getTime();

                        const validServerTime = isNaN(serverUpdatedAt) ? Date.now() : serverUpdatedAt;

                        // Only apply server state if it's strictly newer
                        if (!local || validServerTime > (local.updatedAt || 0)) {
                            ytodos.set(todo.id, {
                                ...todo,
                                createdAt: new Date(todo.createdAt).getTime() || Date.now(),
                                updatedAt: validServerTime,
                                deleted: todo.deleted || false
                            });
                        }
                    }
                });
                updateItems();
            }
        } catch (err) {
            console.error('Failed to pull from server', err);
        }
    }

    async function syncWithServer() {
        if (typeof navigator !== 'undefined' && !navigator.onLine) {
            syncStatus = 'offline';
            return;
        }

        if (!isLoaded) return;

        syncStatus = 'syncing';
        try {
            const response = await fetch('/api/sync', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ todos: Array.from(ytodos.values()) })
            });

            if (response.ok) {
                syncStatus = 'synced';
                lastSyncedAt = Date.now();
            } else {
                syncStatus = 'error';
            }
        } catch (err) {
            console.error('Failed to sync', err);
            syncStatus = 'error';
        }
    }

    if (typeof window !== 'undefined') {
        window.addEventListener('online', () => {
            syncStatus = 'online';
            pullFromServer().then(() => syncWithServer());
        });
        window.addEventListener('offline', () => {
            syncStatus = 'offline';
        });

        const pollInterval = setInterval(() => {
            if (document.visibilityState === 'visible' && navigator.onLine) {
                pullFromServer();
            }
        }, 30000);
    }

    return {
        get items() { return items; },
        get nested() { return nestedTodos; },
        get status() { return syncStatus; },
        get lastSynced() { return lastSyncedAt; },
        get isLoaded() { return isLoaded; },
        refresh: () => pullFromServer(),

        add: (text: string, parentId: string | null = null) => {
            const id = crypto.randomUUID();
            const siblings = items.filter(t => t.parentId === parentId && !t.deleted);
            const maxOrder = siblings.reduce((max, t) => Math.max(max, t.order || 0), -1);

            const now = Date.now();
            const todo: Todo = {
                id,
                text,
                completed: false,
                createdAt: now,
                updatedAt: now,
                parentId,
                order: maxOrder + 1,
                deleted: false
            };
            ytodos.set(id, todo);
        },
        toggle: (id: string) => {
            const todo = ytodos.get(id);
            if (todo) {
                ytodos.set(id, { ...todo, completed: !todo.completed, updatedAt: Date.now() });
            }
        },
        delete: (id: string) => {
            // SOFT DELETE RECURSIVELY
            const now = Date.now();
            const toMarkDeleted = [id];
            let i = 0;
            while (i < toMarkDeleted.length) {
                const currentId = toMarkDeleted[i];
                items.forEach(t => {
                    if (t.parentId === currentId && !t.deleted) toMarkDeleted.push(t.id);
                });
                i++;
            }

            ydoc.transact(() => {
                toMarkDeleted.forEach(dId => {
                    const todo = ytodos.get(dId);
                    if (todo) {
                        ytodos.set(dId, { ...todo, deleted: true, updatedAt: now });
                    }
                });
            });
        },
        edit: (id: string, text: string) => {
            const todo = ytodos.get(id);
            if (todo) {
                ytodos.set(id, { ...todo, text, updatedAt: Date.now() });
            }
        },
        reorder: (parentId: string | null, reorderedItems: any[]) => {
            const now = Date.now();
            ydoc.transact(() => {
                reorderedItems.forEach((item, index) => {
                    const original = ytodos.get(item.id);
                    if (original) {
                        if (original.order !== index || original.parentId !== parentId) {
                            ytodos.set(item.id, {
                                ...original,
                                parentId,
                                order: index,
                                updatedAt: now
                            });
                        }
                    }
                });
            });
        }
    };
}
