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
      <header className="sticky top-0 z-40 border-b bg-white/95 dark:bg-neutral-950/95 backdrop-blur-sm">
        <div className="max-w-5xl mx-auto px-3 sm:px-6 h-12 sm:h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              aria-hidden="true"
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-qris-red text-white text-[11px] font-extrabold tracking-tight"
            >
              QR
            </span>
            <div className="min-w-0">
              <span className="block text-sm sm:text-base font-bold tracking-tight text-neutral-900 dark:text-neutral-100 truncate">
                QRIS Dinamis
              </span>
            </div>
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
                className="min-h-[44px] px-3 py-2 rounded-lg border border-qris-red text-qris-red-dark dark:border-red-500 dark:text-red-400 hover:bg-qris-red-soft dark:hover:bg-red-950/40 active:scale-[0.98] text-xs sm:text-sm font-semibold transition-colors"
              >
                Pasang di HP
              </button>
            )}

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={dark ? "Aktifkan mode terang" : "Aktifkan mode gelap"}
              aria-pressed={dark}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg border bg-white dark:bg-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 active:scale-[0.98] text-neutral-700 dark:text-neutral-200 transition-colors"
            >
              {dark ? (
                <svg
                  className="w-5 h-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={1.75}
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z"
                  />
                </svg>
              ) : (
                <svg
                  className="w-5 h-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={1.75}
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z"
                  />
                </svg>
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
            className="w-full max-w-md rounded-xl border bg-white dark:bg-neutral-900 p-5 space-y-4 shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <h2 id="ios-install-title" className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                Pasang QRIS Dinamis di iPhone / iPad
              </h2>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Tutup panduan instalasi"
                className="min-h-[44px] min-w-[44px] -mt-2 -mr-2 inline-flex items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <ol className="list-decimal list-inside space-y-2 text-sm text-neutral-700 dark:text-neutral-300">
              <li>Buka halaman ini di Safari, lalu ketuk tombol Bagikan (Share) di bilah bawah.</li>
              <li>Gulir ke bawah dan pilih <strong>Tambahkan ke Layar Utama</strong> (Add to Home Screen).</li>
              <li>Ketuk <strong>Tambah</strong> agar aplikasi bisa dibuka langsung dan dipakai offline.</li>
            </ol>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full min-h-[44px] rounded-lg bg-qris-red hover:bg-qris-red-dark text-white text-sm font-semibold transition-colors"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </>
  );
}
