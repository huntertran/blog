// Marks the section being read in the post's navigation.
const links = [...document.querySelectorAll(".sections a, .contents a")];
const targets = links.map((a) => document.getElementById(decodeURIComponent(a.hash.slice(1))));
const shown = (el) => el?.getClientRects().length > 0; // a post in two languages hides the sections of one
let current;
function update() {
  let i = targets.findLastIndex((el) => shown(el) && el.getBoundingClientRect().top < innerHeight * 0.3);
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) i = targets.findLastIndex(shown);
  if (links[i] === current) return;
  current?.removeAttribute("aria-current");
  current = links[i];
  current?.setAttribute("aria-current", "true");
  const list = current?.closest("ol");
  if (list && list.scrollWidth > list.clientWidth) list.scrollBy({ left: current.getBoundingClientRect().left - list.getBoundingClientRect().left - 40 });
}
addEventListener("scroll", update, { passive: true });
update();
