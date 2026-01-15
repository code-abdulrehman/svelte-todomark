<script>
    import { ArrowLeft, Moon, Sun, Check } from "lucide-svelte";
    import { browser } from "$app/environment";
    let { data, form } = $props();

    $effect(() => {
        if (browser && data.user?.theme) {
            if (data.user.theme === "dark") {
                document.documentElement.classList.add("dark");
            } else {
                document.documentElement.classList.remove("dark");
            }
        }
    });
</script>

<div class="max-w-2xl mx-auto px-4 py-8 md:py-16">
    <header class="flex items-center gap-4 mb-12">
        <a href="/" class="p-2 rounded-full hover:bg-surface transition-colors">
            <ArrowLeft size={24} />
        </a>
        <h1 class="text-3xl font-extrabold tracking-tight">Settings</h1>
    </header>

    <section class="mb-12">
        <h2 class="text-sm font-bold uppercase tracking-widest opacity-40 mb-6">
            Appearance
        </h2>
        <form method="POST" action="?/updateProfile" class="space-y-4">
            <input type="hidden" name="name" value={data.user?.name || ""} />
            <div class="grid grid-cols-2 gap-4">
                <label class="cursor-pointer">
                    <input
                        type="radio"
                        name="theme"
                        value="light"
                        class="peer hidden"
                        checked={data.user?.theme === "light"}
                    />
                    <div
                        class="flex items-center justify-between p-4 rounded-xl bg-surface border-2 border-transparent peer-checked:border-accent transition-all"
                    >
                        <div class="flex items-center gap-3">
                            <Sun size={20} />
                            <span class="font-medium">Light</span>
                        </div>
                        <div
                            class="opacity-0 peer-checked:opacity-100 text-accent"
                        >
                            <Check size={18} />
                        </div>
                    </div>
                </label>

                <label class="cursor-pointer">
                    <input
                        type="radio"
                        name="theme"
                        value="dark"
                        class="peer hidden"
                        checked={data.user?.theme === "dark"}
                    />
                    <div
                        class="flex items-center justify-between p-4 rounded-xl bg-surface border-2 border-transparent peer-checked:border-accent transition-all"
                    >
                        <div class="flex items-center gap-3">
                            <Moon size={20} />
                            <span class="font-medium">Dark</span>
                        </div>
                        <div
                            class="opacity-0 peer-checked:opacity-100 text-accent"
                        >
                            <Check size={18} />
                        </div>
                    </div>
                </label>
            </div>

            <button
                type="submit"
                class="text-sm font-semibold text-accent hover:underline"
                >Apply Theme</button
            >
        </form>
    </section>

    <section>
        {
            data.user?.email
        }
        <h2 class="text-sm font-bold uppercase tracking-widest opacity-40 mb-6">
            Security
        </h2>
        <form
            method="POST"
            action="?/changePassword"
            class="space-y-4 bg-surface p-6 rounded-2xl"
        >
            <div>
                <label
                    for="currentPassword"
                    class="block text-sm font-medium mb-1 opacity-70"
                    >Current Password</label
                >
                <input
                    id="currentPassword"
                    name="currentPassword"
                    type="password"
                    required
                    class="w-full px-4 py-3 rounded-lg bg-background border-none focus:ring-1 focus:ring-accent outline-hidden"
                />
            </div>
            <div>
                <label
                    for="newPassword"
                    class="block text-sm font-medium mb-1 opacity-70"
                    >New Password</label
                >
                <input
                    id="newPassword"
                    name="newPassword"
                    type="password"
                    required
                    class="w-full px-4 py-3 rounded-lg bg-background border-none focus:ring-1 focus:ring-accent outline-hidden"
                />
            </div>

            {#if form?.message}
                <p class="text-red-500 text-sm">{form.message}</p>
            {/if}
            {#if form?.success}
                <p class="text-green-500 text-sm">Update successful!</p>
            {/if}

            <button
                type="submit"
                class="w-full py-3 bg-primary text-background font-bold rounded-lg hover:opacity-90 active:scale-98 transition-all"
            >
                Update Password
            </button>
        </form>
    </section>
</div>
