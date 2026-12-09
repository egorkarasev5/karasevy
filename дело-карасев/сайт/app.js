const lightbox = document.querySelector(".lightbox");
const lightboxImg = lightbox.querySelector("img");
const lightboxCap = lightbox.querySelector("figcaption");

function openDoc(href, caption) {
  lightboxImg.src = href;
  lightboxImg.alt = caption;
  lightboxCap.textContent = caption;
  lightbox.classList.add("open");
}

function closeDoc() {
  lightbox.classList.remove("open");
  lightboxImg.src = "";
}

document.addEventListener("click", (event) => {
  const doc = event.target.closest("a.doc");
  if (doc) {
    event.preventDefault();
    openDoc(doc.href, doc.dataset.caption || doc.querySelector("span")?.textContent || "");
    return;
  }
  if (event.target.closest("[data-close]")) closeDoc();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeDoc();
});

const filterButtons = [...document.querySelectorAll("[data-filter]")];
const folders = [...document.querySelectorAll(".folder")];

function applyFilter(name) {
  filterButtons.forEach((button) => {
    button.setAttribute("aria-pressed", button.dataset.filter === name ? "true" : "false");
  });
  document.querySelectorAll("#docs a.doc").forEach((link) => {
    const people = (link.dataset.people || "").split(/\s+/);
    const show = name === "all" || people.includes(name);
    link.hidden = !show;
  });
  folders.forEach((folder) => {
    const visible = folder.querySelectorAll("a.doc:not([hidden])").length;
    folder.hidden = visible === 0;
    if (name !== "all" && visible) folder.open = true;
  });
}

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    applyFilter(button.dataset.filter);
    document.getElementById("docs")?.scrollIntoView({ behavior: "smooth", block: "start" });
  });
});

document.querySelectorAll("[data-jump]").forEach((link) => {
  link.addEventListener("click", () => applyFilter(link.dataset.jump));
});

const viewport = document.querySelector(".chart-scroll");
const pan = document.querySelector(".chart-pan");
const chart = document.querySelector(".chart");
const readout = document.querySelector("[data-zoom-readout]");
let scale = 1;
let x = 0;
let y = 0;
let moved = false;
let suppressClick = false;

function applyView() {
  viewport.scrollLeft = 0;
  viewport.scrollTop = 0;
  pan.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
  readout.textContent = `${Math.round(scale * 100)}%`;
}

function layoutPoint(node, ancestor) {
  let left = 0;
  let top = 0;
  let current = node;
  while (current && current !== ancestor) {
    left += current.offsetLeft;
    top += current.offsetTop;
    current = current.offsetParent;
  }
  return { left, top };
}

function placePeerParents() {
  const row = document.querySelector(".parents-row");
  const peers = document.querySelector(".peer-parents");
  const wife = chart.querySelector('a[href="#zinaida"]');
  const husbandUnion = row.querySelector(":scope > .union");
  if (!row || !peers || !wife || !husbandUnion) return;
  const wifePoint = layoutPoint(wife, row);
  const wifeCenter = wifePoint.left + wife.offsetWidth / 2;
  const wantedLeft = wifeCenter - peers.offsetWidth / 2;
  const clearLeft = husbandUnion.offsetLeft + husbandUnion.offsetWidth + 28;
  const peersLeft = Math.max(wantedLeft, clearLeft);
  peers.style.left = `${peersLeft}px`;
  const stem = peers.querySelector(".stem");
  const drop = stem.querySelector(".stem-to");
  const couple = peers.querySelector(".union");
  const from = couple.offsetWidth / 2;
  const to = wifeCenter - peersLeft;
  const total = Math.max(wifePoint.top - peers.offsetTop - couple.offsetHeight, 28);
  const elbow = Math.min(18, total - 12);
  stem.classList.remove("elbow-left", "elbow-right", "elbow-straight");
  stem.style.top = `${couple.offsetHeight}px`;
  drop.style.height = "0";
  if (Math.abs(from - to) < 4) {
    stem.classList.add("elbow-straight");
    stem.style.left = `${from}px`;
    stem.style.width = "0";
    stem.style.height = `${total}px`;
  } else if (to < from) {
    stem.classList.add("elbow-left");
    stem.style.left = `${to}px`;
    stem.style.width = `${from - to}px`;
    stem.style.height = `${elbow}px`;
    drop.style.height = `${total - elbow + 1.5}px`;
  } else {
    stem.classList.add("elbow-right");
    stem.style.left = `${from}px`;
    stem.style.width = `${to - from}px`;
    stem.style.height = `${elbow}px`;
    drop.style.height = `${total - elbow + 1.5}px`;
  }
  const borisColumn = document.querySelector("li.with-kin");
  const boris = chart.querySelector('a[href="#boris"]');
  if (!borisColumn || !boris) return;
  const borisPoint = layoutPoint(boris, borisColumn);
  borisColumn.style.setProperty("--boris-turn", `${borisPoint.left + boris.offsetWidth / 2}px`);
}

