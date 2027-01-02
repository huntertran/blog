// The inbox at the top of the Select all post. It follows the post's own list:
// three states, this page only, a way to select the rest, and no Select all for a single mail.
const PAGE = 5;
const TOTAL = 50;
const inbox = document.querySelector(".inbox");
const $ = (selector) => inbox.querySelector(selector);
const master = $(".master input");
const list = $("ul");
const say = $(".notice span");
const act = $(".notice button");

const subjects = JSON.parse(inbox.dataset.subjects);
const spam = Array.from({ length: TOTAL }, (_, id) => ({
  id,
  subject: "Re: ".repeat(Math.floor(id / subjects.length)) + subjects[id % subjects.length],
}));
let mails = [...spam];
let selected = new Set([1, 2]);
let page = 0;
let deleted = 0; // by the last Delete, until the selection changes
let action;

const plural = (n) => `${n} ${n === 1 ? "mail" : "mails"}`;
const onPage = () => mails.slice(page * PAGE, (page + 1) * PAGE);

// What to tell the reader, and what the button next to it does.
function notice() {
  const here = onPage();
  const all = mails.length > 0 && selected.size === mails.length;
  if (!mails.length) return ["Inbox empty. It never lasts.", "Bring the spam back", restore];
  if (deleted) return [`${plural(deleted)} deleted, ${mails.length} still here.`, "Undo", restore];
  if (mails.length === 1) return ["One mail left, so Select all is gone.", "Bring the spam back", restore];
  if (all) return [`All ${plural(mails.length)} are selected.`, "Clear", () => { selected.clear(); }];
  if (here.every(({ id }) => selected.has(id))) {
    return [`Only the ${plural(here.length)} on this page are selected.`, `Select all ${mails.length}`, () => { selected = new Set(mails.map(({ id }) => id)); }];
  }
  return [`${plural(mails.length)} from a sock store you have never heard of.`];
}
function restore() {
  mails = [...spam];
  selected.clear();
  page = 0;
}

function row({ id, subject }) {
  const item = document.createElement("li");
  item.innerHTML = `<label><input type="checkbox" autocomplete="off"><span></span></label>`;
  item.querySelector("span").textContent = subject;
  const input = item.querySelector("input");
  input.checked = selected.has(id);
  input.addEventListener("change", () => {
    selected[input.checked ? "add" : "delete"](id);
    deleted = 0;
    update();
  });
  return item;
}

function draw() {
  page = Math.min(page, Math.max(0, Math.ceil(mails.length / PAGE) - 1));
  list.replaceChildren(...onPage().map(row));
  update();
}
function update() {
  const here = onPage();
  const ticked = here.filter(({ id }) => selected.has(id)).length;
  master.checked = here.length > 0 && ticked === here.length;
  master.indeterminate = ticked > 0 && ticked < here.length;
  $(".master").classList.toggle("gone", mails.length < 2);
  $(".count").textContent = `${selected.size} of ${mails.length} selected`;
  $(".delete").setAttribute("aria-disabled", String(!selected.size));
  const first = page * PAGE + 1;
  $(".pager span").textContent = mails.length ? `${first}–${first + here.length - 1} of ${mails.length}` : "Nothing here";
  $(".newer").setAttribute("aria-disabled", String(page === 0));
  $(".older").setAttribute("aria-disabled", String((page + 1) * PAGE >= mails.length));
  const [text, label, run] = notice();
  say.textContent = text;
  act.textContent = label ?? "";
  act.hidden = !label;
  action = run;
}

master.addEventListener("change", () => {
  for (const { id } of onPage()) selected[master.checked ? "add" : "delete"](id);
  deleted = 0;
  draw();
});
act.addEventListener("click", () => {
  action();
  deleted = 0;
  draw();
  if (act.hidden) master.focus(); // the button is gone, so don't leave the keyboard nowhere
});
$(".delete").addEventListener("click", () => {
  if (!selected.size) return;
  deleted = selected.size;
  mails = mails.filter(({ id }) => !selected.has(id));
  selected.clear();
  draw();
});
for (const [name, step] of [["newer", -1], ["older", 1]]) {
  $(`.${name}`).addEventListener("click", (event) => {
    if (event.currentTarget.getAttribute("aria-disabled") === "true") return;
    page += step;
    draw();
  });
}

master.disabled = false;
master.removeAttribute("data-some");
for (const name of ["delete", "newer", "older"]) $(`.${name}`).hidden = false;
draw();
