import { useRef, useState } from "react";
import { useModalDialog } from "../hooks/useModalDialog";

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
  hasActiveQRIS: boolean;
  savedCount: number;
  onOpenStoreManager: () => void;
}

export function Header({
  dark,
  onToggleTheme,
  canInstall,
  isStandalone,
  isIOS,
  onTriggerInstall,
  hasActiveQRIS,
  savedCount,
  onOpenStoreManager,
}: Props) {
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const iosDialogRef = useRef<HTMLDivElement>(null);

  useModalDialog(showIOSGuide, () => setShowIOSGuide(false), iosDialogRef);

  const showInstallButton = !isStandalone && (canInstall || isIOS);

  return (
    <>
      <header className="w-full">
        <div className="max-w-4xl mx-auto px-3 sm:px-6 pt-3 pb-1 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <img
              src="./icon.svg"
              alt=""
              width="28"
              height="28"
              className="h-7 w-7 shrink-0 rounded-lg"
            />
            <span className="text-sm sm:text-base font-bold tracking-tight text-[#141B22] dark:text-[#F1F5F9] whitespace-nowrap">
              QRIS
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {(hasActiveQRIS || savedCount > 0) && (
              <button
                type="button"
                onClick={onOpenStoreManager}
                className="min-h-[44px] px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold text-[#475569] dark:text-[#CBD5E1] hover:bg-black/5 dark:hover:bg-white/10 active:scale-[0.98] transition-colors whitespace-nowrap"
              >
                Ganti QRIS
              </button>
            )}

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
                className="min-h-[44px] px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold text-[#0E4D8A] dark:text-[#7AB8F5] hover:bg-black/5 dark:hover:bg-white/10 active:scale-[0.98] transition-colors whitespace-nowrap"
              >
                Pasang
              </button>
            )}

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={dark ? "Ganti ke tampilan terang" : "Ganti ke tampilan gelap"}
              aria-pressed={dark}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-[#475569] dark:text-[#CBD5E1] hover:bg-black/5 dark:hover:bg-white/10 active:scale-[0.98] transition-colors"
            >
              {dark ? (
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z" />
                </svg>
              ) : (
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z" />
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
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            ref={iosDialogRef}
            className="w-full max-w-md rounded-t-2xl sm:rounded-2xl bg-white dark:bg-[#1A2028] p-5 space-y-4 shadow-xl safe-pb"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-center sm:hidden -mt-2" aria-hidden="true">
              <span className="w-10 h-1 rounded-full bg-[#CBD5E1] dark:bg-[#64748B]" />
            </div>
            <div className="relative flex items-center justify-center">
              <h2 id="ios-install-title" className="text-base font-bold text-[#141B22] dark:text-[#F1F5F9]">
                Pasang Aplikasi
              </h2>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Tutup panduan instalasi"
                className="absolute right-0 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-[#475569] dark:text-[#CBD5E1] hover:bg-[#E8EDF3] dark:hover:bg-[#232B35]"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <ol className="list-decimal list-inside space-y-2 text-sm text-[#141B22] dark:text-[#CBD5E1]">
              <li>Ketuk tombol <strong>Bagikan</strong> di Safari.</li>
              <li>Pilih <strong>Tambahkan ke Layar Utama</strong>.</li>
              <li>Ketuk <strong>Tambah</strong>.</li>
            </ol>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full min-h-[48px] rounded-xl bg-[#0E4D8A] hover:bg-[#0A3B6B] dark:bg-[#1D63A8] dark:hover:bg-[#2574C2] text-white text-sm font-bold tracking-wide transition-colors"
            >
              TUTUP
            </button>
          </div>
        </div>
      )}
    </>
  );
}
