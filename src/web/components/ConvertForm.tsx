import { useEffect, useRef, useState } from "react";
import {
  EMVCO_MERCHANT_NAME_MAX_LENGTH,
  MERCHANT_NAME_MAX_LENGTH,
  calculateFeeSummary,
  formatRupiah,
  validateMerchantName,
} from "@core/index";
import type { ConvertOptions, FeeType, QRISData, SavedQRIS } from "@core/types";

interface Props {
  parsed: QRISData;
  activeSaved: SavedQRIS | null;
  activeMerchantName: string;
  amount: string;
  feeType: FeeType;
  feeValue: string;
  onAmountChange: (val: string) => void;
  onFeeTypeChange: (type: FeeType) => void;
  onFeeValueChange: (val: string) => void;
  onConvert: (options: ConvertOptions) => string | null;
  onSaveFeeDefault: (feeType: FeeType, feeValue: string) => void;
  isModal?: boolean;
  onCloseModal?: () => void;
  inputRef?: React.RefObject<HTMLInputElement | null>;
}

const DESKTOP_PRESETS = [
  { value: 0, label: "Rp 0" },
  { value: 10000, label: "10 rb" },
  { value: 20000, label: "20 rb" },
  { value: 50000, label: "50 rb" },
  { value: 100000, label: "100 rb" },
  { value: 200000, label: "200 rb" },
] as const;

const KEYPAD_KEYS = [
  { key: "1", label: "1" },
  { key: "2", label: "2" },
  { key: "3", label: "3" },
  { key: "4", label: "4" },
  { key: "5", label: "5" },
  { key: "6", label: "6" },
  { key: "7", label: "7" },
  { key: "8", label: "8" },
  { key: "9", label: "9" },
  { key: "0", label: "0" },
  { key: "000", label: "000" },
  { key: "backspace", label: "Hapus angka" },
] as const;

const MAX_AMOUNT = 2_000_000;
const MAX_AMOUNT_DIGITS = 7;

