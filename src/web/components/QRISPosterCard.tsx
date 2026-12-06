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
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [showTechnicalInfo, setShowTechnicalInfo] = useState(false);

  const parsed = qrisString ? parseQRIS(qrisString) : null;

  useEffect(() => {
    if (!canvasRef.current || !qrisString) return;
    QRCode.toCanvas(canvasRef.current, qrisString, {
      width: 224,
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
        className="rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 p-5 text-center space-y-1.5"
      >
        <div
          aria-hidden="true"
          className="mx-auto w-11 h-11 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 flex items-center justify-center text-[11px] font-extrabold text-qris-red"
        >
          QRIS
        </div>
        <h2
          id="poster-empty-heading"
          className="text-xs sm:text-sm font-bold text-neutral-900 dark:text-neutral-100"
        >
          Pratinjau Kartu QRIS
        </h2>
        <p className="text-xs text-neutral-600 dark:text-neutral-400 max-w-xs mx-auto leading-relaxed">
          Isi nominal harga lalu tekan Tampilkan QRIS untuk memunculkan kartu pembayaran siap scan dan unduh.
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

  const handleCopy = async () => {
    setActionError(null);
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(qrisString);
      } else {
        const temp = document.createElement("textarea");
        temp.value = qrisString;
        temp.style.position = "fixed";
        temp.style.opacity = "0";
        document.body.appendChild(temp);
        temp.select();
        document.execCommand("copy");
        document.body.removeChild(temp);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setActionError("Tidak dapat menyalin otomatis. Anda bisa menyalin dari Info Teknis di bawah.");
    }
  };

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
      setActionError("Gagal menyiapkan gambar QRIS. Coba ulangi beberapa saat lagi.");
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
        setActionError("Browser HP tidak mendukung berbagi langsung. Gunakan tombol Simpan Gambar ke HP.");
      }
    } finally {
      setSharing(false);
    }
  };

  return (
    <div className={isFullscreen ? "w-full max-w-md mx-auto flex flex-col gap-3" : "space-y-2.5"}>
      {isFullscreen && onCloseFullscreen ? (
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onCloseFullscreen}
            className="min-h-[44px] px-3 rounded-lg border bg-white dark:bg-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-xs font-bold text-neutral-900 dark:text-neutral-100 inline-flex items-center gap-1.5 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
            </svg>
            <span>Ubah Harga</span>
          </button>

          <h2
            id="qris-result-heading"
            className="text-xs font-bold text-neutral-700 dark:text-neutral-300"
          >
            Tunjukkan ke Pembeli
          </h2>

          <button
            type="button"
            onClick={onCloseFullscreen}
            aria-label="Tutup pratinjau QRIS"
            className="min-h-[44px] min-w-[44px] rounded-lg border bg-white dark:bg-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-200 inline-flex items-center justify-center transition-colors"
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

      {/* Standee card always renders on white paper so camera scanners read contrast reliably */}
      <div className="relative overflow-hidden rounded-2xl border border-neutral-200 bg-white text-neutral-900 shadow-md">
        <div
          aria-hidden="true"
          className="absolute top-0 right-0 w-20 h-20 sm:w-24 sm:h-24 bg-qris-red"
          style={{ clipPath: "polygon(0 0, 100% 0, 100% 100%)" }}
        />
        <div
          aria-hidden="true"
          className="absolute bottom-0 left-0 w-14 h-14 sm:w-16 sm:h-16 bg-neutral-900"
          style={{ clipPath: "polygon(0 0, 0 100%, 100% 100%)" }}
        />
        <div
          aria-hidden="true"
          className="absolute bottom-0 left-0 w-9 h-9 sm:w-10 sm:h-10 bg-qris-red"
          style={{ clipPath: "polygon(0 0, 0 100%, 100% 100%)" }}
        />

        <div className="relative px-4 pt-3.5 pb-2.5 sm:px-5 sm:pt-5 sm:pb-4 border-b border-neutral-200">
          <div className="pr-14">
            <div className="inline-block">
              <span className="text-xl sm:text-2xl font-black tracking-tight text-neutral-900">
                QRIS
              </span>
              <span className="block h-1 w-full bg-qris-red mt-0.5" />
            </div>
            <p className="text-[11px] sm:text-xs font-semibold text-neutral-700 mt-1">
              QR Code Standar Pembayaran Nasional
            </p>
          </div>
        </div>

        <div className="relative px-4 py-3.5 sm:px-5 sm:py-5 flex flex-col items-center text-center space-y-2.5 sm:space-y-3">
          <div className="space-y-0.5 max-w-full">
            <p className="text-sm sm:text-base font-extrabold uppercase tracking-tight text-neutral-900 break-words">
              {parsed.merchantName || "MERCHANT QRIS"}
            </p>
            {parsed.nmid && (
              <p className="text-[11px] sm:text-xs font-mono font-semibold text-neutral-600">
                NMID : {parsed.nmid}
              </p>
            )}
            {parsed.merchantCity && (
              <p className="text-[11px] sm:text-xs font-medium uppercase text-neutral-600">
                {parsed.merchantCity}
              </p>
            )}
          </div>

          <div className="p-2.5 rounded-xl border border-neutral-200 bg-white">
            <canvas
              ref={canvasRef}
              width={224}
              height={224}
              aria-label={`Kode QRIS untuk ${parsed.merchantName}`}
              className="w-[208px] h-[208px] sm:w-[224px] sm:h-[224px] block"
            />
          </div>

          <div className="w-full rounded-xl border border-red-200 bg-qris-red-soft px-3 py-2.5 space-y-0.5 tabular-nums">
            <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-qris-red-dark">
              Nominal Pembayaran
            </p>
            <p className="text-xl sm:text-2xl font-extrabold text-neutral-900">
              {summary.baseAmount > 0 ? formatRupiah(summary.baseAmount) : "Rp 0 (Isi di Aplikasi)"}
            </p>
            {feeType !== "none" && feeVal > 0 && (
              <p className="text-[11px] sm:text-xs font-semibold text-neutral-700">
                {summary.baseAmount > 0
                  ? `+ Biaya layanan ${feeType === "percentage" ? `${feeVal}%` : formatRupiah(feeVal)} (Total ${formatRupiah(summary.totalAmount)})`
                  : `+ Biaya layanan ${feeType === "percentage" ? `${feeVal}%` : formatRupiah(feeVal)}`}
              </p>
            )}
          </div>

          <p className="text-[11px] font-medium text-neutral-600 pb-0.5">
            Scan dengan aplikasi e-wallet atau m-banking yang mendukung QRIS
          </p>
        </div>
      </div>

      {actionError && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-2.5 text-xs text-red-800 dark:text-red-300"
        >
          {actionError}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <button
          type="button"
          onClick={handleDownloadPoster}
          disabled={downloading}
          className="min-h-[46px] sm:min-h-[50px] px-4 py-2.5 rounded-lg bg-qris-red hover:bg-qris-red-dark active:scale-[0.99] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors sm:col-span-2"
        >
          <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
          </svg>
          <span>{downloading ? "Menyiapkan Gambar..." : "Simpan Gambar ke HP (PNG)"}</span>
        </button>

        {canShareFiles && (
          <button
            type="button"
            onClick={handleSharePoster}
            disabled={sharing}
            className="min-h-[44px] px-3.5 py-2 rounded-lg border bg-white dark:bg-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-900 dark:text-neutral-100 text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={1.75} stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M7.217 10.907a2.25 2.25 0 100 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186l9.566-5.314m-9.566 7.5l9.566 5.314m0 0a2.25 2.25 0 103.935 2.186 2.25 2.25 0 00-3.935-2.186zm0-12.814a2.25 2.25 0 103.933-2.185 2.25 2.25 0 00-3.933 2.185z" />
            </svg>
            <span>{sharing ? "Membagikan..." : "Bagikan ke Pembeli"}</span>
          </button>
        )}

        <button
          type="button"
          onClick={handleCopy}
          className={`min-h-[44px] px-3.5 py-2 rounded-lg border text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
            canShareFiles ? "" : "sm:col-span-2"
          } ${
            copied
              ? "border-emerald-600 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
              : "bg-white dark:bg-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-900 dark:text-neutral-100"
          }`}
        >
          <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={1.75} stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.666 3.888A2.25 2.25 0 0013.5 2.25h-3c-1.03 0-1.9.693-2.166 1.638m7.332 0c.055.194.084.4.084.612v0a.75.75 0 01-.75.75H9.75a.75.75 0 01-.75-.75v0c0-.212.03-.418.084-.612m7.332 0c.646.049 1.288.11 1.927.184 1.1.128 1.907 1.077 1.907 2.185V19.5a2.25 2.25 0 01-2.25 2.25H6.75A2.25 2.25 0 014.5 19.5V6.257c0-1.108.806-2.057 1.907-2.185a48.208 48.208 0 011.927-.184" />
          </svg>
          <span>{copied ? "Kode Tersalin" : "Salin Teks Kode QRIS"}</span>
        </button>
      </div>

      <div className="rounded-xl border bg-white dark:bg-neutral-900 overflow-hidden">
        <button
          type="button"
          onClick={() => setShowTechnicalInfo((prev) => !prev)}
          aria-expanded={showTechnicalInfo}
          className="w-full min-h-[44px] px-3.5 py-2 flex items-center justify-between text-xs font-semibold text-neutral-600 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors"
        >
          <span>Info Teknis Kode QRIS (Opsional)</span>
          <span aria-hidden="true">{showTechnicalInfo ? "Tutup" : "Lihat"}</span>
        </button>
        {showTechnicalInfo && (
          <div className="px-3.5 pb-3.5 pt-2 border-t space-y-2">
            <p className="text-[11px] text-neutral-600 dark:text-neutral-400">
              Checksum CRC: <strong className="font-mono">{parsed.crc}</strong>
            </p>
            <pre className="p-2.5 rounded-lg bg-neutral-100 dark:bg-neutral-950 font-mono text-[11px] text-neutral-700 dark:text-neutral-300 break-all whitespace-pre-wrap max-h-28 overflow-y-auto">
              {qrisString}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
