import { useEffect, useState } from "react";

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface Props {
  dark: boolean;
  onToggleTheme: () => void;
  canInstall: boolean;
  isStandalone: boolean;
  isIOS: boolean;
  onTriggerInstall: () => void;
}

export function Header({
  dark,
  onToggleTheme,
  canInstall,
  isStandalone,
  isIOS,
  onTriggerInstall,
}: Props) {
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useEffect(() => {
    if (!showIOSGuide) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowIOSGuide(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showIOSGuide]);

  const showInstallButton = !isStandalone && (canInstall || isIOS);

  return (
    <>
      <header className="sticky top-0 z-40 border-b bg-white/95 dark:bg-[#1C2026]/95 backdrop-blur-sm">
        <div className="max-w-5xl mx-auto px-3 sm:px-6 min-h-[60px] py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <img
              src="./icon.svg"
              alt=""
              width="28"
              height="28"
              className="h-7 w-7 shrink-0 rounded-lg shadow-sm"
            />
            <span className="text-base sm:text-lg font-bold tracking-tight text-[#1C242B] dark:text-neutral-100 truncate">
              QRIS Dinamis
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {showInstallButton && (
              <button
                type="button"
                onClick={() => {
                  if (canInstall) {
                    onTriggerInstall();
                  } else {
                    setShowIOSGuide(true);
                  }
                }}
                className="min-h-[44px] px-3 py-1.5 rounded-xl border border-[#1E4D6B] bg-[#EAF2F7] text-[#1E4D6B] dark:border-[#7EB6D9] dark:bg-[#22303D] dark:text-[#BAE0F5] hover:bg-[#DCEAF3] dark:hover:bg-[#2A3B4A] active:scale-[0.98] text-xs sm:text-sm font-semibold transition-colors"
              >
                Pasang
              </button>
            )}

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={dark ? "Ganti ke tampilan terang" : "Ganti ke tampilan gelap"}
              aria-pressed={dark}
              className="min-h-[44px] min-w-[44px] px-2.5 sm:px-3 inline-flex items-center justify-center gap-1.5 rounded-xl border bg-white dark:bg-[#232830] hover:bg-[#F0EEE9] dark:hover:bg-[#2C333D] active:scale-[0.98] text-[#1C242B] dark:text-neutral-200 text-xs sm:text-sm font-medium transition-colors"
            >
              {dark ? (
                <>
                  <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={1.75} stroke="currentColor" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z" />
                  </svg>
                  <span className="hidden sm:inline">Terang</span>
                </>
              ) : (
                <>
                  <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={1.75} stroke="currentColor" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z" />
                  </svg>
                  <span className="hidden sm:inline">Gelap</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {showIOSGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-4"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border bg-white dark:bg-[#1C2026] p-5 space-y-4 shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <h2 id="ios-install-title" className="text-base font-bold text-[#1C242B] dark:text-neutral-100">
                Pasang QRIS Dinamis di iPhone / iPad
              </h2>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Tutup panduan instalasi"
                className="min-h-[44px] min-w-[44px] -mt-2 -mr-2 inline-flex items-center justify-center rounded-lg text-[#4B5563] dark:text-neutral-400 hover:bg-[#F0EEE9] dark:hover:bg-[#232830]"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <ol className="list-decimal list-inside space-y-2.5 text-sm leading-relaxed text-[#1C242B] dark:text-neutral-200">
              <li>Buka halaman ini di Safari, lalu ketuk tombol Bagikan (Share) di bagian bawah layar.</li>
              <li>Gulir ke bawah dan pilih <strong>Tambahkan ke Layar Utama</strong>.</li>
              <li>Ketuk <strong>Tambah</strong> agar aplikasi bisa dibuka kapan saja dari layar utama.</li>
            </ol>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full min-h-[48px] rounded-xl bg-[#1E4D6B] hover:bg-[#163B52] dark:bg-[#286287] dark:hover:bg-[#3175A0] text-white text-base font-semibold transition-colors"
            >
              Saya Mengerti
            </button>
          </div>
        </div>
      )}
    </>
  );
}
