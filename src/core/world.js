// Nine hand-built maps, assembled from rectangles so there are no miscounted rows.
// Tiles: . path  g grass  G tall grass  f flower  T tree  Y bamboo  w water  B bridge  R roof  W wall
//        D door  S sign  F fence  r rock  p floor  c counter  h shelf  m mat  t pillar  z temple floor  a altar

export const BLOCKED = new Set(["T", "Y", "w", "R", "W", "S", "F", "r", "c", "h", "t", "a", "x"]);
export const isBlockedTile = (ch) => BLOCKED.has(ch);

function grid(w, h, ch) { return Array.from({ length: h }, () => Array(w).fill(ch)); }
function rect(g, x, y, w, h, ch) {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (g[j] && g[j][i] !== undefined) g[j][i] = ch;
}
function put(g, x, y, ch) { if (g[y] && g[y][x] !== undefined) g[y][x] = ch; }
function border(g, ch) { const h = g.length, w = g[0].length; rect(g, 0, 0, w, 1, ch); rect(g, 0, h - 1, w, 1, ch); rect(g, 0, 0, 1, h, ch); rect(g, w - 1, 0, 1, h, ch); }
function house(g, x, y, w, doorX) { rect(g, x, y, w, 2, "R"); rect(g, x, y + 2, w, 1, "W"); put(g, doorX, y + 2, "D"); }
function sprinkle(g, onto, ch, step, seed) {
  for (let j = 0; j < g.length; j++) for (let i = 0; i < g[0].length; i++) {
    const h = ((i * 73856093) ^ (j * 19349663) ^ (seed * 83492791)) >>> 0;
    if (g[j][i] === onto && h % step === 0) g[j][i] = ch;
  }
}
const rows = (g) => g.map((r) => r.join(""));

function mk(def, build) { const g = grid(def.w, def.h, def.fill || "g"); build(g); return { ...def, rows: rows(g) }; }

const P = (shirt, hair, hat = null, skin = "#f2c9a0") => ({ shirt, hair, hat, skin });

