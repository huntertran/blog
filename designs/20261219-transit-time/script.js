// <train-estimate>: shows how a published arrival time becomes a position on the line.
// Assumes two minutes between stations, like the example in the post.
const STATIONS = ["Rosedale", "Bloor-Yonge", "Wellesley", "College"];
const TARGET = 2; // Wellesley
const HOP = 2;

customElements.define("train-estimate", class extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      <label for="train-minutes">The next train reaches Wellesley in <output for="train-minutes"></output></label>
      <input id="train-minutes" type="range" min="0" max="4" step="1" value="2">
      <div class="track" aria-hidden="true">
        ${STATIONS.map((name, i) => `<span class="stop" style="left:${(i / 3) * 100}%"><i></i>${name}</span>`).join("")}
        <span class="train">1</span>
      </div>
      <p aria-live="polite"></p>
      <small>Illustration, with two minutes between every pair of stations.</small>`;
    this.querySelector("input").addEventListener("input", () => this.update());
    this.update();
  }
  update() {
    const minutes = Number(this.querySelector("input").value);
    const position = TARGET - minutes / HOP;
    const before = STATIONS[Math.floor(position)];
    this.querySelector("output").textContent = `~${minutes} min`;
    this.querySelector(".train").style.left = `${(position / 3) * 100}%`;
    this.querySelector("p").textContent =
      minutes === 0 ? "So it is at Wellesley now."
      : Number.isInteger(position) ? `So it is about to leave ${before}.`
      : `So it is about halfway from ${before} to ${STATIONS[Math.ceil(position)]}.`;
  }
});
