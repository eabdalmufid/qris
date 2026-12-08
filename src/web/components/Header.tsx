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
      <header className="w-full bg-white dark:bg-[#1A2028] border-b border-[#E2E8F0] dark:border-[#262F3B]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-3">
          <div className="flex items-center min-w-0">
            <svg
              viewBox="0 0 45.938003 17.413"
              width="63"
              height="24"
              role="img"
              aria-label="QRIS"
              className="h-[22px] sm:h-6 w-auto shrink-0 text-[#141B22] dark:text-[#F1F5F9]"
            >
              <defs>
                <clipPath clipPathUnits="userSpaceOnUse" id="qris-logo-clip-96">
                  <path d="M -1.2207e-4,2.4414e-4 H 959.99988 V 540.00024 H -1.2207e-4 Z" clipRule="evenodd" />
                </clipPath>
                <clipPath clipPathUnits="userSpaceOnUse" id="qris-logo-clip-106">
                  <path d="M 0,0 H 130.46 V 23.577 H 0 Z" />
                </clipPath>
              </defs>
              <g transform="translate(-31.991243,-118.40059)" fill="currentColor">
                <g transform="matrix(0.7313755,0,0,-0.7313755,-550.54458,504.98281)">
                  <g clipPath="url(#qris-logo-clip-96)">
                    <g transform="matrix(2.1033,-7.54e-7,-7.54e-7,0.375,795.24,502.8)">
                      <g transform="scale(0.55189,3.0538)">
                        <g clipPath="url(#qris-logo-clip-106)">
                          <path d="M 18.813,19.108 H 32.767 V 10.622 H 26.913 L 32.767,5.1912 H 27.794 L 22.053,10.622 V 5.1912 h -3.24 v 8.6268 h 10.231 v 2.065 H 18.813 Z" fillRule="nonzero" />
                          <path d="m 34.216,5.1912 h 3.4103 v 13.945 H 34.216 Z" fillRule="nonzero" />
                          <path d="M 6.9058,8.5572 V 19.108 H 4.2344 c -0.4831,0 -0.8526,-0.368 -0.8526,-0.82 0,-2.49 -0.0284,-9.8157 -0.0284,-12.2482 0,-0.4526 0.3695,-0.8486 0.8242,-0.8486 1.8472,0 7.1614,0 7.9284,0 v 3.366 z" fillRule="nonzero" />
                          <path d="m 13.868,1.712 c 0.313,0 2.7,0 3.496,0 0,0 0,6.8735 0,6.9866 -1.137,0 -2.33,0 -3.496,0 0,-2.3194 0,-4.6388 0,-6.9866 z" fillRule="nonzero" />
                          <path d="m 8.6109,19.108 c 0,-0.057 0,-3.479 0,-3.479 1.5631,0 3.5521,0 5.2571,0 0,-2.405 0,-5.205 0,-5.205 0.796,0 3.183,0 3.496,0 v 7.835 c 0,0.453 -0.37,0.821 -0.824,0.849 -1.705,0 -5.741,0 -7.9291,0 z" fillRule="nonzero" />
                          <path d="m 8.6109,13.932 c 0,-1.16 0,-2.32 0,-3.536 0.2842,0 0.5968,0 0.881,0 0.7961,0 1.7901,0 2.5861,0 0,0 0,3.479 0,3.536 -1.137,0 -2.3019,0 -3.4671,0 z m 2.4441,-2.461 v 0 c -0.341,0 -0.739,0 -1.052,0 -0.1132,0 -0.2269,0 -0.369,0 0,0.481 0,0.933 0,1.414 0.483,0 0.938,0 1.421,0 0,-0.028 0,-1.414 0,-1.414 z" fillRule="nonzero" />
                          <path d="M 54.365,8.6986 V 3.494 c 0,-0.4525 -0.398,-0.8203 -0.852,-0.8203 H 48.284 V 1.8252 h 6.081 0.029 c 0.426,0 0.795,0.3677 0.795,0.8203 v 0.0282 6.0249 z" fillRule="nonzero" />
                          <path d="m 1.9325,15.657 v 5.205 c 0,0.452 0.341,0.792 0.7957,0.792 h 5.2291 c 0.0284,0 0.0284,0.028 0.0284,0.028 v 0.792 c 0,0 0,0.028 -0.0284,0.028 H 1.9325 c -0.4831,0 -0.8526,-0.368 -0.8526,-0.848 v -5.997 c 0,-0.028 0.0284,-0.028 0.0284,-0.028 h 0.7958 c 0,0 0.0284,0 0.0284,0.028 z" fillRule="nonzero" />
                          <path d="m 52.887,15.657 v 3.451 H 39.104 v -5.176 -3.48 h 9.18 V 8.7269 h -9.18 V 5.2478 h 13.783 v 8.6552 h -9.179 v 1.754 z" fillRule="nonzero" />
                        </g>
                      </g>
                    </g>
                  </g>
                </g>
              </g>
            </svg>
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            {(hasActiveQRIS || savedCount > 0) && (
              <button
                type="button"
                onClick={onOpenStoreManager}
                className="min-h-[44px] inline-flex items-center justify-center group active:scale-[0.98]"
              >
                <span className="h-9 px-3 sm:px-3.5 rounded-xl border border-[#808E9F] dark:border-[#64748B] bg-[#F8FAFC] dark:bg-[#232B35] group-hover:bg-[#E8EDF3] dark:group-hover:bg-[#2C3643] text-xs sm:text-sm font-semibold text-[#141B22] dark:text-[#F1F5F9] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap">
                  <span>Ganti QRIS</span>
                  <svg className="w-3.5 h-3.5 text-[#475569] dark:text-[#CBD5E1]" fill="none" viewBox="0 0 24 24" strokeWidth={2.25} stroke="currentColor" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                  </svg>
                </span>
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
                aria-label="Pasang aplikasi"
                title="Pasang aplikasi"
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center group active:scale-[0.98]"
              >
                <span className="h-9 min-w-[36px] px-2 sm:px-2.5 rounded-xl group-hover:bg-[#E8EDF3] dark:group-hover:bg-[#232B35] text-xs sm:text-sm font-semibold text-[#475569] dark:text-[#CBD5E1] group-hover:text-[#0E4D8A] dark:group-hover:text-[#BAE0F5] inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap">
                  <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M12 3v12m0 0l4.5-4.5M12 15l-4.5-4.5" />
                  </svg>
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={dark ? "Ganti ke tampilan terang" : "Ganti ke tampilan gelap"}
              aria-pressed={dark}
              className="min-h-[44px] min-w-[44px] -mr-1.5 inline-flex items-center justify-center group active:scale-[0.98]"
            >
              <span className="w-9 h-9 rounded-xl inline-flex items-center justify-center text-[#475569] dark:text-[#CBD5E1] group-hover:bg-[#E8EDF3] dark:group-hover:bg-[#232B35] transition-colors">
                {dark ? (
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z" />
                  </svg>
                ) : (
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z" />
                  </svg>
                )}
              </span>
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