export function ConvertForm({
  parsed,
  activeSaved,
  activeMerchantName,
  amount,
  feeType,
  feeValue,
  onAmountChange,
  onFeeTypeChange,
  onFeeValueChange,
  onConvert,
  onSaveFeeDefault,
  isModal = false,
  onCloseModal,
  inputRef,
}: Props) {
  const localInputRef = useRef<HTMLInputElement>(null);
  const effectiveInputRef = inputRef ?? localInputRef;

  const [showFeeOptions, setShowFeeOptions] = useState(feeType !== "none");
  const [limitNotice, setLimitNotice] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [feeSavedNotice, setFeeSavedNotice] = useState(false);

  useEffect(() => {
    setShowFeeOptions(feeType !== "none");
    setLimitNotice(false);
    setFormError(null);
    setFeeSavedNotice(false);
  }, [activeSaved?.id]);

  useEffect(() => {
    if (isModal) {
      const timer = setTimeout(() => {
        effectiveInputRef.current?.focus();
      }, 60);
      return () => clearTimeout(timer);
    }
  }, [isModal, effectiveInputRef]);

  const cleanDigits = amount.replace(/\D/g, "");
  const parsedAmount = cleanDigits === "" ? 0 : Number(cleanDigits) || 0;
  const parsedFee = parseFloat(feeValue) || 0;
  const summary = calculateFeeSummary(parsedAmount, feeType, parsedFee);

  const handleRawAmountChange = (raw: string) => {
    const digitsOnly = raw.replace(/\D/g, "");
    if (digitsOnly === "") {
      onAmountChange("0");
      setLimitNotice(false);
      setFormError(null);
      return;
    }
    const numeric = Number(digitsOnly);
    if (numeric > MAX_AMOUNT) {
      onAmountChange(String(MAX_AMOUNT));
      setLimitNotice(true);
      setFormError(null);
      return;
    }
    onAmountChange(String(numeric));
    setLimitNotice(false);
    setFormError(null);
  };

  const handleKeypadPress = (key: string) => {
    setFormError(null);
    if (key === "backspace") {
      setLimitNotice(false);
      if (cleanDigits.length <= 1 || parsedAmount === 0) {
        onAmountChange("0");
      } else {
        const next = cleanDigits.slice(0, -1);
        onAmountChange(next === "" ? "0" : String(Number(next)));
      }
      return;
    }

    const base = parsedAmount === 0 ? "" : cleanDigits;
    const nextRaw = base + key;
    if (nextRaw === "" || Number(nextRaw) === 0) {
      onAmountChange("0");
      setLimitNotice(false);
      return;
    }
    if (nextRaw.length > MAX_AMOUNT_DIGITS || Number(nextRaw) > MAX_AMOUNT) {
      setLimitNotice(true);
      return;
    }
    setLimitNotice(false);
    onAmountChange(String(Number(nextRaw)));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (parsedAmount > MAX_AMOUNT) {
      setLimitNotice(true);
      return;
    }

    const trimmedMerchant = (activeMerchantName || parsed.merchantName).trim();
    const isUnmodifiedBankName = trimmedMerchant === parsed.merchantName.trim();
    const maxLen = isUnmodifiedBankName
      ? Math.max(EMVCO_MERCHANT_NAME_MAX_LENGTH, parsed.merchantName.trim().length)
      : MERCHANT_NAME_MAX_LENGTH;
    const merchantErr = validateMerchantName(trimmedMerchant, maxLen);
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
    const convertErr = onConvert(options);
    if (convertErr) {
      setFormError(convertErr);
    }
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
      className={`bg-white dark:bg-[#1A2028] overflow-hidden ${
        isModal
          ? "rounded-t-2xl sm:rounded-2xl shadow-xl safe-pb"
          : "rounded-2xl border border-[#CBD5E1] dark:border-[#64748B] shadow-sm"
      }`}
    >
      {isModal && (
        <div className="pt-2.5 flex justify-center sm:hidden" aria-hidden="true">
          <span className="w-10 h-1 rounded-full bg-[#CBD5E1] dark:bg-[#64748B]" />
        </div>
      )}

      <div className="relative px-4 pt-3 pb-2 flex items-center justify-center">
        <h2
          id="price-form-heading"
          className="text-base font-bold text-[#141B22] dark:text-[#F1F5F9]"
        >
          Atur Harga
        </h2>

        {isModal && onCloseModal && (
          <button
            type="button"
            onClick={onCloseModal}
            aria-label="Tutup pengaturan harga"
            className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-[#475569] dark:text-[#CBD5E1] hover:bg-[#E8EDF3] dark:hover:bg-[#232B35] transition-colors"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="px-5 pt-2 pb-5 space-y-4">
        <div>
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="qris-amount-input"
              className="text-xs font-medium text-[#475569] dark:text-[#CBD5E1]"
            >
              Jumlah
            </label>
            <button
              type="button"
              onClick={() => setShowFeeOptions((prev) => !prev)}
              aria-expanded={showFeeOptions}
              className="min-h-[44px] px-2.5 -mr-2 rounded-lg text-xs font-semibold text-[#0E4D8A] dark:text-[#7AB8F5] hover:bg-[#E8EDF3] dark:hover:bg-[#232B35] transition-colors"
            >
              {feeType !== "none" && parsedFee > 0
                ? `Biaya +${feeType === "percentage" ? `${parsedFee}%` : formatRupiah(parsedFee)}`
                : showFeeOptions
                  ? "Tutup biaya"
                  : "+ Biaya"}
            </button>
          </div>

          <div className="amount-field flex items-center border-b-2 border-[#CBD5E1] dark:border-[#64748B] py-1.5 transition-colors">
            <span className="text-2xl sm:text-3xl font-semibold text-[#141B22] dark:text-[#F1F5F9] mr-1 select-none">
              Rp
            </span>
            <input
              ref={effectiveInputRef}
              id="qris-amount-input"
              type="text"
              inputMode={isModal ? "none" : "numeric"}
              value={parsedAmount.toLocaleString("id-ID")}
              onChange={(e) => handleRawAmountChange(e.target.value)}
              placeholder="0"
              className="w-full min-w-0 bg-transparent text-3xl sm:text-4xl font-bold tabular-nums text-[#141B22] dark:text-[#F1F5F9]"
            />
            {!isModal && parsedAmount > 0 && (
              <button
                type="button"
                onClick={() => {
                  onAmountChange("0");
                  setLimitNotice(false);
                  setFormError(null);
                }}
                aria-label="Hapus nominal"
                className="shrink-0 min-w-[44px] min-h-[44px] -my-2 -mr-2 inline-flex items-center justify-center rounded-full"
              >
                <span className="w-6 h-6 rounded-full bg-[#64748B] hover:bg-[#475569] dark:bg-[#94A3B8] dark:hover:bg-[#CBD5E1] text-white dark:text-[#12161B] inline-flex items-center justify-center transition-colors">
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </span>
              </button>
            )}
          </div>

          {limitNotice && (
            <p role="status" className="text-xs font-medium text-[#991B1B] dark:text-[#FCA5A5] mt-1.5">
              Maksimal Rp 2.000.000
            </p>
          )}
        </div>

        {showFeeOptions && (
          <div className="rounded-xl bg-[#F3F5F8] dark:bg-[#12161B] p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#475569] dark:text-[#CBD5E1]">
                Biaya
              </span>
              {activeSaved && (
                <button
                  type="button"
                  onClick={handleSaveFee}
                  className="text-xs font-semibold text-[#0E4D8A] dark:text-[#7AB8F5]"
                >
                  {feeSavedNotice ? "Disimpan" : "Simpan"}
                </button>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2" role="group" aria-label="Pilihan biaya tambahan">
              {(
                [
                  { id: "none", label: "Tidak Ada" },
                  { id: "fixed", label: "Rp" },
                  { id: "percentage", label: "%" },
                ] as const
              ).map((opt) => {
                const selected = feeType === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      onFeeTypeChange(opt.id);
                      if (opt.id === "none") onFeeValueChange("");
                      setFormError(null);
                    }}
                    className={`min-h-[44px] px-2 py-1 rounded-xl border text-xs font-semibold transition-colors ${
                      selected
                        ? "border-[#0E4D8A] bg-[#E8EDF3] text-[#0E4D8A] dark:border-[#7AB8F5] dark:bg-[#232B35] dark:text-[#BAE0F5]"
                        : "border-[#808E9F] dark:border-[#64748B] bg-white dark:bg-[#1A2028] text-[#141B22] dark:text-[#F1F5F9]"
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
                  {feeType === "fixed"
                    ? "Nominal biaya tambahan dalam Rupiah"
                    : "Persentase biaya tambahan"}
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-[#475569] dark:text-[#CBD5E1]">
                    {feeType === "fixed" ? "Rp" : "%"}
                  </span>
                  <input
                    id="qris-fee-input"
                    type="number"
                    inputMode={feeType === "percentage" ? "decimal" : "numeric"}
                    value={feeValue}
                    onChange={(e) => {
                      onFeeValueChange(e.target.value);
                      setFormError(null);
                    }}
                    placeholder={feeType === "fixed" ? "Misal: 1000" : "Misal: 0.7"}
                    min="0"
                    max={feeType === "percentage" ? "100" : undefined}
                    step={feeType === "percentage" ? "0.1" : "1"}
                    className="w-full min-h-[44px] pl-9 pr-3 py-1.5 rounded-xl border border-[#808E9F] dark:border-[#64748B] bg-white dark:bg-[#1A2028] text-sm font-bold tabular-nums text-[#141B22] dark:text-[#F1F5F9]"
                  />
                </div>
              </div>
            )}

            {parsedAmount > 0 && summary.feeAmount > 0 && (
              <p className="text-xs font-semibold text-[#141B22] dark:text-[#F1F5F9] tabular-nums">
                Total: {formatRupiah(summary.totalAmount)}
              </p>
            )}
          </div>
        )}

        {isModal ? (
          <div className="grid grid-cols-3 gap-1 pt-1" role="group" aria-label="Papan angka harga">
            {KEYPAD_KEYS.map((item) => {
              const isBackspace = item.key === "backspace";
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleKeypadPress(item.key)}
                  aria-label={isBackspace ? item.label : `Angka ${item.label}`}
                  className="min-h-[52px] rounded-xl text-2xl font-medium tabular-nums text-[#141B22] dark:text-[#F1F5F9] hover:bg-[#F3F5F8] dark:hover:bg-[#232B35] active:bg-[#E8EDF3] dark:active:bg-[#2C3643] flex items-center justify-center transition-colors select-none"
                >
                  {isBackspace ? (
                    <svg className="w-7 h-7 text-[#475569] dark:text-[#CBD5E1]" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M22 5H9a2 2 0 00-1.56.75l-4.8 6a1 1 0 000 1.25l4.8 6A2 2 0 009 20h13a2 2 0 002-2V7a2 2 0 00-2-2zm-3.3 10.3a1 1 0 01-1.4 1.4L15 14.42l-2.3 2.28a1 1 0 01-1.4-1.4l2.28-2.3-2.28-2.3a1 1 0 011.4-1.4L15 11.58l2.3-2.28a1 1 0 011.4 1.4L16.42 13l2.28 2.3z" />
                    </svg>
                  ) : (
                    item.label
                  )}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2 pt-1" role="group" aria-label="Pilihan nominal cepat">
            {DESKTOP_PRESETS.map((preset) => {
              const active = parsedAmount === preset.value;
              return (
                <button
                  key={preset.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    onAmountChange(String(preset.value));
                    setLimitNotice(false);
                    setFormError(null);
                  }}
                  className={`min-h-[44px] px-2.5 py-1.5 rounded-xl border text-sm font-semibold tabular-nums transition-colors ${
                    active
                      ? "border-[#0E4D8A] bg-[#E8EDF3] text-[#0E4D8A] dark:border-[#7AB8F5] dark:bg-[#232B35] dark:text-[#BAE0F5]"
                      : "border-[#CBD5E1] dark:border-[#64748B] bg-white dark:bg-[#1A2028] text-[#141B22] dark:text-[#F1F5F9] hover:bg-[#F3F5F8] dark:hover:bg-[#232B35]"
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        )}

        {formError && (
          <div
            role="alert"
            className="rounded-xl border border-[#B92B2B] dark:border-[#F87171] bg-[#FEE2E2] dark:bg-[#450A0A] p-3 text-sm text-[#991B1B] dark:text-[#FCA5A5]"
          >
            {formError}
          </div>
        )}

        <button
          type="submit"
          className="w-full min-h-[50px] px-4 py-2.5 rounded-xl bg-[#0E4D8A] hover:bg-[#0A3B6B] dark:bg-[#1D63A8] dark:hover:bg-[#2574C2] active:scale-[0.99] text-white text-sm sm:text-base font-bold tracking-wide transition-colors"
        >
          BUAT QRIS
        </button>
      </form>
    </section>
  );
}
