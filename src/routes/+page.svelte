<script lang="ts">
    import { fade, fly, slide } from "svelte/transition";
    import { createTodoStore } from "$lib/stores/todo-store.svelte";
    import {
        Plus,
        Trash2,
        CheckCircle,
        Circle,
        LogOut,
        Settings as SettingsIcon,
        Cloud,
        CloudOff,
        CloudSync,
        Wifi,
        WifiOff,
        CornerDownRight,
        RefreshCw,
        User,
        ChevronRight,
        ListTodo,
    } from "lucide-svelte";
    import { goto } from "$app/navigation";
    import { browser } from "$app/environment";
    import {
        dndzone,
        SOURCES,
        TRIGGERS,
        type DndEvent,
    } from "svelte-dnd-action";
    import { flip } from "svelte/animate";
    import { GripVertical } from "lucide-svelte";

    let { data } = $props();

    let store = $state<any>(null);
    let newTodoText = $state("");
    let isRefreshing = $state(false);

    $effect(() => {
        if (browser && data.user && !store) {
            store = createTodoStore(data.user.id);
        }

        if (browser && !data.user) {
            goto("/login");
        }

        // Theme sync
        if (browser && data.user?.theme) {
            if (data.user.theme === "dark") {
                document.documentElement.classList.add("dark");
            } else {
                document.documentElement.classList.remove("dark");
            }
        }
    });

    async function handleRefresh() {
        if (!store || isRefreshing) return;
        isRefreshing = true;
        try {
            await store.refresh();
        } finally {
            setTimeout(() => (isRefreshing = false), 600);
        }
    }

    function handleAddTodo(e: Event) {
        e.preventDefault();
        if (newTodoText.trim() && store) {
            store.add(newTodoText.trim());
            newTodoText = "";
        }
    }

    function logout() {
        window.location.href = "/logout";
    }

    let isDragging = $state(false);
    let localNested = $state<any[]>([]);

    $effect(() => {
        if (store?.nested && !isDragging) {
            // Using a simpler clone to ensure reactivity is preserved but items are static during drag
            localNested = JSON.parse(JSON.stringify(store.nested));
        }
    });

    // Recursive function to update items in a nested structure
    function updateNestedItems(
        list: any[],
        parentId: string | null,
        newItems: any[],
    ): boolean {
        if (parentId === null) {
            localNested = newItems;
            return true;
        }
        for (let item of list) {
            if (item.id === parentId) {
                item.children = newItems;
                return true;
            }
            if (
                item.children &&
                updateNestedItems(item.children, parentId, newItems)
            ) {
                return true;
            }
        }
        return false;
    }

    // DND Handlers
    function handleDndConsider(
        e: CustomEvent<DndEvent<any>>,
        parentId: string | null = null,
    ) {
        isDragging = true;
        updateNestedItems(localNested, parentId, e.detail.items);
    }

    function handleDndFinalize(
        e: CustomEvent<DndEvent<any>>,
        parentId: string | null = null,
    ) {
        isDragging = false;
        const { items: newItems } = e.detail;
        updateNestedItems(localNested, parentId, newItems);

        if (store) {
            store.reorder(parentId, newItems);
        }
    }
</script>

