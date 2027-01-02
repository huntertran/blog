// The filter over the tag table. A tag has one row with its name, then rows of example words without one.
const table = document.querySelector(".prose table");
const tags = [];
for (const row of table.tBodies[0].rows) {
  const [name, text] = [...row.cells].map((cell) => cell.textContent.trim());
  if (name) tags.push({ name, text, rows: [row] });
  else {
    const tag = tags.at(-1);
    tag.text += (tag.text.endsWith("-") ? "" : " ") + text; // "forty-" and "seven" are one word
    tag.rows.push(row);
  }
}
for (const tag of tags) tag.text = tag.text.replace(/\s+/g, " ").toLowerCase();

// "NN" in capitals means the tag. Anything else can also start a word, so "verb" doesn't find adverbs.
// A query that starts with a symbol matches anywhere, so "$" finds PRP$.
function search(query) {
  const symbol = !/^[\p{L}\p{N}]/u.test(query);
  const upper = query.toUpperCase();
  const named = tags.filter(({ name }) => (symbol ? name.includes(upper) : name.startsWith(upper)));
  if (named.length && query === upper) return named;
  const text = query.toLowerCase().replace(/[\\^$.*+?()[\]{}|/]/g, "\\$&");
  const words = new RegExp((symbol ? "" : "(?<![\\p{L}\\p{N}])") + text, "u");
  return tags.filter((tag) => named.includes(tag) || words.test(tag.text));
}

const box = document.createElement("div");
box.className = "find";
box.innerHTML = `
  <label for="find-tag">Find a tag</label>
  <input id="find-tag" type="search" placeholder="NN, verb, whose" autocomplete="off" autocapitalize="off" spellcheck="false">
  <p role="status"></p>`;
const input = box.querySelector("input");

function update() {
  const query = input.value.trim().replace(/\s+/g, " ");
  const found = search(query);
  for (const tag of tags) for (const row of tag.rows) row.hidden = !found.includes(tag);
  table.hidden = !found.length;
  box.querySelector("p").textContent = !query ? `${tags.length} tags`
    : found.length ? `${found.length} of ${tags.length} tags`
    : `No “${query}” here.`;
}
input.addEventListener("input", update);
table.before(box);
update();
