// Filters the list on /archives/. Accents are ignored, so "cai dat" finds "cài đặt".
const input = document.getElementById("q");
const found = document.getElementById("found");
const rows = [...document.querySelectorAll(".rows li")];
const years = [...document.querySelectorAll(".year")];
const simplify = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
let index;

async function search() {
  const words = simplify(input.value).split(/\s+/).filter(Boolean);
  if (words.length) {
    try {
      index ??= fetch("/search.json").then((r) => (r.ok ? r.json() : Promise.reject()));
      index = await index;
    } catch {
      index = undefined;
      found.textContent = "Search couldn't load. Check your connection and try again.";
      return;
    }
  }
  let count = 0;
  for (const row of rows) {
    const match = words.every((word) => index[row.dataset.url]?.includes(word));
    row.hidden = !match;
    count += match;
  }
  for (const year of years) year.hidden = !year.querySelector("li:not([hidden])");
  found.textContent = words.length ? (count ? `${count} found` : "No posts match. Try fewer or shorter words.") : "";
  history.replaceState(null, "", words.length ? `?q=${encodeURIComponent(input.value)}` : location.pathname);
}
input.addEventListener("input", search);
input.value = new URLSearchParams(location.search).get("q") ?? "";
if (input.value) search();