{#snippet todoItem(todo)}
    <div class="group flex flex-col gap-1">
        <div
            class="flex items-center gap-3 p-5 bg-surface rounded-3xl border border-transparent hover:border-border transition-all duration-200"
        >
            <div
                class="cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-30 transition-opacity"
            >
                <GripVertical size={20} />
            </div>

            <button
                onclick={(e) => {
                    e.stopPropagation();
                    store.toggle(todo.id);
                }}
                class="flex-shrink-0 transition-transform active:scale-90"
            >
                {#if todo.completed}
                    <div class="text-accent">
                        <CheckCircle
                            size={28}
                            fill="currentColor"
                            strokeWidth={1}
                        />
                    </div>
                {:else}
                    <div class="opacity-30">
                        <Circle size={28} />
                    </div>
                {/if}
            </button>

            <button
                onclick={() => goto(`/todo/${todo.id}`)}
                class="flex-grow flex flex-col items-start text-left"
            >
                <span
                    class="text-xl font-semibold transition-all duration-300 {todo.completed
                        ? 'opacity-30 line-through'
                        : 'opacity-90'}"
                >
                    {todo.text}
                </span>

                {#if todo.children && todo.children.length > 0}
                    <div
                        class="flex items-center gap-1.5 mt-1 px-2 py-0.5 rounded-full bg-accent/10 text-accent text-[10px] font-bold uppercase tracking-wider"
                    >
                        <ListTodo size={12} />
                        <span>{todo.children.length} sub-tasks</span>
                    </div>
                {/if}
            </button>

            <div
                class="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity"
            >
                <button
                    onclick={() => store.delete(todo.id)}
                    class="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-xl transition-all"
                >
                    <Trash2 size={20} />
                </button>
                <ChevronRight size={20} class="opacity-20" />
            </div>
        </div>
    </div>
{/snippet}

<svelte:head>
    <title>TodoMark - Tasks</title>
</svelte:head>

<div class="max-w-2xl mx-auto px-4 py-8 md:py-16">
    <header class="flex justify-between items-start mb-14">
        <div>
            <div class="flex items-center gap-3 mb-1">
                <h1 class="text-5xl font-black tracking-tight">Today</h1>
                <button
                    onclick={handleRefresh}
                    class="p-2 mt-2 rounded-full hover:bg-surface transition-all active:scale-90 {isRefreshing
                        ? 'animate-spin text-accent'
                        : 'opacity-40 hover:opacity-100'}"
                >
                    <RefreshCw size={24} />
                </button>
            </div>

            <div class="flex flex-col gap-1">
                <div
                    class="flex items-center gap-2 text-sm opacity-50 font-semibold tracking-tight"
                >
                    <User size={14} />
                    <span>{data.user?.email}</span>
                </div>

                {#if store}
                    <div
                        class="flex items-center gap-1.5 px-3 py-1 mt-2 w-fit rounded-full bg-surface/50 text-[10px] font-bold uppercase tracking-widest"
                    >
                        {#if store.status === "synced"}
                            <Wifi size={12} class="text-green-500" />
                            <span class="opacity-60">Synced</span>
                        {:else if store.status === "syncing"}
                            <CloudSync
                                size={12}
                                class="animate-spin text-accent"
                            />
                            <span class="opacity-60 text-accent"
                                >Syncing...</span
                            >
                        {:else if store.status === "offline"}
                            <WifiOff size={12} class="text-secondary" />
                            <span class="opacity-60">Offline</span>
                        {:else if store.status === "error"}
                            <CloudOff size={12} class="text-red-500" />
                            <span class="opacity-60 text-red-500">Error</span>
                        {:else}
                            <Cloud size={12} class="opacity-40" />
                            <span class="opacity-60">Checking...</span>
                        {/if}
                    </div>
                {/if}
            </div>
        </div>

        <div class="flex gap-3">
            <a
                href="/settings"
                class="p-3 rounded-full bg-surface/50 hover:bg-surface transition-colors"
                title="Settings"
            >
                <SettingsIcon size={24} />
            </a>
            <button
                onclick={logout}
                class="p-3 rounded-full bg-surface/50 hover:bg-surface transition-colors text-red-500"
                title="Logout"
            >
                <LogOut size={24} />
            </button>
        </div>
    </header>

    <form onsubmit={handleAddTodo} class="relative mb-14 group">
        <input
            type="text"
            bind:value={newTodoText}
            placeholder="What's on your mind?"
            class="w-full pl-14 pr-7 py-6 bg-surface rounded-3xl border-none focus:ring-2 focus:ring-accent outline-hidden text-xl transition-all shadow-sm font-medium"
        />
        <div class="absolute left-6 top-1/2 -translate-y-1/2 opacity-30">
            <Plus size={28} />
        </div>
    </form>

    <div
        class="space-y-4 min-h-[100px]"
        use:dndzone={{
            items: localNested,
            flipDurationMs: 300,
            type: "root",
            dropTargetStyle: {},
        }}
        onconsider={(e) => handleDndConsider(e)}
        onfinalize={(e) => handleDndFinalize(e)}
    >
        {#if store}
            {#each localNested as todo (todo.id)}
                <div animate:flip={{ duration: 300 }}>
                    {@render todoItem(todo)}
                </div>
            {:else}
                <div class="text-center py-24 opacity-30" in:fade>
                    <p class="text-2xl font-bold italic tracking-tight">
                        "Focus is a matter of deciding what things you're not
                        going to do."
                    </p>
                    <p
                        class="mt-2 text-sm font-bold uppercase tracking-widest opacity-60"
                    >
                        Steve Jobs
                    </p>
                </div>
            {/each}
        {:else}
            <div class="flex justify-center py-24">
                <div
                    class="animate-spin rounded-full h-10 w-10 border-b-2 border-accent"
                ></div>
            </div>
        {/if}
    </div>
</div>
