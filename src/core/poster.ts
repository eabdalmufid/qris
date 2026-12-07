import QRCode from "qrcode";
import type { QRISData } from "./types";
import { calculateFeeSummary } from "./converter";

export function formatRupiah(amount: number): string {
  return `Rp ${Math.round(amount).toLocaleString("id-ID")}`;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }

  if (current && lines.length < maxLines) {
    lines.push(current);
  }

  return lines.length > 0 ? lines : [text];
}

function drawSubtleCornerGrid(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  trianglePoints: [number, number][]
) {
  ctx.save();
  ctx.beginPath();
  trianglePoints.forEach(([px, py], idx) => {
    if (idx === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.clip();

  ctx.strokeStyle = "#ECEFF3";
  ctx.lineWidth = 3;
  const step = 44;
  for (let gx = x; gx < x + w; gx += step) {
    for (let gy = y; gy < y + h; gy += step) {
      ctx.strokeRect(gx + 4, gy + 4, 18, 18);
      ctx.strokeRect(gx + 24, gy + 24, 16, 16);
    }
  }
  ctx.restore();
}

// Renders a clean Indonesian QRIS standee card matching the on-screen design without blue branding bar.
export async function renderQRISPosterCanvas(
  qrisString: string,
  parsed: QRISData
): Promise<HTMLCanvasElement> {
  const width = 900;
  const height = 1220;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas tidak didukung di perangkat ini.");
  }

  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, width, height);

  // Top-right and bottom-left subtle light-grey geometric patterns
  drawSubtleCornerGrid(ctx, width - 300, 0, 300, 420, [
    [width - 280, 0],
    [width, 0],
    [width, 400],
  ]);
  drawSubtleCornerGrid(ctx, 0, height - 520, 380, 520, [
    [0, height - 500],
    [360, height],
    [0, height],
  ]);

  // Left red diagonal wedge & bottom-right red diagonal corner
  ctx.fillStyle = "#D92027";
  ctx.beginPath();
  ctx.moveTo(0, 340);
  ctx.lineTo(150, 475);
  ctx.lineTo(0, 625);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(width, height - 340);
  ctx.lineTo(width, height);
  ctx.lineTo(width - 340, height);
  ctx.closePath();
  ctx.fill();

  const centerX = width / 2;

  // Merchant identity centered inside the card
  ctx.textAlign = "center";
  ctx.fillStyle = "#141B22";
  ctx.font = "700 44px system-ui, -apple-system, sans-serif";
  const merchantLines = wrapTextLines(
    ctx,
    parsed.merchantName || "Toko QRIS",
    width - 200,
    2
  );
  let cursorY = 178;
  for (const line of merchantLines) {
    ctx.fillText(line, centerX, cursorY);
    cursorY += 54;
  }

  if (parsed.nmid) {
    ctx.fillStyle = "#475569";
    ctx.font = "500 28px system-ui, -apple-system, sans-serif";
    ctx.fillText(`NMID : ${parsed.nmid}`, centerX, cursorY + 6);
    cursorY += 42;
  }

  if (parsed.terminalLabel) {
    ctx.fillStyle = "#475569";
    ctx.font = "500 28px system-ui, -apple-system, sans-serif";
    ctx.fillText(parsed.terminalLabel, centerX, cursorY + 4);
    cursorY += 40;
  }

  const amountNum = Number(parsed.amount ?? 0);
  const feeType =
    parsed.tipIndicator === "fixed"
      ? "fixed"
      : parsed.tipIndicator === "percentage"
        ? "percentage"
        : "none";
  const feeVal =
    feeType === "fixed"
      ? Number(parsed.tipFixed ?? 0)
      : feeType === "percentage"
        ? Number(parsed.tipPercentage ?? 0)
        : 0;
  const summary = calculateFeeSummary(amountNum, feeType, feeVal);
  const hasNominal = summary.baseAmount > 0;
  const hasFee = feeType !== "none" && feeVal > 0;

  const qrSize = hasNominal || hasFee ? 520 : 560;
  const qrCanvas = document.createElement("canvas");
  await QRCode.toCanvas(qrCanvas, qrisString, {
    width: qrSize,
    margin: 2,
    color: { dark: "#000000", light: "#FFFFFF" },
    errorCorrectionLevel: "M",
  });

  const qrX = centerX - qrSize / 2;
  const qrY = Math.max(cursorY + 20, 320);

  drawRoundedRect(ctx, qrX - 18, qrY - 18, qrSize + 36, qrSize + 36, 16);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.drawImage(qrCanvas, qrX, qrY, qrSize, qrSize);

  let textY = qrY + qrSize + 54;

  if (hasNominal) {
    ctx.fillStyle = "#141B22";
    ctx.font = "800 42px system-ui, -apple-system, sans-serif";
    ctx.fillText(formatRupiah(summary.totalAmount), centerX, textY);
    textY += 42;

    if (hasFee) {
      const feeText =
        feeType === "fixed"
          ? `Harga ${formatRupiah(summary.baseAmount)} + Biaya ${formatRupiah(feeVal)}`
          : `Harga ${formatRupiah(summary.baseAmount)} + Biaya ${feeVal}%`;
      ctx.fillStyle = "#475569";
      ctx.font = "500 22px system-ui, -apple-system, sans-serif";
      ctx.fillText(feeText, centerX, textY);
      textY += 38;
    }
  } else if (hasFee) {
    ctx.fillStyle = "#141B22";
    ctx.font = "700 32px system-ui, -apple-system, sans-serif";
    ctx.fillText(
      feeType === "fixed"
        ? `Biaya Tambahan +${formatRupiah(feeVal)}`
        : `Biaya Tambahan +${feeVal}%`,
      centerX,
      textY
    );
    textY += 42;
  }

  ctx.fillStyle = "#334155";
  ctx.font = "500 26px system-ui, -apple-system, sans-serif";
  ctx.fillText("SATU QRIS UNTUK SEMUA", centerX, textY + 12);

  return canvas;
}
