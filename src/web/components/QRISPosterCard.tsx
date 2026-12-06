import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import {
  calculateFeeSummary,
  formatRupiah,
  parseQRIS,
  renderQRISPosterCanvas,
} from "@core/index";
import type { FeeType } from "@core/types";

interface Props {
  qrisString: string;
  isFullscreen?: boolean;
  onCloseFullscreen?: () => void;
}

export function QRISPosterCard({
  qrisString,
  isFullscreen = false,
  onCloseFullscreen,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [downloading, setDownloading] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [showTechnicalInfo, setShowTechnicalInfo] = useState(false);

  const parsed = qrisString ? parseQRIS(qrisString) : null;

  useEffect(() => {
    if (!canvasRef.current || !qrisString) return;
    QRCode.toCanvas(canvasRef.current, qrisString, {
      width: 230,
      margin: 2,
      color: {
        dark: "#000000",
        light: "#FFFFFF",
      },
      errorCorrectionLevel: "M",
    });
  }, [qrisString]);

  if (!parsed || !qrisString) {
    return (
      <section
        aria-labelledby="poster-empty-heading"
        className="rounded-2xl border border-dashed bg-white dark:bg-[#1C2026] p-6 text-center space-y-2"
      >
        <div
          aria-hidden="true"
          className="mx-auto w-12 h-12 rounded-xl border bg-[#F0EEE9] dark:bg-[#232830] flex items-center justify-center text-xs font-extrabold text-[#1E4D6B] dark:text-[#93C5E3]"
        >
          QRIS
        </div>
        <h2
          id="poster-empty-heading"
          className="text-base font-bold text-[#1C242B] dark:text-neutral-100"
        >
          Kartu QRIS Akan Muncul di Sini
        </h2>
        <p className="text-sm text-[#4B5563] dark:text-neutral-400 max-w-xs mx-auto leading-relaxed">
          Isi harga lalu tekan Tampilkan QRIS untuk memunculkan kartu pembayaran siap scan dan simpan.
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

  const fileSlug = `${parsed.merchantName || "merchant"}-${summary.baseAmount}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const fileName = `qris-${fileSlug}.png`;

  const handleDownloadPoster = async () => {
    setActionError(null);
    setDownloading(true);
    try {
      const posterCanvas = await renderQRISPosterCanvas(qrisString, parsed);
      const link = document.createElement("a");
      link.download = fileName;
      link.href = posterCanvas.toDataURL("image/png");
      link.click();
    } catch {
      setActionError("Gagal menyiapkan gambar QRIS. Silakan coba lagi.");
    } finally {
      setDownloading(false);
    }
  };

  const canShareFiles =
    typeof navigator !== "undefined" &&
    typeof navigator.share === "function" &&
    typeof navigator.canShare === "function";

  const handleSharePoster = async () => {
    setActionError(null);
    setSharing(true);
    try {
      const posterCanvas = await renderQRISPosterCanvas(qrisString, parsed);
      const blob = await new Promise<Blob | null>((resolve) =>
        posterCanvas.toBlob(resolve, "image/png")
      );
      if (!blob) throw new Error("Blob failed");
      const file = new File([blob], fileName, { type: "image/png" });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `QRIS ${parsed.merchantName}`,
          text:
            summary.baseAmount > 0
              ? `Pembayaran QRIS ${parsed.merchantName} sebesar ${formatRupiah(summary.totalAmount)}`
              : `Pembayaran QRIS ${parsed.merchantName}`,
          files: [file],
        });
      } else {
        await navigator.share({
          title: `QRIS ${parsed.merchantName}`,
          text: qrisString,
        });
      }
    } catch (err) {
      if (err instanceof Error && err.name !== "AbortError") {
        setActionError("Browser HP belum mendukung berbagi langsung. Gunakan tombol Simpan Gambar ke HP.");
      }
    } finally {
      setSharing(false);
    }
  };

  return (
    <div className={isFullscreen ? "w-full max-w-md mx-auto flex flex-col gap-3" : "space-y-3"}>
      {isFullscreen && onCloseFullscreen ? (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onCloseFullscreen}
            aria-label="Tutup kartu QRIS"
            className="min-h-[44px] min-w-[44px] rounded-xl border bg-white dark:bg-[#1C2026] hover:bg-[#F0EEE9] dark:hover:bg-[#232830] text-[#1C242B] dark:text-neutral-100 inline-flex items-center justify-center transition-colors"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      ) : (
        <h2 id="qris-result-heading" className="sr-only">
          Kartu QRIS Siap Scan
        </h2>
      )}

      {/* Standee card stays crisp white paper so payment cameras scan reliably in any theme */}
      <div className="relative overflow-hidden rounded-2xl border border-neutral-200 bg-white text-neutral-900 shadow-md">
        <div
          aria-hidden="true"
          className="absolute top-0 right-0 w-11 h-11 sm:w-12 sm:h-12 bg-[#B92B2B]"
          style={{ clipPath: "polygon(0 0, 100% 0, 100% 100%)" }}
        />
        <div
          aria-hidden="true"
          className="absolute bottom-0 left-0 w-11 h-11 sm:w-12 sm:h-12 bg-[#B92B2B]"
          style={{ clipPath: "polygon(0 0, 0 100%, 100% 100%)" }}
        />

        <div className="relative px-5 pt-4 pb-3 border-b border-neutral-200">
          <div className="pr-14">
            <div className="inline-block">
              <span className="text-2xl font-black tracking-tight text-neutral-900">
                QRIS
              </span>
            </div>
            <p className="text-xs font-semibold text-neutral-700 mt-1">
              QR Code Standar Pembayaran Nasional
            </p>
          </div>
        </div>

        <div className="relative px-5 py-4 sm:py-5 flex flex-col items-center text-center space-y-3">
          <div className="space-y-0.5 max-w-full">
            <p className="text-base sm:text-lg font-extrabold uppercase tracking-tight text-neutral-900 break-words">
              {parsed.merchantName || "MERCHANT QRIS"}
            </p>
            {parsed.nmid && (
              <p className="text-xs font-mono font-semibold text-neutral-700">
                NMID : {parsed.nmid}
              </p>
            )}
            {parsed.merchantCity && (
              <p className="text-xs font-medium uppercase text-neutral-700">
                {parsed.merchantCity}
              </p>
            )}
          </div>

          <div className="p-2.5 rounded-xl border border-neutral-200 bg-white">
            <canvas
              ref={canvasRef}
              width={230}
              height={230}
              aria-label={`Kode QRIS untuk ${parsed.merchantName}`}
              className="w-[216px] h-[216px] sm:w-[230px] sm:h-[230px] block"
            />
          </div>

          {summary.baseAmount > 0 ? (
            <div className="w-full rounded-xl border border-red-200 bg-[#FDF2F2] px-4 py-3 space-y-1 tabular-nums">
              <p className="text-xs font-bold uppercase tracking-wider text-[#941F1F]">
                Nominal Pembayaran
              </p>
              <p className="text-2xl font-extrabold text-neutral-900">
                {formatRupiah(summary.baseAmount)}
              </p>
              {feeType !== "none" && feeVal > 0 && (
                <p className="text-sm font-semibold text-neutral-800">
                  + Biaya layanan {feeType === "percentage" ? `${feeVal}%` : formatRupiah(feeVal)} (Total{" "}
                  {formatRupiah(summary.totalAmount)})
                </p>
              )}
            </div>
          ) : (
            feeType !== "none" &&
            feeVal > 0 && (
              <div className="w-full rounded-xl border border-red-200 bg-[#FDF2F2] px-4 py-3 space-y-1 tabular-nums">
                <p className="text-xs font-bold uppercase tracking-wider text-[#941F1F]">
                  Biaya Layanan
                </p>
                <p className="text-xl font-extrabold text-neutral-900">
                  + {feeType === "percentage" ? `${feeVal}%` : formatRupiah(feeVal)}
                </p>
              </div>
            )
          )}

          <p className="text-xs font-medium text-neutral-700 pb-1">
            Silakan scan memakai aplikasi e-wallet atau m-banking
          </p>
        </div>
      </div>

      {actionError && (
        <div
          role="alert"
          className="rounded-xl border border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-3 text-sm text-red-900 dark:text-red-200"
        >
          {actionError}
        </div>
      )}

      <div className="flex flex-col gap-2.5">
        <button
          type="button"
          onClick={handleDownloadPoster}
          disabled={downloading}
          className="w-full min-h-[48px] sm:min-h-[52px] px-4 py-2.5 rounded-xl bg-[#1E4D6B] hover:bg-[#163B52] border border-[#1E4D6B] dark:bg-[#286287] dark:border-[#3A7CA5] dark:hover:bg-[#3175A0] active:scale-[0.99] text-white text-sm sm:text-base font-bold flex items-center justify-center gap-2 transition-colors"
        >
          <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
          </svg>
          <span>{downloading ? "Menyiapkan Gambar..." : "Simpan Gambar ke HP"}</span>
        </button>

        {canShareFiles && (
          <button
            type="button"
            onClick={handleSharePoster}
            disabled={sharing}
            className="w-full min-h-[48px] px-4 py-2.5 rounded-xl border bg-white dark:bg-[#1C2026] hover:bg-[#F0EEE9] dark:hover:bg-[#232830] text-[#1C242B] dark:text-neutral-100 text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={1.75} stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M7.217 10.907a2.25 2.25 0 100 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186l9.566-5.314m-9.566 7.5l9.566 5.314m0 0a2.25 2.25 0 103.935 2.186 2.25 2.25 0 00-3.935-2.186zm0-12.814a2.25 2.25 0 103.933-2.185 2.25 2.25 0 00-3.933 2.185z" />
            </svg>
            <span>{sharing ? "Membagikan..." : "Bagikan Gambar"}</span>
          </button>
        )}
      </div>

      <div className="rounded-xl border bg-white dark:bg-[#1C2026] overflow-hidden">
        <button
          type="button"
          onClick={() => setShowTechnicalInfo((prev) => !prev)}
          aria-expanded={showTechnicalInfo}
          className="w-full min-h-[44px] px-4 py-2.5 flex items-center justify-between text-sm font-semibold text-[#4B5563] dark:text-neutral-300 hover:bg-[#F0EEE9] dark:hover:bg-[#232830] transition-colors"
        >
          <span>Info Teknis Kode (Opsional)</span>
          <span aria-hidden="true">{showTechnicalInfo ? "Tutup" : "Lihat"}</span>
        </button>
        {showTechnicalInfo && (
          <div className="px-4 pb-4 pt-2 border-t space-y-2">
            <p className="text-xs text-[#4B5563] dark:text-neutral-400">
              Checksum CRC: <strong className="font-mono">{parsed.crc}</strong>
            </p>
            <pre className="p-3 rounded-lg bg-[#F0EEE9] dark:bg-[#14171A] font-mono text-xs text-[#1C242B] dark:text-neutral-300 break-all whitespace-pre-wrap max-h-28 overflow-y-auto">
              {qrisString}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
