// Seven elements. Hỏa > Mộc > Thổ > Lôi > Thủy > Hỏa form the main ring; Phong cuts Mộc.
export const TYPES = {
  thuong: { name: "Thường", color: "#a9a98b" },
  hoa: { name: "Hỏa", color: "#ee6a3c" },
  thuy: { name: "Thủy", color: "#4a90e0" },
  moc: { name: "Mộc", color: "#5cb85c" },
  loi: { name: "Lôi", color: "#f2c744" },
  tho: { name: "Thổ", color: "#b08a55" },
  phong: { name: "Phong", color: "#8fb8d8" },
};
const CHART = {
  hoa: { moc: 2, thuy: 0.5, hoa: 0.5, tho: 0.5 },
  thuy: { hoa: 2, tho: 2, thuy: 0.5, moc: 0.5 },
  moc: { thuy: 2, tho: 2, hoa: 0.5, moc: 0.5, phong: 0.5 },
  loi: { thuy: 2, phong: 2, loi: 0.5, tho: 0.5 },
  tho: { loi: 2, hoa: 2, moc: 0.5, phong: 0.5 },
  phong: { moc: 2, loi: 0.5, tho: 2 },
  thuong: {},
};
export const effectiveness = (attType, defType) => (CHART[attType] && CHART[attType][defType]) ?? 1;
export const effectivenessVs = (attType, defTypes) => defTypes.reduce((m, t) => m * effectiveness(attType, t), 1);
export const TYPE_IDS = Object.keys(TYPES);
