// The hotel room at the top of the bool post: each switch is one bit of a single int.
const room = document.querySelector(".room");
const inputs = [...room.querySelectorAll("input")];
const add = room.querySelector("button");

function update() {
  const on = inputs.filter((input) => input.checked).reverse(); // lowest bit first, as in the post
  for (const input of inputs) input.closest(".bit").querySelector(".digit").textContent = Number(input.checked);
  room.querySelector(".total").textContent = on.reduce((sum, input) => sum | Number(input.value), 0);
  room.querySelector(".sum").textContent = on.map((input) => `Facility.${input.dataset.key}`).join(" | ") || "Facility.None";
}

// Without this script the room stays as drawn: a TV and a microwave, stored as 3.
for (const input of inputs) input.disabled = false;
add.hidden = false;
room.addEventListener("change", update);
add.addEventListener("click", () => {
  const input = room.querySelector(".masks input");
  input.closest(".bit").hidden = false;
  input.checked = true;
  add.hidden = true;
  update();
  input.focus();
});
update();
