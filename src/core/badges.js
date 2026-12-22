// Four badges. Three come from the Thử Thách (trials) in Rừng Trúc, the fourth from Đền Mây.
// A badge is pure data: the ui draws the shape, the world grants it, the temple gate counts them.

export const BADGES = {
  dat: {
    id: "dat", name: "Huy hiệu Đất", trial: "Thử Thách Ruộng", giver: "Bác Nông", type: "tho",
    shape: "hex", where: "Rừng Trúc",
    line: "Đất không nói, nhưng đất giữ tất cả. Cầm lấy huy hiệu Đất, con nhé.",
    info: "Trao cho người đứng vững trước sức nặng của đất.",
  },
  gio: {
    id: "gio", name: "Huy hiệu Gió", trial: "Thử Thách Gió", giver: "Cô Mây", type: "phong",
    shape: "swirl", where: "Rừng Trúc",
    line: "Gió đã đổi chiều về phía cậu. Huy hiệu Gió là của cậu.",
    info: "Trao cho người đọc được hướng gió trước khi nó thổi.",
  },
  nuoc: {
    id: "nuoc", name: "Huy hiệu Nước", trial: "Thử Thách Suối", giver: "Cậu Bơ", type: "thuy",
    shape: "drop", where: "Rừng Trúc",
    line: "Cá của tớ còn phải luyện thêm. Huy hiệu Nước tớ trao cho cậu!",
    info: "Trao cho người kiên nhẫn như dòng suối mài đá.",
  },
  may: {
    id: "may", name: "Huy hiệu Mây", trial: "Đền Mây", giver: "Thầy Cả Vân", type: "thuong",
    shape: "cloud", where: "Đền Mây",
    line: "Mây trên Đền này đã đợi con từ lâu. Cầm lấy, Người Dẫn Linh.",
    info: "Huy hiệu của Đền Mây, chỉ trao cho Người Dẫn Linh thực thụ.",
  },
};

export const BADGE_IDS = Object.keys(BADGES);
// The three that open the temple door. Mây is what you get for walking through it.
export const TRIAL_BADGES = ["dat", "gio", "nuoc"];

export const hasBadge = (g, id) => (g.badges || []).includes(id);
export const badgeCount = (g) => (g.badges || []).length;
export const trialCount = (g) => TRIAL_BADGES.filter((id) => hasBadge(g, id)).length;
export const missingTrials = (g) => TRIAL_BADGES.filter((id) => !hasBadge(g, id)).map((id) => BADGES[id]);
