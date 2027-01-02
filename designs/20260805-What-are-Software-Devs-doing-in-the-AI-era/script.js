// Plays the drawings of the post. Every frame is still text, drawn on a grid the size of the original,
// so the page never moves. A drawing that is not in DRAWINGS, or is too changed to be found, stays still.
const TICK = 80; // ms a frame
const FADE = 5; // frames

class Screen {
  constructor(text) {
    this.lines = text.split("\n");
    this.width = Math.max(...this.lines.map((line) => line.length));
    this.lines = this.lines.map((line) => line.padEnd(this.width));
    this.clear();
  }
  clear() {
    this.chars = this.lines.map((line) => Array(line.length).fill(" "));
    this.tones = this.lines.map((line) => Array(line.length).fill(""));
  }
  put(x, y, text, tone = "") {
    [...text].forEach((char, i) => {
      if (this.chars[y]?.[x + i] === undefined) return;
      this.chars[y][x + i] = char;
      this.tones[y][x + i] = tone;
    });
  }
  // Copies part of the original.
  show(x = 0, y = 0, width = this.width, height = 1, tone = "") {
    for (let row = y; row < y + height; row++) this.put(x, row, this.lines[row]?.slice(x, x + Math.max(0, width)) ?? "", tone);
  }
  all(tone) { this.show(0, 0, this.width, this.lines.length, tone); }
  tint(x, y, width, tone, height = 1) {
    for (let row = y; row < y + height; row++)
      for (let col = x; col < x + width; col++) if (this.tones[row]?.[col] !== undefined) this.tones[row][col] = tone;
  }
  // The same, for words of the original wherever they are.
  word(text, tone) {
    const y = this.lines.findIndex((line) => line.includes(text));
    if (y >= 0) this.put(this.lines[y].indexOf(text), y, text, tone);
  }
  html() {
    const escape = (text) => text.replace(/[&<>]/g, (char) => `&#${char.charCodeAt()};`);
    return this.chars.map((row, y) => {
      let html = "";
      for (let x = 0, end; x < row.length; x = end) {
        const tone = this.tones[y][x];
        for (end = x; end < row.length && this.tones[y][end] === tone;) end++;
        const text = escape(row.slice(x, end).join(""));
        html += tone ? `<span class="${tone}">${text}</span>` : text;
      }
      return html;
    }).join("\n");
  }
}

const clamp = (n, min = 0, max = 1) => Math.min(max, Math.max(min, n));
const pick = (list, n) => list[Math.floor(n) % list.length];
const noise = (n) => Math.abs(Math.sin(n * 127.1 + 311.7) * 43758.5453) % 1; // the same on every run

// A drawing told in steps: each is [frames, (screen, frame) => draw], on top of the whole original.
function steps(...list) {
  return {
    length: list.reduce((sum, [length]) => sum + length, 0),
    draw(s, f) {
      s.all();
      for (const [length, draw] of list) {
        if (f < length) return draw(s, f);
        f -= length;
      }
    },
  };
}
const light = (text, frames = 9, tone = "hot") => [frames, (s) => [text].flat().forEach((part) => s.word(part, tone))];
// Something travels along a line with corners, two cells a frame at most.
function move(corners, { head = "o", tone = "hot", speed = 1, also } = {}) {
  const cells = [corners[0]];
  for (const [x, y] of corners.slice(1)) {
    let [cx, cy] = cells.at(-1);
    while (cx !== x || cy !== y) cells.push([cx += Math.sign(x - cx), cy += Math.sign(y - cy)]);
  }
  return [Math.ceil(cells.length / speed), (s, f) => {
    const at = Math.min(cells.length - 1, Math.floor(f * speed));
    for (const [x, y] of cells.slice(Math.max(0, at - 3), at)) s.tint(x, y, 1, tone);
    s.put(...cells[at], head, tone);
    also?.(s, f);
  }];
}

