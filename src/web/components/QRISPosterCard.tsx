import { useId, useMemo, useState } from "react";
import QRCode from "qrcode";
import { calculateFeeSummary, formatRupiah, parseQRIS } from "@core/index";
import type { FeeType } from "@core/types";

interface Props {
  qrisString: string;
  showPriceButton?: boolean;
  onOpenPriceEditor: () => void;
  onResetPrice?: () => void;
  hasCustomPriceOrFee: boolean;
  isSavedAlready: boolean;
  onSaveTemporaryQRIS?: () => void;
}

function buildQRSVGData(value: string, margin = 2): { size: number; path: string } | null {
  const qr = QRCode.create(value, { errorCorrectionLevel: "M" });
  const moduleCount = qr.modules.size;
  const totalSize = moduleCount + margin * 2;
  const parts: string[] = [];

  for (let r = 0; r < moduleCount; r++) {
    let c = 0;
    while (c < moduleCount) {
      if (qr.modules.get(r, c)) {
        const start = c;
        while (c < moduleCount && qr.modules.get(r, c)) {
          c++;
        }
        parts.push(`M${start + margin},${r + margin}h${c - start}v1h-${c - start}z`);
      } else {
        c++;
      }
    }
  }

  return { size: totalSize, path: parts.join("") };
}

