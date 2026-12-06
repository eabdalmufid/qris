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

// Renders a clean Indonesian QRIS standee card onto a canvas for mobile PNG download.
export async function renderQRISPosterCanvas(
  qrisString: string,
  parsed: QRISData
): Promise<HTMLCanvasElement> {
  const width = 900;
  const height = 1260;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas tidak didukung di perangkat ini.");
  }

  // Outer warm paper background
  ctx.fillStyle = "#F7F5F0";
  ctx.fillRect(0, 0, width, height);

  // Main white QRIS standee card
  const pad = 36;
  const cardW = width - pad * 2;
  const cardH = height - pad * 2;
  ctx.save();
  drawRoundedRect(ctx, pad, pad, cardW, cardH, 32);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#E5E5E5";
  ctx.stroke();
  ctx.clip();

  // Top-right and bottom-left solid red corner accents
  // Top-right and bottom-left compact solid red corner accents
  ctx.fillStyle = "#B92B2B";
  ctx.beginPath();
  ctx.moveTo(pad + cardW - 190, pad);
  ctx.moveTo(pad + cardW - 105, pad);
  ctx.lineTo(pad + cardW, pad);
  ctx.lineTo(pad + cardW, pad + 190);
  ctx.lineTo(pad + cardW, pad + 105);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(pad, pad + cardH - 140);
  ctx.lineTo(pad + 140, pad + cardH);
  ctx.moveTo(pad, pad + cardH - 105);
  ctx.lineTo(pad + 105, pad + cardH);
  ctx.lineTo(pad, pad + cardH);
  ctx.closePath();
  ctx.fill();

  // Top header text
  const contentLeft = pad + 52;
  ctx.fillStyle = "#171717";
  ctx.font = "800 54px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("QRIS", contentLeft, pad + 92);

  ctx.fillStyle = "#B92B2B";
  ctx.fillRect(contentLeft, pad + 108, 124, 6);

  ctx.fillStyle = "#404040";
  ctx.font = "600 22px system-ui, -apple-system, sans-serif";
  ctx.fillText("QR Code Standar Pembayaran Nasional", contentLeft, pad + 146);

  ctx.strokeStyle = "#E5E5E5";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(contentLeft, pad + 178);
  ctx.lineTo(pad + cardW - 52, pad + 178);
  ctx.stroke();

  // Merchant identity
  ctx.textAlign = "center";
  const centerX = width / 2;

  ctx.fillStyle = "#171717";
  ctx.font = "800 38px system-ui, -apple-system, sans-serif";
  const merchantLines = wrapTextLines(
    ctx,
    (parsed.merchantName || "MERCHANT QRIS").toUpperCase(),
    cardW - 112,
    2
  );
  let cursorY = pad + 242;
  for (const line of merchantLines) {
    ctx.fillText(line, centerX, cursorY);
    cursorY += 46;
  }

  if (parsed.nmid) {
    ctx.fillStyle = "#525252";
    ctx.font = "600 22px ui-monospace, monospace";
    ctx.fillText(`NMID : ${parsed.nmid}`, centerX, cursorY + 4);
    cursorY += 34;
  }

  if (parsed.merchantCity) {
    ctx.fillStyle = "#525252";
    ctx.font = "500 22px system-ui, -apple-system, sans-serif";
    ctx.fillText(parsed.merchantCity.toUpperCase(), centerX, cursorY + 4);
    cursorY += 34;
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

  const qrSize = hasNominal || hasFee ? 470 : 520;
  const qrCanvas = document.createElement("canvas");
  await QRCode.toCanvas(qrCanvas, qrisString, {
    width: qrSize,
    margin: 2,
    color: { dark: "#000000", light: "#FFFFFF" },
    errorCorrectionLevel: "M",
  });

  const qrX = centerX - qrSize / 2;
  const qrY = Math.max(cursorY + (hasNominal || hasFee ? 18 : 36), pad + 350);

  drawRoundedRect(ctx, qrX - 18, qrY - 18, qrSize + 36, qrSize + 36, 20);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#E5E5E5";
  ctx.stroke();
  ctx.drawImage(qrCanvas, qrX, qrY, qrSize, qrSize);

  if (hasNominal) {
    const boxY = qrY + qrSize + 44;
    const boxW = cardW - 104;
    const boxH = hasFee ? 162 : 118;
    const boxX = pad + 52;

    drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 18);
    ctx.fillStyle = "#FDF2F2";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#FECACA";
    ctx.stroke();

    ctx.fillStyle = "#941F1F";
    ctx.font = "700 20px system-ui, -apple-system, sans-serif";
    ctx.fillText("NOMINAL PEMBAYARAN", centerX, boxY + 38);

    ctx.fillStyle = "#171717";
    ctx.font = "800 44px system-ui, -apple-system, sans-serif";
    ctx.fillText(formatRupiah(summary.baseAmount), centerX, boxY + 92);

    if (hasFee) {
      const feeText =
        feeType === "fixed"
          ? `+ Biaya layanan ${formatRupiah(feeVal)} (Total ${formatRupiah(summary.totalAmount)})`
          : `+ Biaya layanan ${feeVal}% (${formatRupiah(summary.feeAmount)}, Total ${formatRupiah(summary.totalAmount)})`;
      ctx.fillStyle = "#525252";
      ctx.font = "600 21px system-ui, -apple-system, sans-serif";
      ctx.fillText(feeText, centerX, boxY + 134);
    }
  } else if (hasFee) {
    const boxY = qrY + qrSize + 44;
    const boxW = cardW - 104;
    const boxH = 114;
    const boxX = pad + 52;

    drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 18);
    ctx.fillStyle = "#FDF2F2";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#FECACA";
    ctx.stroke();

    ctx.fillStyle = "#941F1F";
    ctx.font = "700 20px system-ui, -apple-system, sans-serif";
    ctx.fillText("BIAYA LAYANAN", centerX, boxY + 38);

    ctx.fillStyle = "#171717";
    ctx.font = "800 38px system-ui, -apple-system, sans-serif";
    ctx.fillText(
      feeType === "fixed" ? `+ ${formatRupiah(feeVal)}` : `+ ${feeVal}%`,
      centerX,
      boxY + 88
    );
  }

  ctx.fillStyle = "#525252";
  ctx.font = "500 20px system-ui, -apple-system, sans-serif";
  ctx.fillText("Scan dengan aplikasi pembayaran yang mendukung QRIS", centerX, pad + cardH - 58);

  ctx.restore();
  return canvas;
}