// The stone drops, the rings open one by one, and then the ripple keeps coming back.
const ripple = {
  length: 250,
  fade: true,
  draw(s, f) {
    const open = (ring) => f - 10 - (ring - 1) * 17;
    s.put(16, 0, f < 3 ? "." : f < 6 ? "o" : f < 8 ? "O" : f < 10 ? "*" : "o", "hot");
    s.show(37, 0, (f - 6) * 2);
    const still = f - 90;
    for (const ring of [1, 2, 3, 4]) {
      const t = open(ring);
      if (t < 0) continue;
      const half = Math.round((3 + ring * 3) * clamp((t + 1) / 12));
      const passing = still < 0 ? t < 12 : Math.floor((still % 32) / 4) === ring;
      s.put(16 - half, ring, `.${(passing ? "=" : "-").repeat(half * 2 - 1)}.`, passing ? "hot" : "");
      s.show(37, ring, t * 2, 1, passing && still >= 0 ? "bright" : "");
    }
    for (let x = 0; x < 33; x++) {
      const wet = f > 10 && Math.abs(x - 16) < (f - 10) / 2;
      s.put(x, 5, wet && (Math.abs(x - 16) + 400 - Math.floor(f / 2)) % 6 < 2 ? "-" : "~", wet ? "" : "dim");
    }
    s.show(37, 5, (f - 76) * 2);
  },
};

const PROMPT = '[ hidden "secret" prompt ]';
const wrapper = steps(
  light("question", 12),
  move([[12, 3], [17, 3]], { head: "?", speed: 0.5 }),
  light(PROMPT, 16),
  move([[48, 3], [51, 3]], { head: "?", speed: 0.4, also: (s) => s.word(PROMPT, "hot") }),
  [22, (s, f) => {
    s.word("[ ChatGPT ]", "hot");
    s.put(55, 3, pick("|/-\\", f / 2), "hot");
    s.put(63, 3, pick("|/-\\", f / 2), "hot");
  }],
  move([[58, 4], [58, 5], [22, 5]], { head: "$" }),
  light("answer", 8),
  [34, (s, f) => {
    s.word("answer", "hot");
    s.word("($20/month for a paragraph of text)", "hot");
    s.put(15, 7, `$${String(Math.min(20, f * 2)).padStart(2)}`, "hot");
  }],
  [14, () => {}],
);

// AI goes round until the check passes. Only then is it your turn.
const AGE = [0, 19, 40];
const age = (n, frames) => [frames, (s) => AGE.forEach((x, i) => s.tint(x, 0, (AGE[i + 1] ?? 99) - x, i === n ? "hot" : i > n ? "dim" : "", 6))];
const round = [
  light("[ plan ]"), move([[13, 11], [14, 11]], { speed: 0.5 }),
  light("[ write ]"), move([[26, 11], [27, 11]], { speed: 0.5 }),
  light("[ run ]"), move([[37, 11], [38, 11]], { speed: 0.5 }),
  light("[ check ]", 10),
];
const broken = [
  light(["[ check ]", "still broken"], 8, "bad"),
  move([[43, 12], [43, 14], [9, 14], [9, 12]], { head: "x", tone: "bad", speed: 1.5, also: (s) => s.word("still broken", "bad") }),
];
const agent = steps(
  age(0, 14), age(1, 14), age(2, 18),
  light("goal"), move([[9, 9], [9, 10]], { speed: 0.5 }),
  ...round, ...broken, ...round, ...broken, ...round,
  move([[50, 11], [51, 11]], { speed: 0.5 }),
  light("you: review", 30),
);

// The robot walks up to the door, knocks twice, and that's it.
const ROBOT = { left: 4, width: 7, height: 7 };
const robot = {
  length: 150,
  fade: true,
  draw(s, f) {
    const denied = f >= 50;
    s.show(17, 0, 99, 8);
    s.put(22, 6, " ".repeat(22));
    const spin = denied ? " " : pick("|/-\\", f / 2);
    s.put(25, 3, spin);
    s.put(29, 3, spin);

    let step = clamp(Math.floor(f / 2) - 11, -11, 5);
    if (f >= 40) step = denied ? Math.max(0, 5 - (f - 50)) : Math.floor(f / 3) % 2 ? 6 : 5;
    for (let y = denied ? 0 : 1; y < ROBOT.height; y++) s.put(ROBOT.left + step, y, s.lines[y].substr(ROBOT.left, ROBOT.width));
    if (!denied) {
      s.put(ROBOT.left + 1 + step, 2, "[o_o]");
      if (f < 32 && Math.floor(f / 3) % 2) s.put(ROBOT.left + step, 6, " |_ |_ ");
    }
    if (step === 6) s.tint(17, 1, 1, "hot", 6);
    if (denied) {
      const flash = f > 80 || Math.floor((f - 50) / 4) % 2 === 0;
      s.word("* * ACCESS DENIED * *", flash ? "bad" : "dim");
      s.put(ROBOT.left + 1, 0, step === 0 && Math.floor(f / 5) % 2 ? "   " : step ? "" : "!!!", "bad");
      if (!step) s.tint(ROBOT.left + 1, 2, 5, "bad");
    }
    s.show(0, 9, (f - 64) * 2);
  },
};