export function QRISPosterCard({
  qrisString,
  showPriceButton = true,
  onOpenPriceEditor,
  onResetPrice,
  hasCustomPriceOrFee,
  isSavedAlready,
  onSaveTemporaryQRIS,
}: Props) {
  const patternId = useId();
  const [downloading, setDownloading] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const { parsed, qrSvg, parseFailed } = useMemo(() => {
    if (!qrisString) return { parsed: null, qrSvg: null, parseFailed: false };
    try {
      return {
        parsed: parseQRIS(qrisString),
        qrSvg: buildQRSVGData(qrisString, 2),
        parseFailed: false,
      };
    } catch {
      return { parsed: null, qrSvg: null, parseFailed: true };
    }
  }, [qrisString]);

  if (parseFailed) {
    return (
      <section
        role="alert"
        className="w-full max-w-sm mx-auto rounded-2xl border border-[#B92B2B] dark:border-[#F87171] bg-[#FEE2E2] dark:bg-[#450A0A] p-5 text-center space-y-2"
      >
        <h1 className="text-base font-bold text-[#991B1B] dark:text-[#FCA5A5]">
          QRIS tidak bisa dibaca
        </h1>
        <p className="text-sm text-[#991B1B] dark:text-[#FCA5A5]">
          Pilih ulang foto QRIS Anda.
        </p>
      </section>
    );
  }

  if (!parsed || !qrSvg || !qrisString) {
    return (
      <section
        aria-labelledby="poster-empty-heading"
        className="w-full max-w-sm mx-auto rounded-2xl border border-dashed border-[#808E9F] dark:border-[#64748B] bg-white dark:bg-[#1A2028] p-6 text-center space-y-2"
      >
        <h2
          id="poster-empty-heading"
          className="text-base font-bold text-[#141B22] dark:text-[#F1F5F9]"
        >
          Belum ada QRIS
        </h2>
        <p className="text-sm text-[#475569] dark:text-[#CBD5E1]">
          Pilih foto QRIS terlebih dahulu.
        </p>
      </section>
    );
  }

  const feeType: FeeType =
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
  const summary = calculateFeeSummary(Number(parsed.amount ?? 0), feeType, feeVal);
  const hasFee = feeType !== "none" && feeVal > 0;

  const fileSlug = `${parsed.merchantName || "merchant"}-${summary.baseAmount}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const fileName = `qris-${fileSlug}.png`;

  const handleDownloadPoster = async () => {
    setActionError(null);
    setDownloading(true);
    try {
      const { renderQRISPosterCanvas } = await import("@core/poster");
      const posterCanvas = await renderQRISPosterCanvas(qrisString, parsed);
      const link = document.createElement("a");
      link.download = fileName;
      link.href = posterCanvas.toDataURL("image/png");
      link.click();
      setDownloaded(true);
      setTimeout(() => setDownloaded(false), 2000);
    } catch {
      setActionError("Gagal menyiapkan gambar QRIS. Silakan coba lagi.");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <section
      aria-labelledby="qris-merchant-heading"
      className="w-full flex-1 sm:flex-none flex flex-col justify-between sm:justify-start items-center"
    >
      {/* White QRIS standee card stays crisp light paper so camera scanners read reliably */}
      <div className="my-auto px-4 py-4 sm:my-0 sm:px-0 sm:py-0 w-full max-w-[440px] sm:max-w-[420px] lg:max-w-[400px] mx-auto">
        <div className="relative w-full rounded-2xl border border-[#CBD5E1] bg-white text-[#141B22] shadow-sm overflow-hidden">
          <svg
            aria-hidden="true"
            className="absolute inset-0 w-full h-full pointer-events-none"
          >
            <defs>
              <pattern
                id={patternId}
                width="28"
                height="28"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M0 0h12v12H0zM16 14h12v12H16zM4 16h8v8H4zM16 2h8v8h-8z"
                  fill="none"
                  stroke="#ECEFF3"
                  strokeWidth="2"
                />
              </pattern>
              <clipPath id={`${patternId}-tr`} clipPathUnits="objectBoundingBox">
                <polygon points="0.72,0 1,0 1,0.34" />
              </clipPath>
              <clipPath id={`${patternId}-bl`} clipPathUnits="objectBoundingBox">
                <polygon points="0,0.60 0.40,1 0,1" />
              </clipPath>
            </defs>
            <rect
              width="100%"
              height="100%"
              fill={`url(#${patternId})`}
              clipPath={`url(#${patternId}-tr)`}
            />
            <rect
              width="100%"
              height="100%"
              fill={`url(#${patternId})`}
              clipPath={`url(#${patternId}-bl)`}
            />
          </svg>

          <div
            aria-hidden="true"
            className="absolute top-[36%] left-0 z-0 w-10 h-24 bg-[#D92027]"
            style={{ clipPath: "polygon(0 0, 100% 48%, 0 100%)" }}
          />
          <div
            aria-hidden="true"
            className="absolute bottom-0 right-0 z-0 w-24 h-24 bg-[#D92027]"
            style={{ clipPath: "polygon(100% 0, 100% 100%, 0 100%)" }}
          />

          <div className="relative z-10 px-5 sm:px-6 pt-7 sm:pt-8 pb-6 sm:pb-7 flex flex-col items-center text-center">
            <h1
              id="qris-merchant-heading"
              className="merchant-title font-bold text-[#141B22] break-words max-w-full"
            >
              {parsed.merchantName || "Toko QRIS"}
            </h1>
            {parsed.nmid && (
              <p className="text-xs sm:text-sm font-medium text-[#475569] tabular-nums mt-1">
                NMID : {parsed.nmid}
              </p>
            )}
            {parsed.terminalLabel && (
              <p className="text-xs sm:text-sm font-medium text-[#475569] mt-0.5">
                {parsed.terminalLabel}
              </p>
            )}

            <div className="mt-4 p-1.5 rounded-xl bg-white">
              <svg
                viewBox={`0 0 ${qrSvg.size} ${qrSvg.size}`}
                width={252}
                height={252}
                role="img"
                aria-label={`Kode QRIS untuk ${parsed.merchantName}`}
                shapeRendering="crispEdges"
                className="w-[244px] h-[244px] sm:w-[252px] sm:h-[252px] lg:w-[240px] lg:h-[240px] max-w-full aspect-square block bg-white"
              >
                <rect width={qrSvg.size} height={qrSvg.size} fill="#FFFFFF" />
                <path d={qrSvg.path} fill="#000000" />
              </svg>
            </div>

            <p className="mt-4 text-xs sm:text-sm font-medium tracking-wide text-[#334155]">
              SATU QRIS UNTUK SEMUA
            </p>
          </div>
        </div>
      </div>

      <div className="w-full bg-white dark:bg-[#1A2028] border-t border-[#E2E8F0] dark:border-[#262F3B] px-4 pt-3 pb-4 safe-pb sm:bg-transparent sm:dark:bg-transparent sm:border-t-0 sm:px-0 sm:pt-0 sm:pb-0 sm:mt-5">
        <div className="w-full max-w-[440px] sm:max-w-[420px] lg:max-w-[400px] mx-auto">
          {hasCustomPriceOrFee && (
            <div className="w-full mb-3 pb-3 border-b border-[#CBD5E1] dark:border-[#334155] flex flex-col items-center">
              <div className="flex items-center justify-center gap-1.5 tabular-nums">
                {summary.baseAmount > 0 ? (
                  <p className="text-[#141B22] dark:text-[#F1F5F9] leading-none flex items-baseline">
                    <span className="text-sm font-semibold mr-0.5">Rp</span>
                    <span className="text-2xl sm:text-3xl font-extrabold">
                      {Math.round(summary.totalAmount).toLocaleString("id-ID")}
                    </span>
                  </p>
                ) : (
                  <p className="text-lg sm:text-xl font-extrabold text-[#141B22] dark:text-[#F1F5F9]">
                    Biaya +{feeType === "percentage" ? `${feeVal}%` : formatRupiah(feeVal)}
                  </p>
                )}

                {onResetPrice && (
                  <button
                    type="button"
                    onClick={onResetPrice}
                    aria-label="Hapus harga"
                    className="min-w-[44px] min-h-[44px] -my-2 inline-flex items-center justify-center rounded-full"
                  >
                    <span className="w-7 h-7 rounded-full bg-[#64748B] hover:bg-[#475569] dark:bg-[#94A3B8] dark:hover:bg-[#CBD5E1] text-white dark:text-[#12161B] inline-flex items-center justify-center transition-colors">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </span>
                  </button>
                )}
              </div>

              {summary.baseAmount > 0 && hasFee && (
                <p className="text-xs font-medium text-[#475569] dark:text-[#CBD5E1] mt-1 tabular-nums">
                  Harga {formatRupiah(summary.baseAmount)} + Biaya{" "}
                  {feeType === "percentage" ? `${feeVal}%` : formatRupiah(feeVal)}
                </p>
              )}
            </div>
          )}

          <div className={`w-full ${showPriceButton ? "grid grid-cols-2 gap-3" : ""}`}>
            {showPriceButton && (
              <button
                type="button"
                onClick={onOpenPriceEditor}
                className="min-h-[48px] px-3 py-2.5 rounded-xl bg-[#0E4D8A] hover:bg-[#0A3B6B] dark:bg-[#1D63A8] dark:hover:bg-[#2574C2] active:scale-[0.99] text-white text-sm sm:text-base font-bold tracking-wide transition-colors"
              >
                {hasCustomPriceOrFee ? "UBAH HARGA" : "ATUR HARGA"}
              </button>
            )}

            <button
              type="button"
              onClick={handleDownloadPoster}
              disabled={downloading}
              className="w-full min-h-[48px] px-3 py-2.5 rounded-xl border-[1.5px] border-[#0E4D8A] dark:border-[#7AB8F5] bg-white dark:bg-[#1A2028] hover:bg-[#E8EDF3] dark:hover:bg-[#232B35] active:scale-[0.99] text-[#0E4D8A] dark:text-[#7AB8F5] text-sm sm:text-base font-bold tracking-wide transition-colors"
            >
              {downloading ? "MENYIAPKAN..." : downloaded ? "TERSIMPAN" : "UNDUH"}
            </button>
          </div>

          {actionError && (
            <div
              role="alert"
              className="w-full mt-3 rounded-xl border border-[#B92B2B] dark:border-[#F87171] bg-[#FEE2E2] dark:bg-[#450A0A] p-3 text-sm text-[#991B1B] dark:text-[#FCA5A5]"
            >
              {actionError}
            </div>
          )}

          {!isSavedAlready && onSaveTemporaryQRIS && (
            <div className="w-full mt-2 flex justify-center">
              <button
                type="button"
                onClick={onSaveTemporaryQRIS}
                className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold text-[#166534] dark:text-emerald-300 hover:bg-[#ECFDF5] dark:hover:bg-[#132A1F] transition-colors"
              >
                Simpan QRIS
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
