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

const PRESET_AMOUNTS = [0, 10000, 20000, 50000];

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
        setFormError("Masukkan angka biaya tambahan atau pilih Tanpa Biaya.");
        return;
      }
      if (feeType === "percentage" && parsedFee > 100) {
        setFormError("Persentase biaya tambahan maksimal 100%.");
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
      className="rounded-xl border bg-white dark:bg-neutral-900 overflow-hidden"
    >
      <div className="px-3 py-2.5 sm:px-4 sm:py-3 border-b bg-neutral-50 dark:bg-neutral-900 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2
            id="price-form-heading"
            className="text-xs sm:text-sm font-bold text-neutral-900 dark:text-neutral-100"
          >
            Atur Harga &amp; Biaya Tambahan
          </h2>
          <p className="text-[11px] sm:text-xs text-neutral-600 dark:text-neutral-400 truncate">
            Nama di kartu: {activeMerchantName || parsed.merchantName}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="p-3 sm:p-4 space-y-3.5 sm:space-y-4">
        <div>
          <label
            htmlFor="qris-amount-input"
            className="block text-xs sm:text-sm font-bold text-neutral-900 dark:text-neutral-100 mb-1"
          >
            Harga yang Harus Dibayar
          </label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-neutral-600 dark:text-neutral-400">
              Rp
            </span>
            <input
              id="qris-amount-input"
              type="text"
              inputMode="numeric"
              value={parsedAmount.toLocaleString("id-ID")}
              onChange={(e) => handleAmountChange(e.target.value)}
              placeholder="0"
              className="w-full min-h-[46px] pl-10 pr-16 py-2 rounded-lg border-2 border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 text-lg sm:text-xl font-extrabold tabular-nums text-neutral-900 dark:text-neutral-100 focus:border-qris-red focus:outline-none"
            />
            {parsedAmount > 0 && (
              <button
                type="button"
                onClick={() => setAmount("0")}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[40px] px-2.5 rounded-md text-xs font-semibold text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                Jadi 0
              </button>
            )}
          </div>
          <p className="text-[11px] text-neutral-600 dark:text-neutral-400 mt-1">
            Isi 0 jika ingin pembeli mengetik nominal sendiri saat scan.
          </p>

          <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {PRESET_AMOUNTS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setAmount(String(preset));
                  setFormError(null);
                }}
                className={`min-h-[44px] px-2 py-1.5 rounded-lg border text-xs font-bold tabular-nums transition-colors ${
                  parsedAmount === preset
                    ? "border-qris-red bg-qris-red-soft text-qris-red-dark dark:border-red-500 dark:bg-red-950/40 dark:text-red-300"
                    : "text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                }`}
              >
                {formatRupiah(preset)}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2 pt-2.5 border-t">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs sm:text-sm font-bold text-neutral-900 dark:text-neutral-100">
              Biaya Tambahan (Opsional)
            </span>
            {activeSaved && (
              <button
                type="button"
                onClick={handleSaveFee}
                className="min-h-[36px] px-2 rounded-md text-[11px] font-semibold text-qris-red-dark dark:text-red-400 hover:bg-qris-red-soft dark:hover:bg-red-950/30 transition-colors"
              >
                {feeSavedNotice ? "Biaya Disimpan" : "Simpan Bawaan"}
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Jenis biaya tambahan">
            {(
              [
                { id: "none", label: "Tanpa Biaya" },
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
                  className={`min-h-[44px] px-2 py-1.5 rounded-lg border text-[11px] sm:text-xs font-bold transition-colors ${
                    selected
                      ? "border-qris-red bg-qris-red-soft text-qris-red-dark dark:border-red-500 dark:bg-red-950/40 dark:text-red-300"
                      : "border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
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
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs sm:text-sm font-bold text-neutral-600 dark:text-neutral-400">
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
                  className="w-full min-h-[44px] pl-10 pr-3 py-2 rounded-lg border bg-white dark:bg-neutral-950 text-sm font-bold tabular-nums text-neutral-900 dark:text-neutral-100 focus:border-qris-red focus:outline-none"
                />
              </div>
            </div>
          )}
        </div>

        <div className="rounded-lg bg-neutral-50 dark:bg-neutral-950/60 border p-2.5 sm:p-3 space-y-1 text-xs tabular-nums">
          <div className="flex justify-between text-neutral-700 dark:text-neutral-300">
            <span>Harga Barang / Jasa</span>
            <span className="font-semibold">
              {parsedAmount > 0 ? formatRupiah(summary.baseAmount) : "Rp 0 (Bebas)"}
            </span>
          </div>
          {summary.feeAmount > 0 && (
            <div className="flex justify-between text-neutral-700 dark:text-neutral-300">
              <span>
                Biaya Tambahan ({feeType === "percentage" ? `${parsedFee}%` : "Tetap"})
              </span>
              <span className="font-semibold">+{formatRupiah(summary.feeAmount)}</span>
            </div>
          )}
          <div className="flex justify-between pt-1 border-t font-extrabold text-xs sm:text-sm text-neutral-900 dark:text-neutral-100">
            <span>Total Dibayar Pembeli</span>
            <span>
              {parsedAmount > 0
                ? formatRupiah(summary.totalAmount)
                : summary.feeAmount > 0
                  ? `Nominal + ${formatRupiah(summary.feeAmount)}`
                  : "Rp 0 (Isi saat scan)"}
            </span>
          </div>
        </div>

        {formError && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-2.5 text-xs text-red-800 dark:text-red-300"
          >
            {formError}
          </div>
        )}

        <button
          type="submit"
          className="w-full min-h-[46px] sm:min-h-[50px] px-4 py-2.5 rounded-lg bg-qris-red hover:bg-qris-red-dark active:scale-[0.99] text-white text-sm font-bold transition-colors"
        >
          Tampilkan QRIS
        </button>
      </form>
    </section>
  );
}
