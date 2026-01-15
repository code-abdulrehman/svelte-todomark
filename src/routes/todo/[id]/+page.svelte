<script lang="ts">
    import { fade, fly } from "svelte/transition";
    import {
        CheckCircle,
        Circle,
        Trash2,
        ArrowLeft,
        Plus,
        CornerDownRight,
    } from "lucide-svelte";
    import { page } from "$app/state";
    import { browser } from "$app/environment";
    import { createTodoStore } from "$lib/stores/todo-store.svelte";
    import { dndzone, type DndEvent } from "svelte-dnd-action";
    import { flip } from "svelte/animate";
    import { GripVertical } from "lucide-svelte";

    let { data } = $props();
    const parentId = page.params.id;

    let store = $state<any>(null);
    let newSubTodoText = $state("");

    $effect(() => {
        if (browser && data.user && !store) {
            store = createTodoStore(data.user.id);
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

    // Find current parent
    let currentTodo = $derived(
        store?.items.find((t: any) => t.id === parentId),
    );
    // Find only immediate children for this page
    let subTodos = $derived(
        store?.items
            .filter((t: any) => t.parentId === parentId && !t.deleted)
            .sort((a: any, b: any) => a.order - b.order),
    );

    $effect(() => {
        if (currentTodo?.deleted) {
            window.history.back();
        }
    });

    function handleAddSubTodo(e: Event) {
        e.preventDefault();
        if (newSubTodoText.trim() && store) {
            store.add(newSubTodoText.trim(), parentId);
            newSubTodoText = "";
        }
    }

    function goBack() {
        window.history.back();
    }

    let isDragging = $state(false);
    let localSubTodos = $state<any[]>([]);

    $effect(() => {
        if (subTodos && !isDragging) {
            localSubTodos = $state.snapshot(subTodos);
        }
    });

    function handleDndConsider(e: CustomEvent<DndEvent<any>>) {
        isDragging = true;
        localSubTodos = e.detail.items;
    }

    function handleDndFinalize(e: CustomEvent<DndEvent<any>>) {
        isDragging = false;
        localSubTodos = e.detail.items;
        if (store) {
            store.reorder(parentId, localSubTodos);
        }
    }
</script>

<svelte:head>
    <title>Sub-tasks - {currentTodo?.text || "Loading..."}</title>
</svelte:head>

<div class="max-w-2xl mx-auto px-4 py-8 md:py-16">
    <header class="flex items-center gap-4 mb-12">
        <button
            onclick={goBack}
            class="p-2 rounded-full hover:bg-surface transition-colors"
        >
            <ArrowLeft size={24} />
        </button>
        <div class="flex flex-col">
            <h1 class="text-sm font-bold uppercase tracking-widest opacity-40">
                Sub-tasks for
            </h1>
            <h2
                class="text-2xl font-extrabold tracking-tight truncate max-w-md"
            >
                {currentTodo?.text || "..."}
            </h2>
        </div>
    </header>

    <form onsubmit={handleAddSubTodo} class="relative mb-12">
        <input
            type="text"
            bind:value={newSubTodoText}
            placeholder="Add a sub-task..."
            class="w-full pl-14 pr-6 py-5 bg-surface rounded-2xl border-none focus:ring-2 focus:ring-accent outline-hidden text-lg transition-all shadow-sm"
        />
        <div class="absolute left-5 top-1/2 -translate-y-1/2 opacity-30">
            <Plus size={24} />
        </div>
    </form>

    <div
        class="space-y-3 min-h-[50px]"
        use:dndzone={{
            items: localSubTodos,
            flipDurationMs: 300,
            dropTargetStyle: {},
        }}
        onconsider={handleDndConsider}
        onfinalize={handleDndFinalize}
    >
        {#if store}
            {#each localSubTodos as todo (todo.id)}
                <div
                    animate:flip={{ duration: 300 }}
                    class="group flex items-center gap-4 p-5 bg-surface rounded-2xl border border-transparent hover:border-border transition-all duration-200"
                >
                    <div
                        class="cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-30 transition-opacity"
                    >
                        <GripVertical size={18} />
                    </div>

                    <button
                        onclick={() => store.toggle(todo.id)}
                        class="flex-shrink-0 transition-transform active:scale-90"
                    >
                        {#if todo.completed}
                            <div class="text-accent">
                                <CheckCircle
                                    size={24}
                                    fill="currentColor"
                                    strokeWidth={1}
                                />
                            </div>
                        {:else}
                            <div class="opacity-30">
                                <Circle size={24} />
                            </div>
                        {/if}
                    </button>

                    <span
                        class="flex-grow text-lg transition-all duration-300 {todo.completed
                            ? 'opacity-30 line-through'
                            : 'opacity-90'}"
                    >
                        {todo.text}
                    </span>

                    <button
                        onclick={() => store.delete(todo.id)}
                        class="opacity-0 group-hover:opacity-100 p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg transition-all"
                    >
                        <Trash2 size={18} />
                    </button>
                </div>
            {:else}
                <div class="text-center py-20 opacity-20">
                    <p class="text-lg font-medium">No sub-tasks yet.</p>
                </div>
            {/each}
        {/if}
    </div>
</div>