// AI rushes to 95% and stops. The rest is slow, and made by hand.
const MINE = "~*@^o%";
const progress = {
  length: 190,
  fade: true,
  draw(s, f) {
    const done = 1 - (1 - clamp(f / 50)) ** 2.4;
    s.show(0, 0, 99, 4);
    s.put(4, 1, "#".repeat(Math.round(46 * done)).padEnd(46), f < 50 ? "hot" : "");
    s.put(s.lines[3].indexOf("95%"), 3, String(Math.round(95 * done)).padStart(2), f < 50 ? "hot" : "");
    s.put(53, 3, "   ");
    if (f >= 50 && f < 74) s.put(51, 1, pick("|/-\\", f / 2), "dim");
    if (f >= 74) s.show(53, 3, 99, 1, "hot");
    [80, 86, 92].forEach((start, i) => s.show(53, 4 + i, f - start));
    for (let i = 0; i < 6; i++) {
      const t = f - 84 - i * 10;
      if (t >= 0) s.put(51 + i, 1, t < 9 ? pick("?+=/<&#", noise(f * 7 + i) * 7) : MINE[i], t < 9 ? "bright" : "hot");
    }
  },
};

// Four sites with a face of their own, until AI redesigns them.
const marquee = (text, f) => text.repeat(12).slice(f % text.length, (f % text.length) + 10);
const SITES = [
  (f) => ["  /\\_/\\   ", f % 24 < 3 ? " ( -.- )  " : " ( o.o )  ", "  > ^ <   ", f % 16 < 8 ? "  meow    " : "     meow "],
  (f) => {
    const bounce = (n, size) => size - Math.abs((n % (size * 2)) - size);
    return [0, 1, 2, 3].map((y) => (y === bounce(Math.floor(f / 3), 3) ? `${" ".repeat(bounce(Math.floor(f / 2), 7))}(@)` : "").padEnd(10));
  },
  (f) => ["C:\\>dir   ", " GAMES    ", " MP3      ", `C:\\>${f % 10 < 5 ? "_" : " "}     `],
  (f) => [marquee("*~", Math.floor(f / 3)), marquee("WELCOME!  ", Math.floor(f / 2)), marquee("under constr. ", Math.floor(f / 2)), marquee("~*", Math.floor(f / 3))],
];
const websites = {
  length: 200,
  fade: true,
  draw(s, f) {
    s.all();
    SITES.forEach((site, i) => {
      const x = 1 + i * 14;
      const row = Math.floor((f - 44 - i * 16) / 3); // the row AI is working on
      site(f).forEach((text, y) => {
        if (y >= row) s.put(x, y + 1, y === row ? "==========" : text, y === row ? "hot" : "bright");
      });
      if (row >= 0 && row < 4) s.tint(x + 1, 6, 6, "hot");
    });
    if (f > 112 && Math.floor(f / 8) % 2) SITES.forEach((_, i) => s.tint(2 + i * 14, 3, 7, "hot"));
  },
};

// Dust from everywhere comes together as something new.
const idea = {
  length: 200,
  fade: true,
  draw(s, f) {
    const together = clamp((f - 30) / 26) ** 2 * (3 - 2 * clamp((f - 30) / 26));
    const made = together === 1;
    for (let y = 0; y < 9; y++) {
      for (let x = 0; x < s.width; x++) {
        const char = s.lines[y][x];
        if (char === " ") continue;
        const seed = y * 60 + x;
        const far = [noise(seed) * 56 + Math.sin(f / 9 + seed) * 1.5, noise(seed + 0.5) * 8 + Math.cos(f / 11 + seed) * 0.6];
        const at = [far[0] + (x - far[0]) * together, far[1] + (y - far[1]) * together].map(Math.round);
        s.put(clamp(at[0], 0, s.width - 1), at[1], together > 0.6 ? char : ".", made ? "" : "dim");
      }
    }
    if (made) {
      const beat = Math.floor((f - 56) / 5) % 3;
      for (const y of [[1, 7], [0, 8]][beat] ?? []) s.tint(0, y, s.width, "hot");
      for (const y of [3, 5]) for (const x of [9 - beat, 31 + beat]) s.tint(x, y, 1, "hot");
      s.put(20, 4, pick("oO0O", (f - 56) / 4), "hot");
    }
    s.show(0, 10, Math.min(f * 2, 30));
    s.show(30, 10, (f - 56) * 2, 1, "hot");
  },
};

