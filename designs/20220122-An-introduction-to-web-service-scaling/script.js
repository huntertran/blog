// The web service at the top of the scaling post. The numbers are made up, but simple:
// 9 of 10 requests are reads, the cache answers 4 of 5 reads, and a machine twice the size does twice the work.
const TRAFFIC = [500, 1000, 2000, 4000, 8000, 16000, 32000];
const READS = 0.9;
const MISSES = 0.2;
const SERVER = 1000; // requests a second for a machine of size 1
const DATABASE = 1500;
const CHOICES = {
  serverSize: [1, 2, 4],
  servers: [1, 2, 3, 4, 5, 6, 7, 8],
  dbSize: [1, 2, 4],
  replicas: [0, 1, 2, 3],
  shards: [1, 2, 3, 4],
};

const hero = document.querySelector(".scaling");
const $ = (selector) => hero.querySelector(selector);
const slider = $(".traffic input");
const cache = $(".cache input");
const now = { serverSize: 1, servers: 1, dbSize: 1, replicas: 0, shards: 1 };
const number = (n) => Math.round(n).toLocaleString("en-CA");

function measure() {
  const traffic = TRAFFIC[slider.value];
  const serverRoom = now.servers * now.serverSize * SERVER;
  const passed = Math.min(traffic, serverRoom);
  const room = now.dbSize * DATABASE;
  const writes = (passed * (1 - READS)) / now.shards;
  const reads = (passed * READS * (cache.checked ? MISSES : 1)) / now.shards;

  // Every replica repeats every write, and what is left of it is for reads.
  const master = now.replicas ? { writes, reads: 0 } : { writes, reads };
  const replica = { writes, reads: reads / (now.replicas || 1) };
  const load = ({ writes, reads }) => (writes + reads) / room;
  const lost = now.replicas
    ? Math.max(0, writes - room) + Math.max(0, reads - now.replicas * Math.max(0, room - writes))
    : Math.max(0, writes + reads - room);

  return {
    traffic,
    serverLoad: traffic / serverRoom,
    server: { writes: (traffic * (1 - READS)) / serverRoom, reads: (traffic * READS) / serverRoom },
    room,
    master,
    replica,
    masterLoad: load(master),
    dbLoad: Math.max(load(master), now.replicas ? load(replica) : 0),
    dropped: traffic - passed + lost * now.shards,
  };
}

function verdict({ traffic, serverLoad, masterLoad, dbLoad, dropped }) {
  const lost = `${number(dropped)} requests dropped every second.`;
  if (serverLoad > 1) {
    const who = now.servers > 1 ? "The servers are full." : "The server is full.";
    return `${who} ${lost}${now.serverSize === 4 ? " And you can't buy a bigger machine." : ""}`;
  }
  if (now.replicas && masterLoad > 1) return `Too many writes for the master. More replicas won't help. ${lost}`;
  if (dbLoad > 1) return `Now the database is full. ${lost}`;
  if (serverLoad < 0.25 && now.servers * now.serverSize > 1) return "Nothing dropped, but you are paying for servers that do nothing.";
  if (dbLoad < 0.1 && now.dbSize * now.shards * (now.replicas + 1) > 1) return "Nothing dropped, but you are paying for databases that do nothing.";
  if (traffic === TRAFFIC.at(-1)) return "Nothing dropped. That's all the traffic I have :D";
  return "Nothing dropped. Try more traffic.";
}

// Keep the boxes that are already there, so they grow instead of being replaced.
function resize(parent, count) {
  while (parent.children.length > count) parent.lastElementChild.remove();
  while (parent.children.length < count) parent.append(parent.firstElementChild.cloneNode(true));
  return [...parent.children];
}
function fill(machine, size, { writes, reads }) {
  const scale = 100 / Math.max(1, writes + reads);
  machine.classList.toggle("over", writes + reads > 1);
  machine.style.setProperty("--size", size);
  machine.querySelector(".writes").style.height = `${writes * scale}%`;
  machine.querySelector(".reads").style.height = `${reads * scale}%`;
}
function showLoad(tier, load) {
  const label = $(`${tier} .load`);
  label.textContent = `${number(load * 100)}% full`;
  label.classList.toggle("over", load > 1);
}

function draw() {
  const m = measure();
  $(".traffic output").textContent = number(m.traffic);
  slider.setAttribute("aria-valuetext", `${number(m.traffic)} requests every second`);

  for (const machine of resize($(".servers .machines"), now.servers)) fill(machine, now.serverSize, m.server);
  const balancer = $(".balancer");
  balancer.hidden = now.servers === 1;
  balancer.style.setProperty("--count", now.servers);
  showLoad(".servers", m.serverLoad);

  $(".cache .machine").classList.toggle("off", !cache.checked);
  $(".cache .reads").style.height = cache.checked ? `${(1 - MISSES) * 100}%` : "0%";
  $(".cache .load").textContent = cache.checked ? "80% of reads" : "off";

  const share = ({ writes, reads }) => ({ writes: writes / m.room, reads: reads / m.room });
  for (const shard of resize($(".shards"), now.shards)) {
    shard.style.setProperty("--count", now.replicas + 1);
    resize(shard.querySelector(".machines"), now.replicas + 1)
      .forEach((machine, i) => fill(machine, now.dbSize, share(i ? m.replica : m.master)));
  }
  showLoad(".database", m.dbLoad);

  const text = $(".verdict");
  text.textContent = verdict(m);
  text.classList.toggle("over", m.dropped > 0);
}

for (const step of hero.querySelectorAll("[data-key]")) {
  const { key } = step.dataset;
  const choices = CHOICES[key];
  const buttons = [...step.querySelectorAll("button")];
  const show = () => {
    step.querySelector("output").textContent = key.endsWith("Size") ? `${now[key]}×` : now[key];
    buttons[0].setAttribute("aria-disabled", String(now[key] === choices[0]));
    buttons[1].setAttribute("aria-disabled", String(now[key] === choices.at(-1)));
  };
  buttons.forEach((button, i) => {
    button.hidden = false;
    button.addEventListener("click", () => {
      const next = choices[choices.indexOf(now[key]) + (i ? 1 : -1)];
      if (!next && next !== 0) return;
      now[key] = next;
      show();
      draw();
      if (key === "servers") takeTurns();
    });
  });
  show();
}
// The arrow under the load balancer goes round the servers a few times, then rests.
function takeTurns() {
  const balancer = $(".balancer");
  balancer.classList.remove("turn");
  void balancer.offsetWidth; // restarts the animation
  balancer.classList.add("turn");
}
slider.addEventListener("input", draw);
cache.addEventListener("change", draw);
slider.disabled = cache.disabled = false;
draw();
