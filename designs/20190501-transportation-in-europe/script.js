// The language switch itself is CSS. This keeps the choice in the address, so the English version can be shared.
document.querySelector(".language").addEventListener("change", ({ target }) => {
  const url = new URL(location.href);
  if (target.value === "en") url.searchParams.set("lang", "en");
  else url.searchParams.delete("lang");
  url.hash = "";
  history.replaceState(null, "", url);
});

// <paris-zones>: pick how far a Paris ticket goes, and see which airports it reaches.
// The zones of the airports and the 35e fine come from the post. The rings are a diagram, not a map.
const RADIUS = [30, 60, 90, 132, 174]; // the outer two are wide enough for an airport and its name
const TEXT = {
  vi: {
    question: "Bạn mua vé tới zone mấy? (hồi 2019 nha)",
    results: [
      ...Array(3).fill("Đi loanh quanh Paris thì được, ra sân bay là ăn phạt 35e như mình ;("),
      "Ra Orly thì ok, đi Charles de Gaulle là lố zone.",
      "Sân bay nào cũng tới được.",
    ],
  },
  en: {
    question: "Which zone does your ticket go up to? (back in 2019)",
    results: [
      ...Array(3).fill("Ok for going around Paris, but at the airport you get a 35e fine like me ;("),
      "Orly is ok, Charles de Gaulle is one zone too far.",
      "You can get to both airports.",
    ],
  },
};

customElements.define("paris-zones", class extends HTMLElement {
  connectedCallback() {
    const { lang } = this.closest("[lang]");
    this.text = TEXT[lang];
    const ring = (r, i) => `<circle class="ring" data-zone="${i + 1}" cx="180" cy="180" r="${r}"/>`;
    const number = (r, i) => `<text data-zone="${i + 1}" x="${180 - (i ? (r + RADIUS[i - 1]) / 2 : 0)}" y="186">${i + 1}</text>`;
    const airport = (name, zone, x, y) =>
      `<g class="airport" data-zone="${zone}"><circle cx="${x}" cy="${y}" r="7"/></g><text class="name" data-zone="${zone}" x="${x + 12}" y="${y + 6}">${name}</text>`;
    this.innerHTML = `
      <fieldset>
        <legend>${this.text.question}</legend>
        ${RADIUS.map((_, i) => `<label><input type="radio" name="paris-zone-${lang}" value="${i + 1}" autocomplete="off"${i === 3 ? " checked" : ""}>${i + 1}</label>`).join("")}
      </fieldset>
      <svg viewBox="4 4 352 352" aria-hidden="true">
        ${RADIUS.map(ring).reverse().join("")}
        ${RADIUS.map(number).join("")}
        ${airport("Orly", 4, 158, 291)}
        ${airport("CDG", 5, 218, 38)}
      </svg>
      <p role="status"></p>`;
    this.addEventListener("change", () => this.update());
    this.update();
  }
  update() {
    const zone = Number(this.querySelector(":checked").value);
    for (const part of this.querySelectorAll("[data-zone]")) part.classList.toggle("in", part.dataset.zone <= zone);
    this.querySelector("p").textContent = this.text.results[zone - 1];
  }
});
