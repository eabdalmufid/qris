import { useRef, useState, useCallback, useEffect } from "react";
import {
  EMVCO_MERCHANT_NAME_MAX_LENGTH,
  MERCHANT_NAME_MAX_LENGTH,
  validateMerchantName,
} from "@core/index";
import type { QRISData } from "@core/types";

interface Props {
  value: string;
  parsed: QRISData | null;
  activeMerchantName: string;
  errors: string[];
  isSavedAlready: boolean;
  canCancelAdd: boolean;
  onCancelAdd: () => void;
  onChange: (value: string) => void;
  onMerchantNameChange: (name: string) => void;
  onReset: () => void;
  onSaveLocal: (label: string, merchantName: string) => void;
  onUseWithoutSaving: () => void;
}

export function QRISInput({
  value,
  parsed,
  activeMerchantName,
  errors,
  isSavedAlready,
  canCancelAdd,
  onCancelAdd,
  onChange,
  onMerchantNameChange,
  onReset,
  onSaveLocal,
  onUseWithoutSaving,
}: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animationRef = useRef<number>(0);

  const [scanning, setScanning] = useState(false);
  const [cameraLoading, setCameraLoading] = useState(false);
  const [decodingImage, setDecodingImage] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [saveLabel, setSaveLabel] = useState("");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [showTextPaste, setShowTextPaste] = useState(false);

  useEffect(() => {
    if (parsed?.merchantName) {
      setSaveLabel(parsed.merchantName);
    }
  }, [parsed?.merchantName]);

  const decodeImageFile = useCallback(
    (file: File) => {
      setMediaError(null);
      setDecodingImage(true);

      const reader = new FileReader();
      reader.onerror = () => {
        setDecodingImage(false);
        setMediaError("Gagal membuka foto.");
      };
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => {
          setDecodingImage(false);
          setMediaError("File bukan gambar.");
        };
        img.onload = async () => {
          try {
            const canvas = document.createElement("canvas");
            canvas.width = img.width;
            canvas.height = img.height;
            const ctx = canvas.getContext("2d");
            if (!ctx) {
              setDecodingImage(false);
              setMediaError("Gambar tidak bisa diproses.");
              return;
            }
            ctx.drawImage(img, 0, 0);
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const { default: jsQR } = await import("jsqr");
            const code = jsQR(imageData.data, canvas.width, canvas.height);
            setDecodingImage(false);
            if (code) {
              onChange(code.data);
            } else {
              setMediaError("Kode QRIS tidak terbaca. Pastikan foto jelas.");
            }
          } catch {
            setDecodingImage(false);
            setMediaError("Gagal membaca foto QRIS.");
          }
        };
        img.src = reader.result as string;
      };
      reader.readAsDataURL(file);
    },
    [onChange]
  );

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) decodeImageFile(file);
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith("image/")) {
      decodeImageFile(file);
    } else if (file) {
      setMediaError("Pilih file gambar (JPG, PNG, WebP).");
    }
  };

  const handlePaste = useCallback(
    (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            decodeImageFile(file);
            return;
          }
        }
      }
    },
    [decodeImageFile]
  );

  useEffect(() => {
    document.addEventListener("paste", handlePaste);
    return () => document.removeEventListener("paste", handlePaste);
  }, [handlePaste]);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    cancelAnimationFrame(animationRef.current);
    setScanning(false);
    setCameraLoading(false);
  }, []);

  useEffect(() => {
    if (!scanning) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") stopCamera();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [scanning, stopCamera]);

  const startCamera = async () => {
    setMediaError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMediaError("Kamera tidak tersedia. Gunakan Pilih Foto.");
      return;
    }

    setCameraLoading(true);
    try {
      const [{ default: jsQR }, stream] = await Promise.all([
        import("jsqr"),
        navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
        }),
      ]);
      streamRef.current = stream;
      setScanning(true);
      setCameraLoading(false);

      // Wait one animation frame so the video element mounts before attaching stream.
      requestAnimationFrame(async () => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (!video || !canvas) return;
        video.srcObject = stream;
        await video.play();

        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        const scan = () => {
          if (!streamRef.current) return;
          if (video.readyState === video.HAVE_ENOUGH_DATA) {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            ctx.drawImage(video, 0, 0);
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const code = jsQR(imageData.data, canvas.width, canvas.height);
            if (code) {
              onChange(code.data);
              stopCamera();
              return;
            }
          }
          animationRef.current = requestAnimationFrame(scan);
        };
        scan();
      });
    } catch {
      setCameraLoading(false);
      setMediaError("Izin kamera ditolak. Gunakan Pilih Foto.");
    }
  };

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  const handleSaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!parsed) return;
    const isUnmodifiedBankName = activeMerchantName.trim() === parsed.merchantName.trim();
    const maxLen = isUnmodifiedBankName
      ? Math.max(EMVCO_MERCHANT_NAME_MAX_LENGTH, parsed.merchantName.trim().length)
      : MERCHANT_NAME_MAX_LENGTH;
    const merchantErr = validateMerchantName(activeMerchantName, maxLen);
    if (merchantErr) {
      setSaveError(merchantErr);
      return;
    }
    setSaveError(null);
    const label = saveLabel.trim() || activeMerchantName.trim() || parsed.merchantName || "QRIS Saya";
    onSaveLocal(label, activeMerchantName.trim());
  };

  if (parsed && !isSavedAlready) {
    return (
      <section
        aria-labelledby="setup-qris-heading"
        className="w-full max-w-[388px] mx-auto rounded-2xl border border-[#CBD5E1] dark:border-[#64748B] bg-white dark:bg-[#1A2028] shadow-sm overflow-hidden"
      >
        <div className="px-5 pt-5 pb-3 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1
              id="setup-qris-heading"
              className="page-title font-bold text-[#141B22] dark:text-[#F1F5F9] break-words"
            >
              {parsed.merchantName}
            </h1>
            {parsed.nmid && (
              <p className="text-xs font-medium tabular-nums text-[#475569] dark:text-[#CBD5E1] mt-0.5">
                NMID : {parsed.nmid}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onReset}
            className="shrink-0 min-h-[44px] px-3 rounded-xl text-sm font-semibold text-[#0E4D8A] dark:text-[#7AB8F5] hover:bg-[#E8EDF3] dark:hover:bg-[#232B35] transition-colors"
          >
            Ganti
          </button>
        </div>

        <form onSubmit={handleSaveSubmit} className="px-5 pb-5 space-y-4">
          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <label
                htmlFor="initial-merchant-name"
                className="text-xs font-semibold text-[#141B22] dark:text-[#F1F5F9]"
              >
                Nama di Kartu QRIS
              </label>
              {activeMerchantName.trim() !== parsed.merchantName && (
                <button
                  type="button"
                  onClick={() => {
                    onMerchantNameChange(parsed.merchantName);
                    setSaveError(null);
                  }}
                  className="min-h-[44px] -my-2.5 px-2 text-xs font-semibold text-[#0E4D8A] dark:text-[#7AB8F5]"
                >
                  Pakai Asli
                </button>
              )}
            </div>
            <input
              id="initial-merchant-name"
              type="text"
              value={activeMerchantName}
              onChange={(e) => {
                onMerchantNameChange(e.target.value);
                setSaveError(null);
              }}
              placeholder="Tampil di kartu QRIS"
              maxLength={MERCHANT_NAME_MAX_LENGTH}
              className="w-full min-h-[46px] px-3 py-2 rounded-xl border border-[#808E9F] dark:border-[#64748B] bg-white dark:bg-[#12161B] text-base font-semibold text-[#141B22] dark:text-[#F1F5F9]"
            />
          </div>

          <div>
            <label
              htmlFor="save-qris-label-quick"
              className="block text-xs font-semibold text-[#475569] dark:text-[#CBD5E1] mb-1"
            >
              Nama di Daftar
            </label>
            <input
              id="save-qris-label-quick"
              type="text"
              value={saveLabel}
              onChange={(e) => setSaveLabel(e.target.value)}
              placeholder="Label di daftar (opsional)"
              maxLength={60}
              className="w-full min-h-[46px] px-3 py-2 rounded-xl border border-[#808E9F] dark:border-[#64748B] bg-white dark:bg-[#12161B] text-sm text-[#141B22] dark:text-[#F1F5F9]"
            />
          </div>

          {saveError && (
            <p role="alert" className="text-sm font-medium text-[#991B1B] dark:text-[#FCA5A5]">
              {saveError}
            </p>
          )}

          <div className="space-y-2 pt-1">
            <button
              type="submit"
              className="w-full min-h-[50px] px-4 py-2.5 rounded-xl bg-[#0E4D8A] hover:bg-[#0A3B6B] dark:bg-[#1D63A8] dark:hover:bg-[#2574C2] active:scale-[0.99] text-white text-sm sm:text-base font-bold tracking-wide transition-colors"
            >
              SIMPAN QRIS
            </button>
            <button
              type="button"
              onClick={onUseWithoutSaving}
              className="w-full min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold text-[#475569] dark:text-[#CBD5E1] hover:bg-[#E8EDF3] dark:hover:bg-[#232B35] transition-colors"
            >
              Pakai Tanpa Simpan
            </button>
          </div>
        </form>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="qris-source-heading"
      className="w-full max-w-[388px] mx-auto rounded-2xl border border-[#CBD5E1] dark:border-[#64748B] bg-white dark:bg-[#1A2028] shadow-sm overflow-hidden"
    >
      <div className="relative px-5 pt-5 pb-2 flex items-center justify-center">
        <h1
          id="qris-source-heading"
          className="page-title font-bold text-[#141B22] dark:text-[#F1F5F9] text-center"
        >
          Pasang QRIS
        </h1>

        {canCancelAdd && (
          <button
            type="button"
            onClick={onCancelAdd}
            aria-label="Batal"
            className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-[#475569] dark:text-[#CBD5E1] hover:bg-[#E8EDF3] dark:hover:bg-[#232B35] transition-colors"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        className={`p-5 pt-3 space-y-3 transition-colors ${
          dragOver ? "bg-[#E8EDF3] dark:bg-[#232B35]" : ""
        }`}
      >
        <p className="text-sm text-center text-[#475569] dark:text-[#CBD5E1]">
          Pilih foto QRIS atau scan pakai kamera.
        </p>

        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={decodingImage}
            className="w-full min-h-[50px] px-4 py-2.5 rounded-xl bg-[#0E4D8A] hover:bg-[#0A3B6B] dark:bg-[#1D63A8] dark:hover:bg-[#2574C2] active:scale-[0.99] text-white text-sm sm:text-base font-bold tracking-wide flex items-center justify-center gap-2 transition-colors"
          >
            <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.41a2.25 2.25 0 013.182 0l2.909 2.91m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
            </svg>
            <span>{decodingImage ? "MEMBACA FOTO..." : "PILIH FOTO"}</span>
          </button>

          <button
            type="button"
            onClick={scanning ? stopCamera : startCamera}
            disabled={cameraLoading}
            className={`w-full min-h-[48px] px-4 py-2.5 rounded-xl text-sm sm:text-base font-bold tracking-wide flex items-center justify-center gap-2 transition-colors ${
              scanning
                ? "bg-[#B92B2B] hover:bg-[#991B1B] text-white"
                : "border-[1.5px] border-[#0E4D8A] dark:border-[#7AB8F5] bg-white dark:bg-[#1A2028] hover:bg-[#E8EDF3] dark:hover:bg-[#232B35] text-[#0E4D8A] dark:text-[#7AB8F5]"
            }`}
          >
            <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0z" />
            </svg>
            <span>
              {cameraLoading
                ? "MEMBUKA KAMERA..."
                : scanning
                  ? "TUTUP KAMERA"
                  : "SCAN KAMERA"}
            </span>
          </button>

          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            onChange={handleFileUpload}
            className="hidden"
          />
        </div>

        {scanning && (
          <div className="relative rounded-xl overflow-hidden border bg-black">
            <video ref={videoRef} className="w-full max-h-72 object-cover" playsInline muted />
            <canvas ref={canvasRef} className="hidden" />
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-44 h-44 border-2 border-white/85 rounded-xl" />
            </div>
            <p className="py-2 px-3 text-center text-xs text-white bg-black/80">
              Arahkan kamera ke QRIS.
            </p>
          </div>
        )}

        <div className="pt-1">
          <button
            type="button"
            onClick={() => setShowTextPaste((prev) => !prev)}
            aria-expanded={showTextPaste || errors.length > 0}
            className="w-full min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold text-[#475569] dark:text-[#CBD5E1] hover:bg-[#E8EDF3] dark:hover:bg-[#232B35] transition-colors"
          >
            {showTextPaste || errors.length > 0 ? "Tutup tempel kode" : "Tempel kode teks QRIS"}
          </button>

          {(showTextPaste || errors.length > 0 || value.length > 0) && (
            <div className="mt-2 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="qris-string-input"
                  className="text-xs font-semibold text-[#475569] dark:text-[#CBD5E1]"
                >
                  Kode QRIS
                </label>
                {value && (
                  <button
                    type="button"
                    onClick={onReset}
                    className="min-h-[44px] px-2 text-xs font-semibold text-[#475569] dark:text-[#CBD5E1]"
                  >
                    Hapus
                  </button>
                )}
              </div>
              <textarea
                id="qris-string-input"
                value={value}
                onChange={(e) => {
                  setMediaError(null);
                  onChange(e.target.value);
                }}
                placeholder="000201010211..."
                rows={3}
                className={`w-full px-3 py-2 bg-white dark:bg-[#12161B] rounded-xl border text-sm font-mono text-[#141B22] dark:text-[#F1F5F9] resize-y placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] ${
                  errors.length > 0
                    ? "border-[#B92B2B] dark:border-[#F87171]"
                    : parsed
                      ? "border-[#166534] dark:border-[#34D399]"
                      : "border-[#808E9F] dark:border-[#64748B]"
                }`}
              />
            </div>
          )}
        </div>

        {mediaError && (
          <div
            role="alert"
            className="rounded-xl border border-[#B92B2B] dark:border-[#F87171] bg-[#FEE2E2] dark:bg-[#450A0A] p-3 text-sm text-[#991B1B] dark:text-[#FCA5A5]"
          >
            {mediaError}
          </div>
        )}

        {errors.length > 0 && (
          <div
            role="alert"
            className="rounded-xl border border-[#B92B2B] dark:border-[#F87171] bg-[#FEE2E2] dark:bg-[#450A0A] p-3"
          >
            <ul className="text-sm text-[#991B1B] dark:text-[#FCA5A5] space-y-1 list-disc list-inside">
              {errors.map((err, i) => (
                <li key={i}>{err}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