export const MAPS = {
  lang: mk({ id: "lang", name: "Làng Sương", w: 24, h: 18, kind: "town", music: "village", encounters: [],
    warps: [
      { x: 5, y: 4, to: "nha", tx: 3, ty: 5 }, { x: 18, y: 4, to: "lab", tx: 4, ty: 6 },
      { x: 11, y: 17, to: "duong1", tx: 9, ty: 1, req: "starter", msg: "Bà Rêu đang đợi con ở nhà lớn. Con hãy ghé qua trước đã!" },
      { x: 12, y: 17, to: "duong1", tx: 10, ty: 1, req: "starter", msg: "Bà Rêu đang đợi con ở nhà lớn. Con hãy ghé qua trước đã!" },
    ],
    npcs: [
      { id: "kid", x: 8, y: 12, dir: "down", look: P("#e8a030", "#3a2a1a", "straw"), lines: ["Cậu có biết không? Sương sớm ở làng mình là hơi thở của linh thú đó.", "Tớ cũng muốn có một bạn đồng hành!"] },
      { id: "ong", x: 15, y: 10, dir: "left", look: P("#7a8a6a", "#c8c8c0", "nonla"), lines: ["Hồi ta còn trẻ, cả làng chỉ có ba người dám vào Rừng Trúc.", "Đi về hướng nam rồi tới Chợ Nổi nhé. Nhớ mang theo thuốc."] },
      { id: "co", x: 16, y: 16, dir: "up", look: P("#d85a7a", "#2a1a1a", null), lines: ["Hồ này có cá chép rất lớn. Bà Rêu bảo chúng đang đợi nước dâng để vượt thác."] },
    ] },
    (g) => {
      border(g, "T"); rect(g, 1, 1, 22, 1, "T"); rect(g, 11, 17, 2, 1, ".");
      house(g, 3, 2, 5, 5); house(g, 15, 2, 7, 18);
      rect(g, 5, 5, 1, 5, "."); rect(g, 18, 5, 1, 5, "."); rect(g, 3, 9, 17, 1, "."); rect(g, 11, 9, 2, 8, ".");
      rect(g, 16, 12, 6, 4, "w"); rect(g, 15, 11, 8, 1, "F"); rect(g, 15, 12, 1, 4, "F");
      put(g, 9, 10, "S"); rect(g, 2, 12, 3, 3, "T"); rect(g, 19, 7, 2, 2, "T");
      sprinkle(g, "g", "f", 11, 1);
    }),

  nha: mk({ id: "nha", name: "Nhà của bạn", w: 8, h: 7, fill: "p", kind: "indoor", music: "village", encounters: [],
    warps: [{ x: 3, y: 6, to: "lang", tx: 5, ty: 5 }, { x: 4, y: 6, to: "lang", tx: 5, ty: 5 }],
    npcs: [{ id: "me", x: 5, y: 3, dir: "left", look: P("#d86a4a", "#2a1a1a", null), lines: ["Dậy rồi hả con? Bà Rêu nhắn con ghé nhà lớn đầu làng, chỗ có mái ngói đỏ.", "Ăn bát cháo đã rồi hẵng đi. Nhớ mặc ấm — sương hôm nay dày lắm."] }] },
    (g) => { rect(g, 0, 0, 8, 2, "W"); put(g, 1, 1, "h"); put(g, 6, 1, "h"); put(g, 3, 1, "h"); rect(g, 0, 6, 8, 1, "W"); put(g, 3, 6, "m"); put(g, 4, 6, "m"); rect(g, 0, 0, 1, 7, "W"); rect(g, 7, 0, 1, 7, "W"); put(g, 6, 4, "h"); }),

  lab: mk({ id: "lab", name: "Nhà Bà Rêu", w: 10, h: 8, fill: "p", kind: "indoor", music: "village", encounters: [],
    warps: [{ x: 4, y: 7, to: "lang", tx: 18, ty: 5 }, { x: 5, y: 7, to: "lang", tx: 18, ty: 5 }],
    npcs: [
      { id: "ba", kind: "elder", x: 5, y: 3, dir: "down", look: P("#8a5a9a", "#d8d8d8", "nonla", "#e8b890"), lines: [] },
      { id: "ball_hon", kind: "ball", sp: "hon", x: 3, y: 2, dir: "down", look: null, lines: [] },
      { id: "ball_quynhi", kind: "ball", sp: "quynhi", x: 5, y: 2, dir: "down", look: null, lines: [] },
      { id: "ball_choiloc", kind: "ball", sp: "choiloc", x: 7, y: 2, dir: "down", look: null, lines: [] },
    ] },
    (g) => { rect(g, 0, 0, 10, 1, "W"); rect(g, 0, 7, 10, 1, "W"); rect(g, 0, 0, 1, 8, "W"); rect(g, 9, 0, 1, 8, "W"); put(g, 4, 7, "m"); put(g, 5, 7, "m"); rect(g, 1, 1, 8, 1, "h"); rect(g, 2, 2, 1, 1, "c"); rect(g, 4, 2, 1, 1, "c"); rect(g, 6, 2, 1, 1, "c"); rect(g, 8, 2, 1, 1, "c"); }),

  duong1: mk({ id: "duong1", name: "Đường Lúa", w: 20, h: 30, kind: "route", music: "route",
    encounters: [{ sp: "chuotlua", min: 2, max: 4, weight: 40 }, { sp: "cotrang", min: 3, max: 5, weight: 25 }, { sp: "echmua", min: 3, max: 5, weight: 14 }, { sp: "senreu", min: 3, max: 5, weight: 11 }, { sp: "domdom", min: 4, max: 5, weight: 10 }],
    warps: [
      { x: 9, y: 0, to: "lang", tx: 11, ty: 16 }, { x: 10, y: 0, to: "lang", tx: 12, ty: 16 },
      { x: 13, y: 29, to: "cho", tx: 12, ty: 1 },
    ],
    npcs: [
      { id: "cu_ti", kind: "trainer", x: 4, y: 11, dir: "up", sight: 4, look: P("#4a7ac8", "#2a1a1a", "straw"), trainer: { name: "Cu Tí", reward: 22, intro: "Này! Cậu có linh thú thì phải đấu một trận!", win: "Thua rồi… cậu giỏi thật.", party: [["chuotlua", 3], ["cotrang", 3]] } },
      { id: "be_na", kind: "trainer", x: 13, y: 22, dir: "up", sight: 4, look: P("#e86aa0", "#4a2a1a", null), trainer: { name: "Bé Na", reward: 26, intro: "Tớ vừa bắt được hai bạn mới. Đấu thử nhé!", win: "Hu hu… lần sau tớ sẽ thắng.", party: [["echmua", 4], ["senreu", 4]] } },
      { id: "item_potion", kind: "item", x: 16, y: 2, item: "potion", count: 2, look: null, lines: [] },
      { id: "item_jar", kind: "item", x: 2, y: 22, item: "jar", count: 3, look: null, lines: [] },
    ] },
    (g) => {
      border(g, "T"); rect(g, 9, 0, 2, 1, ".");
      rect(g, 9, 0, 2, 8, "."); rect(g, 4, 7, 7, 2, "."); rect(g, 4, 8, 1, 9, "."); rect(g, 4, 16, 10, 2, "."); rect(g, 13, 16, 1, 14, ".");
      rect(g, 3, 9, 1, 7, "T"); rect(g, 5, 9, 1, 7, "T"); rect(g, 12, 18, 1, 9, "T"); rect(g, 14, 18, 1, 9, "T");
      rect(g, 1, 9, 2, 6, "G"); rect(g, 6, 10, 5, 4, "G"); rect(g, 15, 3, 3, 6, "G"); rect(g, 15, 19, 3, 7, "G"); rect(g, 6, 19, 5, 6, "G"); rect(g, 1, 19, 4, 5, "G"); rect(g, 6, 2, 3, 4, "G");
      rect(g, 15, 11, 3, 4, "w"); rect(g, 1, 1, 4, 3, "T"); rect(g, 12, 3, 3, 3, "T"); rect(g, 1, 26, 8, 3, "T"); rect(g, 15, 27, 3, 2, "T");
      put(g, 8, 8, "S"); rect(g, 13, 28, 1, 1, ".");
      sprinkle(g, "g", "f", 9, 2);
    }),

  cho: mk({ id: "cho", name: "Chợ Nổi", w: 26, h: 20, kind: "town", music: "village", encounters: [],
    warps: [
      { x: 12, y: 0, to: "duong1", tx: 13, ty: 28 }, { x: 13, y: 0, to: "duong1", tx: 13, ty: 28 },
      { x: 5, y: 4, to: "tram", tx: 4, ty: 6 }, { x: 19, y: 4, to: "shop", tx: 3, ty: 5 },
      { x: 25, y: 15, to: "rung", tx: 1, ty: 8 }, { x: 25, y: 16, to: "rung", tx: 1, ty: 9 },
    ],
    npcs: [
      { id: "chai", x: 9, y: 8, dir: "down", look: P("#4a8a9a", "#3a2a1a", "nonla"), lines: ["Chợ Nổi họp từ lúc trời chưa sáng. Thuyền nào cũng chất đầy trái cây!", "Muốn chữa linh thú thì ghé Trạm Linh, nhà mái xanh bên trái."] },
      { id: "be", x: 15, y: 13, dir: "left", look: P("#d8b030", "#1a1a1a", "straw"), lines: ["Đền Mây ở cuối Rừng Trúc, phía đông. Thầy Cả Vân không dễ thắng đâu.", "Trước khi vào, nhớ chữa linh thú nhé!"] },
      { id: "ba2", x: 6, y: 15, dir: "right", look: P("#c8503a", "#d0d0d0", "nonla"), lines: ["Linh thú cùng hệ với đòn đánh sẽ mạnh hơn. Lửa thắng cây, cây thắng nước và đất, nước thắng lửa."] },
    ] },
    (g) => {
      border(g, "T"); rect(g, 12, 0, 2, 1, ".");
      house(g, 3, 2, 6, 5); house(g, 16, 2, 6, 19);
      rect(g, 5, 5, 1, 3, "."); rect(g, 19, 5, 1, 3, "."); rect(g, 5, 7, 15, 1, "."); rect(g, 12, 1, 2, 8, ".");
      rect(g, 1, 9, 24, 3, "w"); rect(g, 12, 9, 2, 3, "B");
      rect(g, 12, 12, 2, 4, "."); rect(g, 12, 15, 13, 2, ".");
      rect(g, 25, 15, 1, 2, ".");
      put(g, 10, 6, "S"); rect(g, 2, 13, 3, 4, "T"); rect(g, 19, 13, 4, 2, "T"); rect(g, 7, 17, 5, 1, "F");
      sprinkle(g, "g", "f", 8, 3);
    }),

  tram: mk({ id: "tram", name: "Trạm Linh", w: 10, h: 8, fill: "p", kind: "indoor", music: "village", encounters: [],
    warps: [{ x: 4, y: 7, to: "cho", tx: 5, ty: 5 }, { x: 5, y: 7, to: "cho", tx: 5, ty: 5 }],
    npcs: [{ id: "nurse", kind: "nurse", x: 4, y: 1, dir: "down", look: P("#58b8a0", "#1a1a1a", null), lines: [] }] },
    (g) => { rect(g, 0, 0, 10, 1, "W"); rect(g, 0, 7, 10, 1, "W"); rect(g, 0, 0, 1, 8, "W"); rect(g, 9, 0, 1, 8, "W"); put(g, 4, 7, "m"); put(g, 5, 7, "m"); rect(g, 2, 2, 5, 1, "c"); put(g, 1, 1, "h"); put(g, 7, 1, "h"); put(g, 8, 1, "h"); }),

  shop: mk({ id: "shop", name: "Tiệm Tạp Hóa", w: 8, h: 7, fill: "p", kind: "indoor", music: "village", encounters: [],
    warps: [{ x: 3, y: 6, to: "cho", tx: 19, ty: 5 }, { x: 4, y: 6, to: "cho", tx: 19, ty: 5 }],
    npcs: [{ id: "clerk", kind: "shop", x: 3, y: 1, dir: "down", look: P("#c89a40", "#3a2a1a", "straw"), lines: [] }] },
    (g) => { rect(g, 0, 0, 8, 1, "W"); rect(g, 0, 6, 8, 1, "W"); rect(g, 0, 0, 1, 7, "W"); rect(g, 7, 0, 1, 7, "W"); put(g, 3, 6, "m"); put(g, 4, 6, "m"); rect(g, 1, 2, 4, 1, "c"); put(g, 1, 1, "h"); put(g, 5, 1, "h"); put(g, 6, 1, "h"); put(g, 6, 3, "h"); put(g, 6, 4, "h"); }),

  rung: mk({ id: "rung", name: "Rừng Trúc", w: 28, h: 18, kind: "route", music: "route",
    encounters: [{ sp: "rantre", min: 6, max: 9, weight: 22 }, { sp: "chuonkim", min: 6, max: 9, weight: 20 }, { sp: "doihang", min: 7, max: 10, weight: 14 }, { sp: "thachsung", min: 7, max: 10, weight: 14 }, { sp: "echmua", min: 6, max: 9, weight: 10 }, { sp: "senreu", min: 6, max: 9, weight: 10 }, { sp: "chuotvang", min: 8, max: 10, weight: 6 }, { sp: "domdom", min: 7, max: 10, weight: 8 }],
    warps: [
      { x: 0, y: 8, to: "cho", tx: 24, ty: 15 }, { x: 0, y: 9, to: "cho", tx: 24, ty: 16 },
      { x: 24, y: 2, to: "den", tx: 6, ty: 12, reqTrials: 3, msg: "Cửa Đền Mây chỉ mở cho ai đã qua cả ba Thử Thách của Rừng Trúc." },
      { x: 25, y: 2, to: "den", tx: 7, ty: 12, reqTrials: 3, msg: "Cửa Đền Mây chỉ mở cho ai đã qua cả ba Thử Thách của Rừng Trúc." },
    ],
    npcs: [
      { id: "nong", kind: "trainer", badge: "dat", x: 9, y: 8, dir: "left", sight: 5, look: P("#6a8a3a", "#2a1a1a", "nonla"), trainer: { name: "Bác Nông", reward: 30, intro: "Ruộng của bác chạy ra tận rừng. Đây là Thử Thách Ruộng — qua được bác mới cho đi tiếp!", win: "Hà, trẻ bây giờ khỏe thật. Huy hiệu Đất giờ là của cháu rồi.", party: [["trauda", 8], ["rantre", 8]] } },
      { id: "co_may", kind: "trainer", badge: "gio", x: 17, y: 9, dir: "left", sight: 5, look: P("#8ab0e0", "#e8e0d0", null), trainer: { name: "Cô Mây", reward: 34, intro: "Gió báo trước cậu sẽ tới. Thử Thách Gió bắt đầu nhé!", win: "Gió đổi chiều rồi… Huy hiệu Gió thuộc về cậu.", party: [["cotrang", 9], ["chuonkim", 9], ["domdom", 9]] } },
      { id: "co_bo", kind: "trainer", badge: "nuoc", x: 12, y: 13, dir: "up", sight: 4, look: P("#d8884a", "#4a2a10", "straw"), trainer: { name: "Cậu Bơ", reward: 30, intro: "Tớ giữ Thử Thách Suối ở khúc này. Cậu đấu với tớ nhé?", win: "Cá của tớ còn phải luyện thêm. Huy hiệu Nước cậu giữ đi.", party: [["chepcon", 8], ["echmua", 9]] } },
      { id: "item_p2", kind: "item", x: 2, y: 3, item: "potion2", count: 1, look: null, lines: [] },
      { id: "item_cure", kind: "item", x: 21, y: 15, item: "cure", count: 2, look: null, lines: [] },
    ] },
    (g) => {
      rect(g, 0, 0, 28, 18, "Y"); rect(g, 1, 3, 20, 14, "g"); rect(g, 21, 3, 6, 14, "g");
      rect(g, 0, 8, 25, 2, "."); rect(g, 24, 2, 2, 8, ".");
      rect(g, 21, 0, 7, 2, "R"); rect(g, 21, 2, 7, 1, "W"); rect(g, 24, 2, 2, 1, "D");
      rect(g, 1, 4, 18, 3, "G"); rect(g, 2, 11, 16, 5, "G"); rect(g, 19, 11, 6, 5, "G"); rect(g, 12, 3, 8, 1, "g");
      rect(g, 9, 10, 1, 1, "g"); rect(g, 6, 7, 3, 1, "g"); rect(g, 11, 8, 6, 2, "."); rect(g, 12, 12, 1, 3, ".");
      rect(g, 18, 3, 3, 3, "Y"); rect(g, 7, 15, 3, 2, "Y"); rect(g, 1, 1, 4, 2, "g"); put(g, 8, 8, "g"); rect(g, 0, 8, 25, 2, ".");
      put(g, 22, 8, "S"); rect(g, 26, 3, 1, 14, "Y");
      sprinkle(g, "g", "f", 14, 4);
    }),

  den: mk({ id: "den", name: "Đền Mây", w: 14, h: 14, fill: "z", kind: "temple", music: "temple", encounters: [],
    warps: [{ x: 6, y: 13, to: "rung", tx: 24, ty: 3 }, { x: 7, y: 13, to: "rung", tx: 25, ty: 3 }],
    npcs: [
      { id: "tro_lam", kind: "trainer", x: 6, y: 9, dir: "down", sight: 4, look: P("#3a6aa8", "#1a1a1a", null), trainer: { name: "Sư Trò Lam", reward: 40, intro: "Đền Mây chỉ mở cho ai có đủ bản lĩnh. Mời cậu!", win: "Xin mời đi tiếp.", party: [["thachsung", 11], ["doihang", 11]] } },
      { id: "tro_hac", kind: "trainer", x: 7, y: 6, dir: "down", sight: 3, look: P("#2a2a3a", "#1a1a1a", null), trainer: { name: "Sư Trò Hạc", reward: 44, intro: "Thầy Cả đang chờ ở bàn thờ. Nhưng trước hết hãy qua tôi!", win: "Thầy sẽ hài lòng.", party: [["chuotvang", 12], ["echsam", 12]] } },
      { id: "thay_van", kind: "boss", badge: "may", x: 7, y: 3, dir: "down", sight: 4, look: P("#e8d890", "#e8e8e8", "nonla", "#e0b080"), trainer: { name: "Thầy Cả Vân", reward: 120, intro: "Ta giữ Đền Mây từ lúc gió còn chưa có tên. Hãy cho ta thấy tình bạn giữa con và linh thú!", win: "Tuyệt vời. Con xứng đáng với huy hiệu Mây.", party: [["trauda", 13], ["denma", 13], ["comay", 14], ["thachvuong", 16]] } },
      { id: "vanlong", kind: "legend", x: 7, y: 1, dir: "down", look: null, lines: [] },
    ] },
    (g) => {
      rect(g, 0, 0, 14, 1, "W"); rect(g, 0, 13, 14, 1, "W"); rect(g, 0, 0, 1, 14, "W"); rect(g, 13, 0, 1, 14, "W");
      put(g, 6, 13, "m"); put(g, 7, 13, "m");
      rect(g, 5, 1, 4, 1, "a"); put(g, 2, 3, "t"); put(g, 11, 3, "t"); put(g, 2, 6, "t"); put(g, 11, 6, "t"); put(g, 2, 9, "t"); put(g, 11, 9, "t");
      rect(g, 1, 11, 2, 1, "h"); rect(g, 11, 11, 2, 1, "h");
    }),
};

export const MAP_IDS = Object.keys(MAPS);
export const tileAt = (map, x, y) => (y >= 0 && y < map.h && x >= 0 && x < map.w ? map.rows[y][x] : "x");
export const warpAt = (map, x, y) => map.warps.find((w) => w.x === x && w.y === y) || null;
