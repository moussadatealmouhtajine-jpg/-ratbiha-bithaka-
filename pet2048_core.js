/* ===== Pet 2048 — core logic (pure, no DOM) ===== */
var N = 4;
var Pets = [
  { v: 2, e: "🐣", ar: "كتكوت", bg: "#FFF0C9", bg2: "#FFE29A", ink: "#8A5300", glow: "rgba(255,206,84,.55)" },
  { v: 4, e: "🐰", ar: "أرنب", bg: "#FFE3E9", bg2: "#FFC0D0", ink: "#A3224A", glow: "rgba(255,145,178,.55)" },
  { v: 8, e: "🐱", ar: "قطة", bg: "#FFDFC4", bg2: "#FFB98A", ink: "#9C4415", glow: "rgba(255,160,92,.55)" },
  { v: 16, e: "🐶", ar: "كلب", bg: "#DDF0FF", bg2: "#A9D8FF", ink: "#13527E", glow: "rgba(104,180,248,.55)" },
  { v: 32, e: "🐹", ar: "هامستر", bg: "#FFD8C2", bg2: "#FFB891", ink: "#8F3E14", glow: "rgba(255,150,100,.55)" },
  { v: 64, e: "🐼", ar: "باندا", bg: "#EDE9E3", bg2: "#D2CBC1", ink: "#3A342C", glow: "rgba(160,150,135,.45)" },
  { v: 128, e: "🦊", ar: "ثعلب", bg: "#FFE0B8", bg2: "#FFC178", ink: "#8A4A00", glow: "rgba(255,178,72,.6)" },
  { v: 256, e: "🐨", ar: "كوالا", bg: "#DDECEC", bg2: "#B7D4D4", ink: "#255A5A", glow: "rgba(120,180,180,.5)" },
  { v: 512, e: "🦁", ar: "أسد", bg: "#FFEBBA", bg2: "#FFD460", ink: "#7C5300", glow: "rgba(255,204,64,.65)" },
  { v: 1024, e: "🐯", ar: "نمر", bg: "#FFEFA6", bg2: "#FFD23F", ink: "#6E4B00", glow: "rgba(255,190,40,.7)" },
  { v: 2048, e: "🐉", ar: "تنين", bg: "#DCD6FF", bg2: "#A79AFF", ink: "#2C2170", glow: "rgba(150,130,255,.75)" },
  { v: 4096, e: "🦄", ar: "وحيد القرن", bg: "#FFD9F3", bg2: "#FF9BE8", ink: "#7A1A63", glow: "rgba(255,130,225,.75)" }
];
var PetIndex = (function () { var m = {}; for (var i = 0; i < Pets.length; i++) m[Pets[i].v] = Pets[i]; return m; })();

function petOf(v) {
  if (PetIndex[v]) return PetIndex[v];
  var top = Pets[Pets.length - 1];
  var o = {}; for (var k in top) o[k] = top[k]; o.v = v; return o;
}

function emptyBoard() {
  var b = [];
  for (var r = 0; r < N; r++) b.push([0, 0, 0, 0]);
  return b;
}
function cloneBoard(b) { return b.map(function (row) { return row.slice(); }); }

function emptyCells(b) {
  var out = [];
  for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) if (!b[r][c]) out.push([r, c]);
  return out;
}

var rngFn = null;
function rng() { return rngFn ? rngFn() : Math.random(); }

function addRandomTile(b, forced) {
  var cells = emptyCells(b);
  if (!cells.length) return null;
  var pick = forced && forced.cell ? forced.cell : cells[Math.floor(rng() * cells.length) % cells.length];
  var val = forced && forced.value ? forced.value : (rng() < 0.9 ? 2 : 4);
  b[pick[0]][pick[1]] = val;
  return { r: pick[0], c: pick[1], v: val };
}

// Order of cells along each line, from the edge we slide towards.
function lineCoords(dir) {
  var lines = [];
  for (var i = 0; i < N; i++) {
    var coords = [];
    for (var j = 0; j < N; j++) {
      if (dir === 0) coords.push([j, i]);              // up
      else if (dir === 2) coords.push([N - 1 - j, i]); // down
      else if (dir === 3) coords.push([i, j]);         // left
      else coords.push([i, N - 1 - j]);                // right
    }
    lines.push(coords);
  }
  return lines;
}

function slide(b, dir) {
  var lines = lineCoords(dir);
  var moved = false, gained = 0, merges = [];
  for (var L = 0; L < lines.length; L++) {
    var coords = lines[L];
    var vals = [];
    for (var q = 0; q < coords.length; q++) {
      var v0 = b[coords[q][0]][coords[q][1]];
      if (v0 > 0) vals.push(v0);
    }
    var out = [], mflags = [], i = 0;
    while (i < vals.length) {
      if (i + 1 < vals.length && vals[i] === vals[i + 1]) {
        out.push(vals[i] * 2); mflags.push(true); gained += vals[i] * 2; i += 2;
      } else {
        out.push(vals[i]); mflags.push(false); i += 1;
      }
    }
    for (var k = 0; k < N; k++) {
      var rc = coords[k];
      var nv = k < out.length ? out[k] : 0;
      if (b[rc[0]][rc[1]] !== nv) moved = true;
      b[rc[0]][rc[1]] = nv;
      if (k < out.length && mflags[k]) merges.push({ r: rc[0], c: rc[1], v: out[k] });
    }
  }
  return { moved: moved, gained: gained, merges: merges };
}

function canMove(b) {
  for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) {
    var v = b[r][c];
    if (!v) return true;
    if (c + 1 < N && b[r][c + 1] === v) return true;
    if (r + 1 < N && b[r + 1][c] === v) return true;
  }
  return false;
}

function maxTile(b) {
  var m = 0;
  for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) if (b[r][c] > m) m = b[r][c];
  return m;
}

// A full turn: slide, spawn one new tile, then evaluate state.
function move(b, dir) {
  var res = slide(b, dir);
  if (!res.moved) return { moved: false, gained: 0, merges: [], spawn: null, won: false, over: false };
  var spawn = addRandomTile(b);
  return { moved: true, gained: res.gained, merges: res.merges, spawn: spawn, won: maxTile(b) >= 2048, over: !canMove(b) };
}

// Greedy heuristic used only by the automated tests.
function bestDir(b) {
  var best = -1, bestScore = -Infinity;
  for (var d = 0; d < 4; d++) {
    var t = cloneBoard(b);
    var r = slide(t, d);
    if (!r.moved) continue;
    var s = emptyCells(t).length * 10 + r.gained * 0.5 + (d === 2 ? 2 : 0);
    if (s > bestScore) { bestScore = s; best = d; }
  }
  return best;
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    N: N, Pets: Pets, emptyBoard: emptyBoard, cloneBoard: cloneBoard, emptyCells: emptyCells,
    addRandomTile: addRandomTile, lineCoords: lineCoords, slide: slide, canMove: canMove,
    maxTile: maxTile, move: move, bestDir: bestDir, petOf: petOf,
    setRng: function (f) { rngFn = f; }
  };
}
