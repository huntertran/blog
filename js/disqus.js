// The older comments live on Disqus. It loads only when asked for.
const button = document.getElementById("load-disqus");
button?.addEventListener("click", () => {
  const { path } = button.dataset;
  window.disqus_config = function () {
    this.page.url = `https://huntertran.ca/${path}`;
    this.page.identifier = path;
  };
  const thread = Object.assign(document.createElement("div"), { id: "disqus_thread" });
  button.replaceWith(thread);
  const script = Object.assign(document.createElement("script"), { src: "https://huntertran-blog.disqus.com/embed.js" });
  script.onerror = () => (thread.textContent = "Disqus couldn't load. An ad blocker may be stopping it.");
  document.body.append(script);
});
