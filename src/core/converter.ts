import { calculateCRC16 } from "./crc16";
import { parseTLV } from "./parser";
import type { ConvertOptions, FeeType, TLV } from "./types";

function buildTLVString(elements: TLV[]): string {
  return elements
    .map((el) => {
      const value = el.children ? buildTLVString(el.children) : el.value;
      const length = value.length.toString().padStart(2, "0");
      return `${el.tag}${length}${value}`;
    })
    .join("");
}

function makeTLV(tag: string, value: string, name = ""): TLV {
  return { tag, name, length: value.length, value };
}

function createAmountAndFeeTags(options: ConvertOptions): TLV[] {
  const tags: TLV[] = [];
  const roundedAmount = Math.max(0, Math.round(options.amount));

  if (roundedAmount > 0) {
    tags.push(makeTLV("54", roundedAmount.toString(), "Transaction Amount"));
  }

  if (options.fee && options.fee.value > 0) {
    if (options.fee.type === "fixed") {
      tags.push(makeTLV("55", "02", "Tip or Convenience Indicator"));
      tags.push(
        makeTLV("56", Math.round(options.fee.value).toString(), "Value of Convenience Fee (Fixed)")
      );
    } else {
      const formattedPct = Number(options.fee.value.toFixed(2)).toString();
      tags.push(makeTLV("55", "03", "Tip or Convenience Indicator"));
      tags.push(makeTLV("57", formattedPct, "Value of Convenience Fee (%)"));
    }
  }

  return tags;
}

export const MERCHANT_NAME_MAX_LENGTH = 25;
export const EMVCO_MERCHANT_NAME_MAX_LENGTH = 25;

export function validateMerchantName(
  name: string,
  maxLength = MERCHANT_NAME_MAX_LENGTH
): string | null {
  const trimmed = name.trim();
  if (!trimmed) return "Nama toko tidak boleh kosong.";
  if (trimmed.length > maxLength) {
    return `Nama toko maksimal ${maxLength} karakter.`;
  }
  if (/[^\x20-\x7E]/.test(trimmed)) {
    return "Gunakan huruf, angka, spasi, dan tanda baca standar saja.";
  }
  return null;
}

export function convertQRIS(qrisString: string, options: ConvertOptions): string {
  const elements = parseTLV(qrisString.trim());
  const originalMerchant = elements.find((el) => el.tag === "59")?.value.trim();
  const result: TLV[] = [];
  let amountInserted = false;
  const roundedAmount = Math.max(0, Math.round(options.amount));
  const initiationMethod = roundedAmount > 0 ? "12" : "11";

  const customMerchant = options.merchantName?.trim();
  if (customMerchant !== undefined && options.merchantName !== undefined) {
    const allowedLength =
      originalMerchant && customMerchant === originalMerchant
        ? Math.max(EMVCO_MERCHANT_NAME_MAX_LENGTH, originalMerchant.length)
        : MERCHANT_NAME_MAX_LENGTH;
    const merchantErr = validateMerchantName(customMerchant, allowedLength);
    if (merchantErr) {
      throw new Error(merchantErr);
    }
  }

  // Strip existing dynamic amount, tip/fee, and CRC tags before rebuilding.
  const managedTags = new Set(["54", "55", "56", "57", "63"]);

  for (const el of elements) {
    if (managedTags.has(el.tag)) continue;

    if (el.tag === "01") {
      result.push(makeTLV("01", initiationMethod, "Point of Initiation Method"));
      continue;
    }

    if (el.tag === "58" && !amountInserted) {
      result.push(...createAmountAndFeeTags(options));
      amountInserted = true;
    }

    if (el.tag === "59" && customMerchant) {
      result.push(makeTLV("59", customMerchant, "Merchant Name"));
      continue;
    }

    result.push(el);
  }

  if (!amountInserted) {
    result.push(...createAmountAndFeeTags(options));
  }

  const withoutCRC = buildTLVString(result);
  const crcInput = withoutCRC + "6304";
  const crc = calculateCRC16(crcInput);

  return crcInput + crc;
}

export function formatRupiah(amount: number): string {
  return `Rp ${Math.round(amount).toLocaleString("id-ID")}`;
}

export function calculateFeeSummary(
  amount: number,
  feeType: FeeType,
  feeValue: number
): { baseAmount: number; feeAmount: number; totalAmount: number } {
  const baseAmount = Math.max(0, Math.round(amount));
  if (feeType === "none" || !Number.isFinite(feeValue) || feeValue <= 0) {
    return { baseAmount, feeAmount: 0, totalAmount: baseAmount };
  }

  const feeAmount =
    feeType === "fixed"
      ? Math.round(feeValue)
      : Math.round((baseAmount * feeValue) / 100);

  return {
    baseAmount,
    feeAmount,
    totalAmount: baseAmount + feeAmount,
  };
}

