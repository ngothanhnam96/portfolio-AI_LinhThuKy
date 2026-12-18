import { makeCanvas, px, shade, tint, finishSprite } from "./pixel.js";

const cache = new Map();
// look: {shirt, hair, hat: null|"nonla"|"straw", skin}. dir: up/down/left/right. step: 0|1|2 (walk cycle)
export function personCanvas(look, dir = "down", step = 0) {
  const key = JSON.stringify(look) + dir + step;
  if (cache.has(key)) return cache.get(key);
  const [cv, x] = makeCanvas(16, 18);
  const L = look, skin = L.skin || "#f2c9a0";
  const bob = step === 1 || step === 2 ? 0 : 0;
  const legA = step === 1 ? 1 : 0, legB = step === 2 ? 1 : 0;
  // legs
  px(x, 5, 14 + (step === 1 ? -1 : 0), 3, 3 + (step === 1 ? 1 : 0), "#4a3a2a");
  px(x, 8, 14 + (step === 2 ? -1 : 0), 3, 3 + (step === 2 ? 1 : 0), "#4a3a2a");
  px(x, 5, 16, 3, 1, "#2a1e14"); px(x, 8, 16, 3, 1, "#2a1e14");
  // torso
  px(x, 4, 8 + bob, 8, 7, L.shirt); px(x, 4, 8 + bob, 8, 1, shade(L.shirt, 0.25)); px(x, 4, 13, 8, 1, tint(L.shirt, 0.2));
  px(x, 7, 9, 2, 5, tint(L.shirt, 0.15));
  const arm = (ax, f) => { px(x, ax, 9, 2, 4 + (f ? 1 : 0), L.shirt); px(x, ax, 12 + (f ? 1 : 0), 2, 2, skin); };
  if (dir === "left") { arm(6, step === 1); }
  else if (dir === "right") { arm(8, step === 2); }
  else { arm(2, step === 2); arm(12, step === 1); }
  // head
  px(x, 4, 3, 8, 6, skin);
  if (dir === "up") { px(x, 4, 3, 8, 6, L.hair); }
  else {
    const eyeY = 6;
    if (dir === "down") { px(x, 5, eyeY, 2, 2, "#1c1428"); px(x, 9, eyeY, 2, 2, "#1c1428"); px(x, 5, eyeY, 1, 1, "#fff"); px(x, 9, eyeY, 1, 1, "#fff"); px(x, 7, 8, 2, 1, "#c86a5a"); }
    if (dir === "left") { px(x, 4, eyeY, 2, 2, "#1c1428"); px(x, 4, eyeY, 1, 1, "#fff"); px(x, 8, 4, 4, 5, L.hair); }
    if (dir === "right") { px(x, 10, eyeY, 2, 2, "#1c1428"); px(x, 11, eyeY, 1, 1, "#fff"); px(x, 4, 4, 4, 5, L.hair); }
    px(x, 4, 3, 8, 2, L.hair);
    px(x, 4, 5, 1, 2, dir === "down" ? L.hair : L.hair);
  }
  // hats
  if (L.hat === "nonla") {
    px(x, 7, 0, 2, 1, "#e8d08a"); px(x, 6, 1, 4, 1, "#e8d08a"); px(x, 5, 2, 6, 1, "#f0dc9c"); px(x, 3, 3, 10, 1, "#e8d08a"); px(x, 2, 4, 12, 1, "#cdb26a"); px(x, 2, 4, 12, 1, "#cdb26a");
    px(x, 4, 5, 1, 3, "#c8503a"); px(x, 11, 5, 1, 3, "#c8503a");
  } else if (L.hat === "straw") {
    px(x, 5, 1, 6, 2, "#e8c85a"); px(x, 2, 3, 12, 1, "#f0d878"); px(x, 2, 4, 12, 1, "#c8a238"); px(x, 5, 2, 6, 1, "#c8503a");
  }
  const out = finishSprite(cv, { rim: false });
  cache.set(key, out);
  return out;
}

export function ballCanvas(color) {
  const key = "ball" + color;
  if (cache.has(key)) return cache.get(key);
  const [cv, x] = makeCanvas(16, 16);
  x.fillStyle = "#6a4020"; x.fillRect(2, 8, 12, 6); x.fillStyle = "#a8743c"; x.fillRect(2, 8, 12, 2);
  x.fillStyle = "#e8e0d0"; x.beginPath(); x.arc(8, 6, 4.5, 0, 7); x.fill();
  x.fillStyle = color; x.beginPath(); x.arc(8, 6, 4.5, Math.PI, 0); x.fill();
  x.fillStyle = "#1c1428"; x.fillRect(3.5, 5.6, 9, 1.2); x.fillStyle = "#fff"; x.fillRect(7, 5, 2, 2);
  const out = finishSprite(cv, { rim: false });
  cache.set(key, out);
  return out;
}

export function itemCanvas() {
  if (cache.has("item")) return cache.get("item");
  const [cv, x] = makeCanvas(16, 16);
  x.fillStyle = "#c8503a"; x.beginPath(); x.arc(8, 9, 5, 0, 7); x.fill();
  x.fillStyle = "#f08a6a"; x.fillRect(4, 6, 3, 2);
  x.fillStyle = "#3a8a3a"; x.fillRect(7, 2, 3, 3); x.fillStyle = "#ffe9a0"; x.fillRect(6, 3, 1, 1);
  x.fillStyle = "#fff"; x.fillRect(6, 8, 4, 1); x.fillRect(7, 7, 2, 3);
  const out = finishSprite(cv, { rim: false });
  cache.set("item", out);
  return out;
}
