<script>
    let { form } = $props();
</script>

<div class="flex items-center justify-center min-h-screen p-4">
    <div class="w-full max-w-sm">
        <h1 class="text-3xl font-extrabold mb-8 text-center tracking-tight">
            Create Account
        </h1>

        <form method="POST" class="space-y-4">
            <div>
                <label
                    for="name"
                    class="block text-sm font-medium mb-1 opacity-70"
                    >Name</label
                >
                <input
                    id="name"
                    name="name"
                    type="text"
                    placeholder="Your name"
                    class="w-full px-4 py-3 rounded-lg bg-surface border-none focus:ring-1 focus:ring-accent outline-hidden transition-all"
                />
            </div>
            <div>
                <label
                    for="email"
                    class="block text-sm font-medium mb-1 opacity-70"
                    >Email</label
                >
                <input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="email@example.com"
                    required
                    class="w-full px-4 py-3 rounded-lg bg-surface border-none focus:ring-1 focus:ring-accent outline-hidden transition-all"
                />
            </div>
            <div>
                <label
                    for="password"
                    class="block text-sm font-medium mb-1 opacity-70"
                    >Password</label
                >
                <input
                    id="password"
                    name="password"
                    type="password"
                    placeholder="••••••••"
                    required
                    class="w-full px-4 py-3 rounded-lg bg-surface border-none focus:ring-1 focus:ring-accent outline-hidden transition-all"
                />
            </div>

            {#if form?.message}
                <p class="text-red-500 text-sm">{form.message}</p>
            {/if}

            <button
                type="submit"
                class="w-full py-4 bg-primary text-background font-bold rounded-lg hover:opacity-90 active:scale-98 transition-all duration-200 mt-4"
            >
                Sign Up
            </button>
        </form>

        <p class="mt-6 text-center text-sm opacity-60">
            Already have an account?
            <a href="/login" class="text-accent font-semibold hover:underline"
                >Log in</a
            >
        </p>
    </div>
</div>
