import { GAME_UI } from "@/lib/i18n";
import { getJerseySprite } from "./jersey";
import { formatTime } from "./format";

export function renderMatchCard(score: number, highest: number, combo: number, timeMs: number, field: string): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = 960;
  canvas.height = 640;
  const ctx = canvas.getContext("2d");
  if (!ctx) return Promise.reject(new Error("Canvas unavailable"));
  const bg = ctx.createLinearGradient(0, 0, 960, 640);
  bg.addColorStop(0, "#0f1b3d");
  bg.addColorStop(1, "#2a1b5c");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 960, 640);
  ctx.strokeStyle = "#ffc93c";
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, 920, 600);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffc93c";
  ctx.font = "bold 30px sans-serif";
  ctx.fillText(GAME_UI.matchCard.title, 480, 76);
  ctx.drawImage(getJerseySprite(highest), 375, 95, 210, 210);
  ctx.font = "bold 26px sans-serif";
  ctx.fillStyle = "#ffffff";
  ctx.fillText(GAME_UI.score, 480, 346);
  ctx.font = "bold 78px sans-serif";
  ctx.fillStyle = "#ffc93c";
  ctx.fillText(score.toLocaleString("tr-TR"), 480, 428);
  ctx.font = "bold 25px sans-serif";
  ctx.fillStyle = "#ffffff";
  ctx.fillText(`${GAME_UI.matchCard.highest}: ${highest}`, 270, 510);
  ctx.fillText(`${GAME_UI.matchCard.combo}: ×${combo}`, 690, 510);
  ctx.fillText(`${GAME_UI.matchCard.duration}: ${formatTime(timeMs)}`, 270, 565);
  ctx.fillText(`${GAME_UI.matchCard.field}: ${field}`, 690, 565);
  return new Promise((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("PNG unavailable")), "image/png"));
}
