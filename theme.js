// Cab - the playfield screen of a three screen cabinet: the table's name, a strip of wheels,
// the playfield picture, and a panel of what the table is.
//
// This file does four things, in this order: read the options, draw the selection, draw
// the wheel, and hand every message to core. Input, audio, preloading, layout, the
// loading indicator, attract mode, turning the page for a sideways screen and the backglass
// and score view pages are core's.

const vpin = new VPinFECore();
window.vpin = vpin;                  // core and its overlays look for this name
window.receiveEvent = receiveEvent;  // core delivers every message through this one

const stage = document.querySelector(".stage");

async function start() {
  vpin.init();
  await vpin.ready;                  // the tables, the options and the layout are in

  // Input. Core moves the wheel, pages it and opens the menu and the collection picker.
  // Select is the one action it leaves to a theme.
  vpin.registerInputHandler((action) => {
    if (action === "select") vpin.launchTable(vpin.getCurrentTableIndex());
  });

  draw();
  document.body.dataset.ready = "true";
}

// --- 1. Options ---------------------------------------------------------------------
// options.json declares them and carries their defaults; core merges in what the person
// chose.

function option(key, fallback) {
  const value = vpin.themeConfig ? vpin.themeConfig[key] : undefined;
  return value === undefined ? fallback : value;
}

// --- 2. The selection ---------------------------------------------------------------
// Everything about the selected table is on its entry. A collection in the picker is a
// row with a name, a count and pictures.

const nameEl = document.getElementById("name");
const authorsEl = document.getElementById("authors");
const artEl = document.getElementById("art");
const cabEl = document.getElementById("cab");
const featuresEl = document.getElementById("features");
const addonsEl = document.getElementById("addons");
const yearEl = document.getElementById("year");
const makerEl = document.getElementById("maker");
const typeEl = document.getElementById("type");
const themesEl = document.getElementById("themes");
const emptyEl = document.getElementById("empty");
const screenEl = document.getElementById("screen");

const LONG_NAME = 16;
const FADE_MS = 400;

const TYPES = { EM: "Electro Mechanical", SS: "Solid State", PM: "Pure Mechanical" };

// Logos that ship with the theme, for a manufacturer core has none installed for.
const LOGOS = {
  "Bally": "Bally.png",
  "Capcom": "Capcom.png",
  "Chicago Coin": "Chicago Coin.png",
  "Data East": "Data East.png",
  "Gottlieb": "Gottlieb.png",
  "Maresa": "Maresa.png",
  "Midway": "Midway.png",
  "Playmatic": "Playmatic.png",
  "Sega": "Sega.png",
  "Stern": "Stern.png",
  "Taito": "Taito.png",
  "Taito do Brasil": "Taito.png",
  "Williams": "Williams.png",
  "Zaccaria": "Zaccaria.png",
};

function drawSelection(list) {
  const empty = list.length === 0;
  emptyEl.hidden = !empty;
  emptyEl.textContent = vpin.t("frontend.theme.no_tables_found", "No tables found");
  screenEl.hidden = empty;
  if (empty) return;

  document.getElementById("features-heading").textContent =
    vpin.t("frontend.theme.detected_features", "Detected Features");

  const picking = list.kind === "collection";
  stage.dataset.view = picking ? "collections" : "tables";
  if (picking) drawCollection(list.current);
  else drawTable(list.current, list.cursor);
}

function drawTable(entry, index) {
  const { game, table, assets } = entry;
  setName(game.name);
  authorsEl.textContent = table.authors.join(", ");
  yearEl.textContent = game.year || "";
  typeEl.textContent = typeName(game.type);
  themesEl.textContent = (game.themes || []).join(", ");
  drawMaker(game.manufacturer, index);

  drawArt(entry, index);
  drawCab(entry, index);

  drawTags(featuresEl, [
    ["Fleep", table.detects.fleep],
    ["Nfozzy", table.detects.nfozzy],
    ["SSF", table.detects.ssf],
    ["FastFlips", table.detects.fastflips],
    ["LUT", table.detects.lut],
    ["Scorbit", table.detects.scorbit],
  ]);
  drawTags(addonsEl, [
    ["AltSound", assets.alt_sound],
    ["AltColor", assets.alt_color],
    ["PuP-Pack", assets.pup_pack],
  ]);
}

function drawCollection(row) {
  setName(row.label);
  authorsEl.textContent = "";
  const count = row.table_count;
  yearEl.textContent = Number.isFinite(count)
    ? vpin.t("theme.tables", { one: "{count} Table", other: "{count} Tables" }, { count })
    : "";

  const art = row.image_url || (row.game_wheel_urls || [])[0] || "";
  artFader.show(art ? image(art) : fallbackNode(), art ? "load" : "now");
  cabFader.clear();
}

// A long name is set smaller so two lines still hold it.
function setName(text) {
  nameEl.textContent = text;
  nameEl.dataset.long = String(text.length > LONG_NAME);
}

function typeName(type) {
  return TYPES[type] ? vpin.t(`theme.type.${type.toLowerCase()}`, TYPES[type]) : type || "";
}

function image(url) {
  const node = document.createElement("img");
  node.alt = "";
  node.src = url;
  return node;
}

// The manufacturer's logo: the one core has installed, then the one that ships with the
// theme, then the name.
function drawMaker(manufacturer, index) {
  const url = vpin.getManufacturerLogoURL(index)
    || (LOGOS[manufacturer] ? `assets/manufacturer/${LOGOS[manufacturer]}` : "");
  const named = () => {
    const label = document.createElement("span");
    label.textContent = manufacturer || "";
    makerEl.replaceChildren(label);
  };
  if (!url) {
    named();
    return;
  }
  const logo = image(url);
  logo.alt = manufacturer || "";
  logo.addEventListener("error", () => {
    if (makerEl.contains(logo)) named();
  }, { once: true });
  makerEl.replaceChildren(logo);
}