// The plug changes its pins for every wall, and the current doesn't care.
const PINS = [["====]", "flat pins"], ["----o", "round pins"], ["===//", "angled pins"]];
const adapter = {
  length: 180,
  draw(s, f) {
    s.all();
    const [pins, name] = PINS[Math.floor(f / 60)];
    const t = f % 60;
    const out = Math.min(5, t, 59 - t); // how far the pins stick out
    for (const y of [1, 3]) s.put(39, y, (out ? pins.slice(5 - out) : "").padEnd(5));
    s.put(54, 2, name.padEnd(11));
    if (out < 5) return s.tint(49, 2, 16, "dim", 2);
    const flow = (t - 5) % 16;
    const on = (from, to) => flow >= from && flow < to;
    if (on(0, 4)) s.tint(17 + Math.min(2, flow), 1, 1, "hot");
    if (on(3, 9)) for (const [x, y] of [[25, 1], [33, 1], [29, 3]]) s.put(x, y, "(*)", "hot");
    if (on(8, 13)) for (const y of [1, 3]) s.tint(39, y, flow - 7, "hot");
    if (on(12, 16)) s.tint(49 + Math.min(2, flow - 12), 2, 1, "hot");
  },
};

// AI goes through all ten thousand options. The human takes a while, then asks.
const thinking = {
  length: 210,
  fade: true,
  draw(s, f) {
    const first = Math.floor(9997 ** clamp((f - 12) / 90));
    const busy = f < 102;
    s.all();
    for (let i = 0; i < 4; i++) {
      const fresh = busy && i === 3;
      s.put(5, 2 + i, `option #${first + i}`.padEnd(12, " ").padEnd(14, ".").padEnd(15));
      if (first + i < 1000) s.put(5, 2 + i, `option #${first + i} ...`.padEnd(15));
      s.put(19, 2 + i, fresh && f % 2 ? " " : "x", fresh ? "hot" : "");
    }
    s.put(5, 6, `...${(9997 - first).toLocaleString("en-CA")} more`.padEnd(15));
    if (!busy) s.tint(3, 1, 18, "dim", 7);

    s.put(31, 5, " ".repeat(s.width - 31));
    s.put(31, 6, " ".repeat(s.width - 31));
    s.put(36, 9, " ".repeat(s.width - 36));
    s.put(36, 10, " ".repeat(s.width - 36));
    if (f < 108) s.put(46, 1, pick("... ooo ", f / 4));
    else {
      s.tint(45, 1, 3, "hot");
      s.show(31, 5, f - 110, 1, "hot");
      s.show(31, 6, f - 131, 1, "hot");
      s.show(36, 9, (f - 154) * 2);
      s.show(36, 10, (f - 164) * 2);
    }
  },
};

