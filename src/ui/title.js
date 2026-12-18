import { W, H, text, FONT } from "./engine.js";
import { creatureCanvas } from "./creatures.js";

const STARTERS = ["hon", "quynhi", "choiloc"];
export function drawTitle(ctx, R) {
  const t = R.time;
  const sky = ctx.createLinearGradient(0, 0, 0, 230);
  sky.addColorStop(0, "#241a52"); sky.addColorStop(0.45, "#6a3f8f"); sky.addColorStop(0.8, "#f0a070"); sky.addColorStop(1, "#ffd9a0");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 240);
  // sun and stars
  for (let i = 0; i < 40; i++) { ctx.fillStyle = `rgba(255,255,255,${0.25 + 0.35 * Math.sin(t * 1.5 + i * 1.7)})`; ctx.fillRect((i * 83) % W, (i * 37) % 120, 2, 2); }
  const sg = ctx.createRadialGradient(360, 168, 4, 360, 168, 70); sg.addColorStop(0, "#fff6c8"); sg.addColorStop(0.35, "#ffd37a"); sg.addColorStop(1, "#ffd37a00"); ctx.fillStyle = sg; ctx.fillRect(250, 80, 220, 180);
  // mountain layers with drifting mist
  const layer = (col, base, amp, sp, off) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, 260); for (let x = 0; x <= W; x += 8) ctx.lineTo(x, base - Math.abs(Math.sin((x + off) * sp)) * amp - Math.sin((x + off) * sp * 2.3) * amp * 0.3); ctx.lineTo(W, 260); ctx.fill(); };
  layer("#7a4f98", 190, 60, 0.011, 40); layer("#5a3a86", 210, 55, 0.014, 160); layer("#3c2a6a", 232, 45, 0.017, 300);
  ctx.fillStyle = "#ffffff1c";
  for (let i = 0; i < 5; i++) { const x = ((t * 10 + i * 140) % (W + 280)) - 140; ctx.beginPath(); ctx.ellipse(x, 170 + i * 16, 150, 14, 0, 0, 7); ctx.fill(); }
  ctx.fillStyle = "#2a1c52"; ctx.fillRect(0, 258, W, 62);
  ctx.fillStyle = "#3a2a6a"; ctx.fillRect(0, 258, W, 3);
  ctx.imageSmoothingEnabled = false;
  STARTERS.forEach((id, i) => ctx.drawImage(creatureCanvas(id), 78 + i * 128, 232 + Math.sin(t * 2 + i * 1.3) * 3, 80, 80));
  // lanterns
  for (let i = 0; i < 7; i++) { const x = (i * 83 + 40) % W, y = 40 + ((i * 53 + 20) % 60) + Math.sin(t * 0.8 + i) * 6; const gl = ctx.createRadialGradient(x, y, 1, x, y, 16); gl.addColorStop(0, "#ffe27acc"); gl.addColorStop(1, "#ffe27a00"); ctx.fillStyle = gl; ctx.fillRect(x - 16, y - 16, 32, 32); ctx.fillStyle = "#e8502e"; ctx.fillRect(x - 3, y - 4, 6, 8); ctx.fillStyle = "#ffe27a"; ctx.fillRect(x - 1, y - 2, 2, 4); }
  // logo
  ctx.textAlign = "center";
  ctx.font = `900 54px ${FONT}`; ctx.lineJoin = "round";
  const y = 100 + Math.sin(t * 1.4) * 2;
  ctx.strokeStyle = "#1c1428"; ctx.lineWidth = 10; ctx.strokeText("Linh Thú Ký", W / 2, y);
  const lg = ctx.createLinearGradient(0, y - 44, 0, y + 6); lg.addColorStop(0, "#fff2b0"); lg.addColorStop(1, "#f0a830"); ctx.fillStyle = lg; ctx.fillText("Linh Thú Ký", W / 2, y);
  ctx.font = `bold 17px ${FONT}`; ctx.strokeStyle = "#1c1428"; ctx.lineWidth = 5; ctx.strokeText("Hành trình Vùng Sương", W / 2, y + 30); ctx.fillStyle = "#ffe9c0"; ctx.fillText("Hành trình Vùng Sương", W / 2, y + 30);
  if (!R.titleMenu) text(ctx, "Nhấn A để bắt đầu", W / 2, 230, { size: 14, align: "center", color: "#fff", shadow: "#00000099" });
}