// Every tag is drawn and the ones the table lacks stay dark, so the panel reads the same
// from table to table.
function drawTags(listEl, tags) {
  listEl.replaceChildren(...tags.map(([label, on]) => {
    const tag = document.createElement("li");
    tag.textContent = label;
    tag.classList.toggle("on", Boolean(on));
    return tag;
  }));
}

// --- The art ------------------------------------------------------------------------
// A fader holds the picture on screen. A new one loads at the back and fades in over the
// one already there; a later one supersedes it, so a slow load for a table no longer
// selected never shows.

function makeFader(container) {
  let token = 0;

  function clear() {
    token += 1;
    for (const layer of container.querySelectorAll(".layer")) retire(layer);
  }

  // The node waits, invisible, until `event` says it has something to show.
  function show(node, event) {
    token += 1;
    const mine = token;
    for (const layer of container.querySelectorAll(".entering")) discard(layer);

    const layer = document.createElement("div");
    layer.className = "layer entering";
    layer.appendChild(node);
    container.appendChild(layer);

    const reveal = () => {
      if (mine !== token || !layer.isConnected) return;
      for (const old of container.querySelectorAll(".layer:not(.entering):not(.exiting)")) {
        if (old !== layer) retire(old);
      }
      layer.offsetWidth;             // so the fade starts from the hidden look
      layer.classList.remove("entering");
    };
    // A picture that cannot be loaded is replaced by the placeholder, so the one before it
    // does not stay up under another table's name.
    const failed = () => {
      if (mine !== token || !layer.isConnected) return;
      release(layer);
      layer.replaceChildren(fallbackNode());
      reveal();
    };
    if (event === "now") requestAnimationFrame(reveal);
    else {
      node.addEventListener(event, reveal, { once: true });
      node.addEventListener("error", failed, { once: true });
    }
  }

  return { show, clear };
}

function retire(layer) {
  layer.classList.add("exiting");
  setTimeout(() => discard(layer), FADE_MS);
}

// A removed video keeps its connection open until it is told to let go.
function release(layer) {
  for (const video of layer.querySelectorAll("video")) {
    video.pause();
    video.removeAttribute("src");
    video.load();
  }
}

function discard(layer) {
  release(layer);
  layer.remove();
}

const artFader = makeFader(artEl);
const cabFader = makeFader(cabEl);

function fallbackNode() {
  const node = document.createElement("div");
  node.className = "art-fallback";
  node.textContent = vpin.t("theme.no_preview", "No preview");
  return node;
}

// The playfield picture, or its video when the person asked for it and the table has one.
function drawArt(entry, index) {
  const wantVideo = option("playfieldVideo", false) && entry.media.includes("playfield_video");
  const still = ["playfield", "playfield_fss"].find((kind) => entry.media.includes(kind));

  if (!wantVideo && !still) {
    artFader.show(fallbackNode(), "now");
    return;
  }

  let node;
  if (wantVideo) {
    node = document.createElement("video");
    // getMediaURL could answer with the still; getVideoURL is always the video.
    Object.assign(node, {
      src: vpin.getVideoURL(index, "playfield"),
      autoplay: true, loop: true, muted: true, playsInline: true,
    });
  } else {
    // getImageURL has no FSS fallback: a table with only an FSS picture would get the
    // placeholder.
    node = image(vpin.getImageURL(index, still));
  }

  // Core measures the art against the screen and sets how far to turn it; style.css fits
  // the turned picture to the frame.
  vpin.applyPlayfieldMediaRotation(node);
  artFader.show(node, wantVideo ? "loadeddata" : "load");
}

function drawCab(entry, index) {
  if (!entry.media.includes("cab")) {
    cabFader.clear();
    return;
  }
  cabFader.show(image(vpin.getImageURL(index, "cab")), "load");
}

// --- 3. The wheel -------------------------------------------------------------------
// Seven pictures with the selection in the middle one. A list shorter than that shows
// fewer and keeps the selection in the middle.

const SIDE = 3;

const wheelsEl = document.getElementById("wheels");

function drawWheels(list) {
  const shown = Math.min(2 * SIDE + 1, list.length);
  const before = Math.min(SIDE, Math.floor((shown - 1) / 2));
  const after = shown - 1 - before;

  const items = [];
  for (let offset = -before; offset <= after; offset += 1) {
    const item = document.createElement("li");
    item.classList.toggle("selected", offset === 0);
    item.appendChild(wheelOf(list, list.indexAfter(offset)));
    items.push(item);
  }
  wheelsEl.replaceChildren(...items);
}

// The wheel picture, or the name when there is none.
function wheelOf(list, index) {
  const item = list.items[index];
  const picking = list.kind === "collection";
  const url = picking
    ? item.image_url || (item.game_wheel_urls || [])[0]
    : item.media.includes("wheel") && vpin.getMediaURL(index, "wheel");
  if (url) return image(url);

  const label = document.createElement("span");
  label.className = "wheel-label";
  label.textContent = picking ? item.label : item.game.name;
  return label;
}

// --- 4. Messages --------------------------------------------------------------------
// Core needs to see every message first: it keeps the selection, the audio and the
// loading indicator in step with them. After that the theme draws.

async function receiveEvent(message) {
  await vpin.handleEvent(message);

  if (message.type === "TableIndexUpdate" || message.type === "TableDataChange") draw();
}

function draw() {
  const list = vpin.activeList();
  drawSelection(list);
  if (list.length > 0) drawWheels(list);
}

// Last, so every const above is set before start() reads it.
start();
