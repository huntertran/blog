// The image post at the top. Like the extension on Reddit, the arrow keys only work while the mouse is on the picture.
const FRAMES = [
  "A cat sits on a desk, next to a computer mouse.",
  "The cat has seen the mouse.",
  "The cat puts a paw on the mouse.",
  "The mouse is halfway over the edge of the desk.",
  "The mouse is on the floor, and its battery fell out. The cat is happy.",
];
const flip = document.querySelector(".flip");
const picture = flip.querySelector("figure");
const keys = { ArrowLeft: flip.querySelector(".prev"), ArrowRight: flip.querySelector(".next") };
let frame = 1;

function show(next) {
  frame = Math.min(FRAMES.length, Math.max(1, next));
  flip.dataset.frame = frame;
  flip.querySelector(".count").textContent = `${frame}/${FRAMES.length}`;
  keys.ArrowLeft.setAttribute("aria-disabled", String(frame === 1));
  keys.ArrowRight.setAttribute("aria-disabled", String(frame === FRAMES.length));
}
function turn(step) {
  show(frame + step);
  flip.querySelector(".says").textContent = `Picture ${frame} of ${FRAMES.length}. ${FRAMES[frame - 1]}`;
}
keys.ArrowLeft.addEventListener("click", () => turn(-1));
keys.ArrowRight.addEventListener("click", () => turn(1));
document.addEventListener("keydown", (event) => {
  const key = keys[event.key];
  if (!key || event.ctrlKey || event.altKey || event.metaKey) return;
  if (!picture.matches(":hover") && !flip.contains(document.activeElement)) return;
  event.preventDefault();
  key.classList.add("down");
  turn(event.key === "ArrowLeft" ? -1 : 1);
});
document.addEventListener("keyup", ({ key }) => keys[key]?.classList.remove("down"));
addEventListener("blur", () => Object.values(keys).forEach((key) => key.classList.remove("down")));
for (const key of Object.values(keys)) key.disabled = false;
flip.querySelector("figcaption").hidden = false;
show(1);

// The same cat, as the kind of tall picture that takes forever to scroll past.
const LONG_CAT = `<svg viewBox="0 0 400 1100" role="img" aria-label="A very long cat" stroke="#000" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" fill="none">
  <path fill="#7fe0bd" stroke="none" d="M0 0h400v1100H0z"/>
  <path d="M280 1020c90 10 90-70 50-110" stroke-width="42"/><path d="M280 1020c90 10 90-70 50-110" stroke="#eda54e" stroke-width="22"/>
  <path fill="#fdd28c" d="M110 1050V240h180v810z"/>
  <path d="M112 430h40M112 480h56M112 530h40M288 640h-40M288 690h-56M288 740h-40" stroke="#eda54e" stroke-width="18"/>
  <path fill="#eda54e" d="M87 140L75 58q0-18 18-13l72 44zM313 140l12-82q0-18-18-13l-72 44z"/>
  <ellipse cx="200" cy="184" rx="132" ry="106" fill="#fdd28c"/>
  <path d="M153 168v18M247 168v18" stroke-width="13"/><path d="M176 212q12 14 24 0q12 14 24 0M89 206l30 4M93 236l28-8M311 206l-30 4M307 236l-28-8"/>
  <path fill="#eda54e" d="M116 1055q0-36 38-36t38 36zM208 1055q0-36 38-36t38 36z"/><path d="M0 1058h400"/></svg>`;

// <voz-post>: the first post of a thread, with a switch that does what the extension does to it.
customElements.define("voz-post", class extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      <label class="voz-switch"><input type="checkbox" role="switch" autocomplete="off"><span>Turn on Hunter Utilities</span></label>
      <div class="voz-window" tabindex="0" role="region" aria-label="A made-up forum thread">
        <div class="voz-nav"><b>Forum</b><span>New posts</span></div>
        <div class="voz-page">
          <div class="voz-post-text">
            <p>Guys, look at this news:</p>
            <div class="voz-quote">
              <p><span style="color:#e00000;font-family:'Comic Sans MS','Comic Neue',cursive">A cat has pushed its 14th computer mouse off the desk this year.</span>
              <span style="color:#0a7d00;font-family:'Courier New',monospace">The owner tried tape, a bigger desk, and talking to the cat.</span>
              <span style="color:#b000b0;font-family:Impact,'Arial Black',sans-serif">Nothing worked.</span>
              <span style="color:#a05a00;font-family:'Times New Roman',serif">The owner now uses the keyboard for everything. The cat is looking at the keyboard.</span></p>
            </div>
            <p>And this is the cat ${LONG_CAT} Is it normal?</p>
          </div>
          <div class="voz-side" aria-hidden="true"><b>Trending</b>${"<i></i>".repeat(8)}</div>
        </div>
      </div>`;
    this.querySelector("input").addEventListener("change", ({ target }) => this.classList.toggle("voz-on", target.checked));
  }
});
