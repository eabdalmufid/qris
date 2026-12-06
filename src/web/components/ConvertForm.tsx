import { useEffect, useState } from "react";
import {
  calculateFeeSummary,
  formatRupiah,
  validateMerchantName,
} from "@core/index";
import type { ConvertOptions, FeeType, QRISData, SavedQRIS } from "@core/types";

interface Props {
  parsed: QRISData;
  activeSaved: SavedQRIS | null;
  activeMerchantName: string;
  onConvert: (options: ConvertOptions) => void;
  onSaveFeeDefault: (feeType: FeeType, feeValue: string) => void;
}

const PRESET_AMOUNTS = [
  { value: 0, shortLabel: "Rp 0" },
  { value: 10000, shortLabel: "10 rb" },
  { value: 20000, shortLabel: "20 rb" },
  { value: 50000, shortLabel: "50 rb" },
];

export function ConvertForm({
  parsed,
  activeSaved,
  activeMerchantName,
  onConvert,
  onSaveFeeDefault,
}: Props) {
  const [amount, setAmount] = useState("0");
  const [feeType, setFeeType] = useState<FeeType>("none");
  const [feeValue, setFeeValue] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [feeSavedNotice, setFeeSavedNotice] = useState(false);

  useEffect(() => {
    if (activeSaved) {
      setFeeType(activeSaved.defaultFeeType);
      setFeeValue(activeSaved.defaultFeeValue);
    } else {
      setFeeType("none");
      setFeeValue("");
    }
    setFeeSavedNotice(false);
    setFormError(null);
  }, [activeSaved?.id]);

  const parsedAmount = amount.trim() === "" ? 0 : Number(amount.replace(/\D/g, "")) || 0;
  const parsedFee = parseFloat(feeValue) || 0;
  const summary = calculateFeeSummary(parsedAmount, feeType, parsedFee);

  const handleAmountChange = (raw: string) => {
    const digitsOnly = raw.replace(/\D/g, "");
    setAmount(digitsOnly);
    setFormError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const trimmedMerchant = (activeMerchantName || parsed.merchantName).trim();
    const merchantErr = validateMerchantName(trimmedMerchant);
    if (merchantErr) {
      setFormError(merchantErr);
      return;
    }

    const options: ConvertOptions = {
      amount: parsedAmount,
      merchantName: trimmedMerchant,
    };

    if (feeType !== "none") {
      if (!Number.isFinite(parsedFee) || parsedFee <= 0) {
        setFormError("Silakan isi angka biaya tambahan, atau pilih Tidak Ada.");
        return;
      }
      if (feeType === "percentage" && parsedFee > 100) {
        setFormError("Persentase biaya tambahan paling besar 100%.");
        return;
      }
      options.fee = { type: feeType, value: parsedFee };
    }

    setFormError(null);
    onConvert(options);
  };

  const handleSaveFee = () => {
    if (!activeSaved) return;
    onSaveFeeDefault(feeType, feeValue);
    setFeeSavedNotice(true);
    setTimeout(() => setFeeSavedNotice(false), 2000);
  };

  return (
    <section
      aria-labelledby="price-form-heading"
      className="rounded-2xl border bg-white dark:bg-[#1C2026] overflow-hidden"
    >
      <div className="px-3 py-2.5 sm:px-4 sm:py-3 border-b bg-[#F0EEE9] dark:bg-[#232830]">
        <h2
          id="price-form-heading"
          className="text-sm sm:text-base font-bold text-[#1C242B] dark:text-neutral-100"
        >
          Masukkan Harga Pembayaran
        </h2>
      </div>

      <form onSubmit={handleSubmit} className="p-3 sm:p-4 space-y-3">
        <div>
          <div className="flex items-center justify-between gap-2 mb-1">
            <label
              htmlFor="qris-amount-input"
              className="text-sm font-bold text-[#1C242B] dark:text-neutral-100"
            >
              Harga (Rupiah)
            </label>
            <span className="text-xs text-[#4B5563] dark:text-neutral-400">
              0 = tanpa nominal tetap
            </span>
          </div>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm sm:text-base font-bold text-[#4B5563] dark:text-neutral-400">
              Rp
            </span>
            <input
              id="qris-amount-input"
              type="text"
              inputMode="numeric"
              value={parsedAmount.toLocaleString("id-ID")}
              onChange={(e) => handleAmountChange(e.target.value)}
              placeholder="0"
              className="w-full min-h-[48px] pl-10 pr-20 py-2 rounded-xl border-2 border-[#DCE0E5] dark:border-[#343B44] bg-white dark:bg-[#14171A] text-xl sm:text-2xl font-extrabold tabular-nums text-[#1C242B] dark:text-neutral-100 focus:border-[#1E4D6B] dark:focus:border-[#7EB6D9] focus:outline-none"
            />
            {parsedAmount > 0 && (
              <button
                type="button"
                onClick={() => setAmount("0")}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[40px] px-2.5 rounded-lg bg-[#F0EEE9] dark:bg-[#232830] text-xs sm:text-sm font-semibold text-[#1C242B] dark:text-neutral-200 hover:bg-[#E4E1DA] dark:hover:bg-[#2C333D]"
              >
                Jadi 0
              </button>
            )}
          </div>

          <div className="mt-2 grid grid-cols-4 gap-1.5 sm:gap-2">
            {PRESET_AMOUNTS.map((preset) => (
              <button
                key={preset.value}
                type="button"
                onClick={() => {
                  setAmount(String(preset.value));
                  setFormError(null);
                }}
                className={`min-h-[44px] px-1.5 sm:px-3 py-1.5 rounded-xl border text-xs sm:text-sm font-bold tabular-nums transition-colors ${
                  parsedAmount === preset.value
                    ? "border-[#1E4D6B] bg-[#EAF2F7] text-[#1E4D6B] dark:border-[#7EB6D9] dark:bg-[#243444] dark:text-[#BAE0F5]"
                    : "border-[#DCE0E5] bg-white dark:bg-[#1C2026] dark:border-[#2B3138] text-[#1C242B] dark:text-neutral-200 hover:bg-[#F0EEE9] dark:hover:bg-[#232830]"
                }`}
              >
                {preset.shortLabel}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2 pt-2.5 border-t">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-bold text-[#1C242B] dark:text-neutral-100">
              Biaya Tambahan
            </span>
            {activeSaved && (
              <button
                type="button"
                onClick={handleSaveFee}
                className="min-h-[44px] px-2 rounded-lg text-xs sm:text-sm font-semibold text-[#1E4D6B] dark:text-[#93C5E3] hover:bg-[#EAF2F7] dark:hover:bg-[#243444] transition-colors"
              >
                {feeSavedNotice ? "Disimpan" : "Simpan Bawaan"}
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-1.5 sm:gap-2" role="group" aria-label="Pilihan biaya tambahan">
            {(
              [
                { id: "none", label: "Tidak Ada" },
                { id: "fixed", label: "Tambah Rp" },
                { id: "percentage", label: "Tambah %" },
              ] as const
            ).map((opt) => {
              const selected = feeType === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    setFeeType(opt.id);
                    if (opt.id === "none") setFeeValue("");
                    setFormError(null);
                  }}
                  className={`min-h-[44px] px-2 py-1.5 rounded-xl border text-xs sm:text-sm font-semibold transition-colors ${
                    selected
                      ? "border-[#1E4D6B] bg-[#EAF2F7] text-[#1E4D6B] dark:border-[#7EB6D9] dark:bg-[#243444] dark:text-[#BAE0F5]"
                      : "border-[#DCE0E5] bg-white dark:bg-[#1C2026] dark:border-[#2B3138] text-[#1C242B] dark:text-neutral-200 hover:bg-[#F0EEE9] dark:hover:bg-[#232830]"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {feeType !== "none" && (
            <div>
              <label htmlFor="qris-fee-input" className="sr-only">
                {feeType === "fixed" ? "Nominal biaya tambahan dalam Rupiah" : "Persentase biaya tambahan"}
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-[#4B5563] dark:text-neutral-400">
                  {feeType === "fixed" ? "Rp" : "%"}
                </span>
                <input
                  id="qris-fee-input"
                  type="number"
                  inputMode={feeType === "percentage" ? "decimal" : "numeric"}
                  value={feeValue}
                  onChange={(e) => {
                    setFeeValue(e.target.value);
                    setFormError(null);
                  }}
                  placeholder={feeType === "fixed" ? "Misal: 1000" : "Misal: 0.7"}
                  min="0"
                  max={feeType === "percentage" ? "100" : undefined}
                  step={feeType === "percentage" ? "0.1" : "1"}
                  className="w-full min-h-[44px] pl-10 pr-3 py-2 rounded-xl border bg-white dark:bg-[#14171A] text-base font-bold tabular-nums text-[#1C242B] dark:text-neutral-100 focus:border-[#1E4D6B] dark:focus:border-[#7EB6D9] focus:outline-none"
                />
              </div>
            </div>
          )}
        </div>

        {(parsedAmount > 0 || summary.feeAmount > 0) && (
          <div className="rounded-xl bg-[#F0EEE9] dark:bg-[#14171A] border px-3 py-2.5 space-y-1 text-sm tabular-nums">
            {parsedAmount > 0 && summary.feeAmount > 0 && (
              <div className="flex justify-between text-xs sm:text-sm text-[#4B5563] dark:text-neutral-300">
                <span>Harga</span>
                <span className="font-semibold">{formatRupiah(summary.baseAmount)}</span>
              </div>
            )}
            {summary.feeAmount > 0 && (
              <div className="flex justify-between text-xs sm:text-sm text-[#4B5563] dark:text-neutral-300">
                <span>Biaya ({feeType === "percentage" ? `${parsedFee}%` : "Tetap"})</span>
                <span className="font-semibold">+{formatRupiah(summary.feeAmount)}</span>
              </div>
            )}
            {parsedAmount > 0 && (
              <div
                className={`flex justify-between font-extrabold text-sm sm:text-base text-[#1C242B] dark:text-neutral-100 ${
                  summary.feeAmount > 0 ? "pt-1.5 border-t" : ""
                }`}
              >
                <span>Total Bayar</span>
                <span>{formatRupiah(summary.totalAmount)}</span>
              </div>
            )}
          </div>
        )}

        {formError && (
          <div
            role="alert"
            className="rounded-xl border border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-3 text-sm text-red-900 dark:text-red-200"
          >
            {formError}
          </div>
        )}

        <button
          type="submit"
          className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 rounded-xl bg-[#1E4D6B] hover:bg-[#163B52] border border-[#1E4D6B] dark:bg-[#286287] dark:border-[#3A7CA5] dark:hover:bg-[#3175A0] active:scale-[0.99] text-white text-sm sm:text-base font-bold transition-colors"
        >
          Tampilkan QRIS
        </button>
      </form>
    </section>
  );
}