// Three runs of each. Then the LLM is asked again, and again.
const compiler = {
  length: 232,
  fade: true,
  draw(s, f) {
    const RUN = 42;
    const run = Math.floor(f / RUN);
    const t = f % RUN;
    s.all();
    s.put(40, 1, " ".repeat(29));
    s.put(40, 4, " ".repeat(29));
    for (let i = 0; i < 3; i++) {
      const age = f - i * RUN - 32; // frames since this answer came out
      if (age < 0) continue;
      s.put(40 + i * 11, 1, "out.asm", age < 10 ? "hot" : "");
      if (i) s.put(37 + i * 11, 1, "==");
      const again = Math.max(0, Math.ceil((f - 3 * RUN - 10 - i * 4) / 16)); // new answers after the three runs
      const rolling = age < 8 || (again && (f - 3 * RUN - 10 - i * 4) % 16 < 8);
      const answer = rolling ? [0, 1].map((n) => pick("#%&?*x+$", noise(f * 3 + i * 5 + n) * 8)).join("") : `v${i + 1 + again * 3}`;
      s.put(40 + i * 8, 4, answer.padEnd(3), rolling ? "bad" : age < 10 || again ? "hot" : "");
      if (i) s.put(36 + i * 8, 4, "!=");
    }
    if (run > 2) return s.word("[   LLM    ]", f > 136 ? "hot" : "");
    for (const [y, input, box] of [[1, "source.c", "[ compiler ]"], [4, "prompt.md", "[   LLM    ]"]]) {
      if (t < 6) s.word(input, "hot");
      else if (t < 14) s.put(12 + Math.min(4, Math.floor((t - 6) / 1.6)), y, "o", "hot");
      else if (t < 24) {
        s.word(box, "hot");
        if (y === 4) for (const x of [21, 28]) s.put(x, y, pick("?.!:", noise(f + x) * 4), "hot");
      } else if (t < 32) s.put(33 + Math.min(4, Math.floor((t - 24) / 1.6)), y, "o", "hot");
    }
  },
};

const down = (from, to, options) => move([[20, from], [20, to]], { speed: 0.5, ...options });
const loop = steps(
  light("(1) job needs a human", 14), down(1, 2),
  light("(2) machine invented: faster, cheaper", 14), down(4, 5),
  light("(3) people can't compete, jobs lost", 14), down(7, 8),
  [44, (s, f) => {
    s.put(20, 8, "o", "hot");
    s.word("=> WE ARE HERE", Math.floor(f / 5) % 2 ? "" : "hot");
  }],
  down(9, 9),
  light("(4) machine breaks / needs fixing / needs more of it", 14), down(11, 12),
  light('(5) people adapt into the "needs"', 14),
  move([[10, 13], [6, 13], [6, 0], [9, 0]]),
);

// Words that only this drawing has, and how it moves.
const DRAWINGS = {
  "ChatGPT drops": ripple,
  "the \"product\"": wrapper,
  "copy/paste": agent,
  "PROD DB": robot,
  "common patterns": progress,
  "[ CTA ]": websites,
  "nobody had ever seen": idea,
  "round holes": adapter,
  "option #1": thinking,
  "source.c": compiler,
  "WE ARE HERE": loop,
};

const players = [];
let playing = !matchMedia("(prefers-reduced-motion: reduce)").matches;

function show(player) {
  const { screen, drawing, pre, text, frame } = player;
  if (!playing) return void (pre.textContent = text);
  screen.clear();
  drawing.draw(screen, frame);
  if (drawing.fade && frame >= drawing.length - FADE) screen.tones.forEach((row) => row.fill("dim"));
  const html = screen.html();
  if (html !== player.html) pre.innerHTML = player.html = html;
}
function toggle(on) {
  playing = on;
  for (const player of players) {
    player.frame = 0;
    player.html = undefined;
    player.button.textContent = playing ? "[ stop moving ]" : "[ play ]";
    show(player);
  }
}

// A drawing plays while it is on the screen, and starts over the next time it comes in.
const observer = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting, intersectionRatio } of entries) {
    const player = players.find(({ pre }) => pre === target);
    player.visible = isIntersecting && (player.visible || intersectionRatio >= 0.4);
    if (!isIntersecting && player.frame) {
      player.frame = 0;
      show(player);
    }
  }
}, { threshold: [0, 0.4] });

for (const pre of document.querySelectorAll(".drawing pre")) {
  const text = pre.textContent;
  const drawing = Object.entries(DRAWINGS).find(([words]) => text.includes(words))?.[1];
  if (!drawing) continue;
  const button = document.createElement("button");
  button.type = "button";
  button.addEventListener("click", () => toggle(!playing));
  pre.after(button);
  players.push({ pre, text, drawing, button, screen: new Screen(text), frame: 0, visible: false });
  observer.observe(pre);
}
toggle(playing);

setInterval(() => {
  if (!playing || document.hidden) return;
  for (const player of players) {
    if (!player.visible) continue;
    player.frame = (player.frame + 1) % player.drawing.length;
    show(player);
  }
}, TICK);

// Paper gets the original drawings.
addEventListener("beforeprint", () => players.forEach(({ pre, text }) => (pre.textContent = text)));
addEventListener("afterprint", () => toggle(playing));
