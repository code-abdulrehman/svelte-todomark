<script>
  import "./layout.css";
  import { browser } from "$app/environment";
  let { children, data } = $props();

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

<div
  class="min-h-screen bg-background text-primary transition-colors duration-300"
>
  {@render children()}
</div>
