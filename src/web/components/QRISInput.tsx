import { useRef, useState, useCallback, useEffect } from "react";
import jsQR from "jsqr";
import { validateMerchantName } from "@core/index";
import type { QRISData } from "@core/types";

interface Props {
  value: string;
  parsed: QRISData | null;
  activeMerchantName: string;
  errors: string[];
  isSavedAlready: boolean;
  forceOpen: boolean;
  onCloseInput: () => void;
  onChange: (value: string) => void;
  onMerchantNameChange: (name: string) => void;
  onReset: () => void;
  onSaveLocal: (label: string, merchantName: string) => void;
}

export function QRISInput({
  value,
  parsed,
  activeMerchantName,
  errors,
  isSavedAlready,
  forceOpen,
  onCloseInput,
  onChange,
  onMerchantNameChange,
  onReset,
  onSaveLocal,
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
        setMediaError("Gagal membuka foto. Silakan pilih foto lain dari galeri.");
      };
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => {
          setDecodingImage(false);
          setMediaError("File ini bukan foto atau gambar yang bisa dibaca.");
        };
        img.onload = () => {
          try {
            const canvas = document.createElement("canvas");
            canvas.width = img.width;
            canvas.height = img.height;
            const ctx = canvas.getContext("2d");
            if (!ctx) {
              setDecodingImage(false);
              setMediaError("HP atau browser belum bisa memproses gambar ini.");
              return;
            }
            ctx.drawImage(img, 0, 0);
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const code = jsQR(imageData.data, canvas.width, canvas.height);
            setDecodingImage(false);
            if (code) {
              onChange(code.data);
            } else {
              setMediaError(
                "Kode QRIS belum terbaca dari foto ini. Pastikan foto terang, jelas, dan kotak QR tidak terpotong."
              );
            }
          } catch {
            setDecodingImage(false);
            setMediaError("Terjadi kendala saat membaca foto QRIS.");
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
      setMediaError("Pilih file foto atau gambar (JPG, PNG, atau WebP).");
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
      setMediaError(
        "Kamera tidak dapat dibuka di browser ini. Silakan tekan tombol Pilih Foto dari Galeri."
      );
      return;
    }

    setCameraLoading(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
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
      setMediaError(
        "Izin kamera belum aktif. Silakan izinkan kamera di browser HP Anda atau pilih Foto dari Galeri."
      );
    }
  };

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  const handleSaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!parsed) return;
    const merchantErr = validateMerchantName(activeMerchantName);
    if (merchantErr) {
      setSaveError(merchantErr);
      return;
    }
    setSaveError(null);
    const label = saveLabel.trim() || activeMerchantName.trim() || parsed.merchantName || "QRIS Saya";
    onSaveLocal(label, activeMerchantName.trim());
  };

  if (parsed && !forceOpen) {
    if (isSavedAlready) return null;

    return (
      <section
        aria-labelledby="setup-qris-heading"
        className="rounded-2xl border border-[#2E6F40]/40 bg-white dark:bg-[#1C2026] overflow-hidden"
      >
        <div className="p-4 bg-[#EAF4ED] dark:bg-[#1D2D23] border-b flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="setup-qris-heading"
              className="text-base font-bold text-[#1C242B] dark:text-neutral-100 truncate"
            >
              QRIS Ditemukan: {parsed.merchantName}
            </h2>
            <p className="text-sm text-[#4B5563] dark:text-neutral-300 mt-0.5">
              Simpan di HP agar nanti tidak perlu pilih foto lagi.
            </p>
          </div>
          <button
            type="button"
            onClick={onReset}
            className="shrink-0 min-h-[44px] px-3 rounded-xl border bg-white dark:bg-[#1C2026] text-sm font-semibold text-[#1C242B] dark:text-neutral-200 hover:bg-[#F0EEE9] dark:hover:bg-[#232830]"
          >
            Ganti
          </button>
        </div>

        <form onSubmit={handleSaveSubmit} className="p-4 space-y-3.5">
          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <label
                htmlFor="initial-merchant-name"
                className="text-sm font-semibold text-[#1C242B] dark:text-neutral-200"
              >
                Nama Toko di Kartu QRIS (Opsional Ubah)
              </label>
              {activeMerchantName.trim() !== parsed.merchantName && (
                <button
                  type="button"
                  onClick={() => {
                    onMerchantNameChange(parsed.merchantName);
                    setSaveError(null);
                  }}
                  className="min-h-[44px] px-2 text-sm font-semibold text-[#1E4D6B] dark:text-[#93C5E3]"
                >
                  Asli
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
              placeholder="Nama toko pada kartu QRIS"
              maxLength={99}
              className="w-full min-h-[46px] px-3.5 py-2 rounded-xl border bg-white dark:bg-[#14171A] text-base font-semibold text-[#1C242B] dark:text-neutral-100"
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="flex-1 min-w-0">
              <label htmlFor="save-qris-label-quick" className="sr-only">
                Nama simpanan di daftar HP
              </label>
              <input
                id="save-qris-label-quick"
                type="text"
                value={saveLabel}
                onChange={(e) => setSaveLabel(e.target.value)}
                placeholder="Nama catatan, misal: Warung Depan"
                maxLength={60}
                className="w-full min-h-[46px] px-3.5 py-2 rounded-xl border bg-white dark:bg-[#14171A] text-sm text-[#1C242B] dark:text-neutral-100"
              />
            </div>
            <button
              type="submit"
              className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#2E6F40] hover:bg-[#245932] text-white text-sm sm:text-base font-semibold transition-colors"
            >
              Simpan di HP
            </button>
          </div>

          {saveError && (
            <p role="alert" className="text-sm text-red-800 dark:text-red-300">
              {saveError}
            </p>
          )}
        </form>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="qris-source-heading"
      className="rounded-2xl border bg-white dark:bg-[#1C2026] overflow-hidden"
    >
      <div className="p-4 border-b flex items-center justify-between gap-2 bg-[#F0EEE9] dark:bg-[#232830]">
        <div>
          <h2
            id="qris-source-heading"
            className="text-base font-bold text-[#1C242B] dark:text-neutral-100"
          >
            Masukkan Foto QRIS Anda
          </h2>
          <p className="text-sm text-[#4B5563] dark:text-neutral-400 mt-0.5">
            Pilih gambar QRIS dari galeri HP atau foto langsung pakai kamera.
          </p>
        </div>

        {parsed && forceOpen && (
          <button
            type="button"
            onClick={onCloseInput}
            className="shrink-0 min-h-[44px] px-3.5 rounded-xl border bg-white dark:bg-[#1C2026] text-sm font-semibold text-[#1C242B] dark:text-neutral-200 hover:bg-[#F7F5F0] dark:hover:bg-[#2C333D]"
          >
            Tutup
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
        className={`p-4 space-y-3 transition-colors ${
          dragOver ? "bg-[#EAF2F7] dark:bg-[#22303D]" : ""
        }`}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={decodingImage}
            className="min-h-[50px] px-4 py-3 rounded-xl bg-[#1E4D6B] hover:bg-[#163B52] dark:bg-[#286287] dark:hover:bg-[#3175A0] active:scale-[0.99] text-white text-sm sm:text-base font-bold flex items-center justify-center gap-2 transition-colors"
          >
            <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={1.85} stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.41a2.25 2.25 0 013.182 0l2.909 2.91m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
            </svg>
            <span>{decodingImage ? "Membaca Foto..." : "Pilih Foto dari Galeri"}</span>
          </button>

          <button
            type="button"
            onClick={scanning ? stopCamera : startCamera}
            disabled={cameraLoading}
            className={`min-h-[50px] px-4 py-3 rounded-xl text-sm sm:text-base font-bold flex items-center justify-center gap-2 transition-colors ${
              scanning
                ? "bg-[#B92B2B] hover:bg-[#941F1F] text-white"
                : "border bg-[#F0EEE9] dark:bg-[#232830] hover:bg-[#E4E1DA] dark:hover:bg-[#2C333D] text-[#1C242B] dark:text-neutral-100"
            }`}
          >
            <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={1.85} stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0z" />
            </svg>
            <span>
              {cameraLoading
                ? "Membuka Kamera..."
                : scanning
                  ? "Tutup Kamera"
                  : "Scan Pakai Kamera"}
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
            <p className="py-2.5 px-3 text-center text-sm text-white bg-black/80">
              Arahkan kamera ke gambar QRIS sampai terbaca otomatis.
            </p>
          </div>
        )}

        <div>
          <button
            type="button"
            onClick={() => setShowTextPaste((prev) => !prev)}
            aria-expanded={showTextPaste || errors.length > 0}
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-dashed text-sm font-semibold text-[#4B5563] dark:text-neutral-300 hover:bg-[#F0EEE9] dark:hover:bg-[#232830] flex items-center justify-between transition-colors"
          >
            <span>Atau tempel kode teks QRIS</span>
            <span aria-hidden="true">{showTextPaste || errors.length > 0 ? "Tutup" : "Buka"}</span>
          </button>

          {(showTextPaste || errors.length > 0 || value.length > 0) && (
            <div className="mt-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="qris-string-input"
                  className="text-sm font-semibold text-[#1C242B] dark:text-neutral-200"
                >
                  Kode Teks QRIS
                </label>
                {value && (
                  <button
                    type="button"
                    onClick={onReset}
                    className="min-h-[44px] px-2.5 text-sm font-semibold text-[#4B5563] dark:text-neutral-400 hover:text-[#1C242B] dark:hover:text-neutral-100"
                  >
                    Hapus Teks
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
                placeholder="Contoh: 000201010211..."
                rows={3}
                className={`w-full px-3.5 py-2.5 bg-white dark:bg-[#14171A] rounded-xl border text-sm font-mono text-[#1C242B] dark:text-neutral-100 resize-y focus:outline-none placeholder:text-neutral-400 dark:placeholder:text-neutral-600 ${
                  errors.length > 0
                    ? "border-red-500"
                    : parsed
                      ? "border-[#2E6F40]"
                      : "border-[#DCE0E5] dark:border-[#2B3138]"
                }`}
              />
            </div>
          )}
        </div>

        {mediaError && (
          <div
            role="alert"
            className="rounded-xl border border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-3 text-sm text-red-900 dark:text-red-200"
          >
            {mediaError}
          </div>
        )}

        {errors.length > 0 && (
          <div
            role="alert"
            className="rounded-xl border border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-3"
          >
            <ul className="text-sm text-red-900 dark:text-red-200 space-y-1 list-disc list-inside">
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