function treeBounds() {
  const origin = chart.getBoundingClientRect();
  let minL = Infinity;
  let minT = Infinity;
  let maxR = -Infinity;
  let maxB = -Infinity;
  chart.querySelectorAll("a.card").forEach((card) => {
    const box = card.getBoundingClientRect();
    minL = Math.min(minL, (box.left - origin.left) / scale);
    minT = Math.min(minT, (box.top - origin.top) / scale);
    maxR = Math.max(maxR, (box.right - origin.left) / scale);
    maxB = Math.max(maxB, (box.bottom - origin.top) / scale);
  });
  return { minL, minT, width: maxR - minL, height: maxB - minT };
}

function frameTree() {
  placePeerParents();
  const bounds = treeBounds();
  const view = viewport.getBoundingClientRect();
  const reserve = 92;
  const available = Math.max(220, view.width - reserve - 24);
  const fit = available / bounds.width;
  scale = Math.round(Math.min(1, Math.max(0.4, fit)) * 10) / 10;
  const visualW = bounds.width * scale;
  x = 16 + (available - visualW) / 2 - bounds.minL * scale;
  y = 20 - bounds.minT * scale;
  applyView();
}

function zoomAt(next, px, py) {
  const clamped = Math.round(Math.min(2, Math.max(0.4, next)) * 10) / 10;
  const graphX = (px - x) / scale;
  const graphY = (py - y) / scale;
  scale = clamped;
  x = px - graphX * scale;
  y = py - graphY * scale;
  applyView();
}

document.querySelectorAll("[data-zoom]").forEach((button) => {
  button.addEventListener("click", () => {
    const view = viewport.getBoundingClientRect();
    if (button.dataset.zoom === "reset") {
      frameTree();
      return;
    }
    zoomAt(scale + Number(button.dataset.zoom), view.width / 2, view.height / 2);
  });
});

viewport.addEventListener("scroll", () => {
  if (viewport.scrollLeft || viewport.scrollTop) {
    viewport.scrollLeft = 0;
    viewport.scrollTop = 0;
  }
});

viewport.addEventListener("selectstart", (event) => event.preventDefault());

function wheelDistance(event) {
  let dx = event.deltaX;
  let dy = event.deltaY;
  if (event.deltaMode === 1) {
    dx *= 16;
    dy *= 16;
  } else if (event.deltaMode === 2) {
    dx *= window.innerWidth;
    dy *= window.innerHeight;
  }
  return { dx, dy };
}

viewport.addEventListener("wheel", (event) => {
  if (event.ctrlKey) return;
  const { dx, dy } = wheelDistance(event);
  window.scrollBy({ left: dx, top: dy, behavior: "instant" });
  event.preventDefault();
}, { passive: false });

viewport.addEventListener("touchmove", (event) => {
  if (viewport.classList.contains("is-panning")) event.preventDefault();
}, { passive: false });

viewport.addEventListener("pointerdown", (event) => {
  if (event.button !== 0 || event.target.closest(".zoom-bar")) return;
  if (event.pointerType !== "touch") event.preventDefault();
  moved = false;
  window.getSelection()?.removeAllRanges();
  viewport.classList.add("is-panning");
  const startX = event.clientX;
  const startY = event.clientY;
  const originX = x;
  const originY = y;
  const pointerId = event.pointerId;
  try {
    viewport.setPointerCapture(pointerId);
  } catch (error) {
    /* capture is optional; move and up are on window */
  }
  function move(moveEvent) {
    if (moveEvent.pointerId !== pointerId) return;
    const dx = moveEvent.clientX - startX;
    const dy = moveEvent.clientY - startY;
    if (Math.abs(dx) + Math.abs(dy) <= 4) return;
    moved = true;
    window.getSelection()?.removeAllRanges();
    x = originX + dx;
    y = originY + dy;
    applyView();
  }
  function up(upEvent) {
    if (upEvent.pointerId !== pointerId) return;
    const dx = upEvent.clientX - startX;
    const dy = upEvent.clientY - startY;
    if (!moved && Math.abs(dx) + Math.abs(dy) > 4) {
      moved = true;
      x = originX + dx;
      y = originY + dy;
      applyView();
    }
    viewport.classList.remove("is-panning");
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", up);
    suppressClick = moved;
    if (moved) return;
    const link = event.target.closest("a.card");
    const person = link && document.querySelector(link.getAttribute("href"));
    if (!person) return;
    person.scrollIntoView({ behavior: "smooth", block: "start" });
    history.pushState(null, "", link.getAttribute("href"));
  }
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", up);
}, { passive: false });

viewport.addEventListener("click", (event) => {
  if (!suppressClick) return;
  suppressClick = false;
  const link = event.target.closest("a");
  if (!link) return;
  event.preventDefault();
  event.stopPropagation();
}, true);

frameTree();
window.addEventListener("resize", frameTree);
if (document.fonts?.ready) document.fonts.ready.then(placePeerParents);
