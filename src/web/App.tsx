import { useState, useCallback, useEffect, useMemo } from "react";
import {
  parseQRIS,
  convertQRIS,
  validateQRIS,
  loadSavedQRIS,
  persistSavedQRIS,
  loadActiveQRISId,
  persistActiveQRISId,
  createSavedQRISId,
} from "@core/index";
import type { ConvertOptions, FeeType, QRISData, SavedQRIS } from "@core/types";
import { useTheme } from "./hooks/useTheme";
import { useIsDesktop } from "./hooks/useIsDesktop";
import { Header, type BeforeInstallPromptEvent } from "./components/Header";
import { SavedQRISList } from "./components/SavedQRISList";
import { QRISInput } from "./components/QRISInput";
import { ConvertForm } from "./components/ConvertForm";
import { QRISPosterCard } from "./components/QRISPosterCard";
import { Footer } from "./components/Footer";

export default function App() {
  const { dark, toggle: toggleTheme } = useTheme();
  const isDesktop = useIsDesktop();

  const [savedItems, setSavedItems] = useState<SavedQRIS[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [isAddingNew, setIsAddingNew] = useState(false);

  const [qrisString, setQrisString] = useState("");
  const [parsed, setParsed] = useState<QRISData | null>(null);
  const [activeMerchantName, setActiveMerchantName] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [result, setResult] = useState("");
  const [mobilePreviewOpen, setMobilePreviewOpen] = useState(false);

  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  const applyValidQRIS = useCallback((rawValue: string, preferredMerchantName?: string) => {
    const trimmed = rawValue.trim();
    setQrisString(trimmed);
    setResult("");
    setMobilePreviewOpen(false);
    setErrors([]);
    setParsed(null);

    if (!trimmed) {
      setActiveMerchantName("");
      return null;
    }

    const validation = validateQRIS(trimmed);
    if (!validation.valid) {
      setErrors(validation.errors);
      setActiveMerchantName("");
      return null;
    }

    try {
      const data = parseQRIS(trimmed);
      setParsed(data);
      setActiveMerchantName(preferredMerchantName || data.merchantName);
      return data;
    } catch {
      setErrors(["Data QRIS ini tidak bisa dibaca. Coba foto atau kode QRIS lain."]);
      setActiveMerchantName("");
      return null;
    }
  }, []);

  useEffect(() => {
    const loaded = loadSavedQRIS();
    setSavedItems(loaded.items);
    if (loaded.error) setStorageError(loaded.error);

    const savedActiveId = loadActiveQRISId();
    const initial =
      loaded.items.find((item) => item.id === savedActiveId) ?? loaded.items[0] ?? null;

    if (initial) {
      setActiveId(initial.id);
      applyValidQRIS(initial.qrisString, initial.defaultMerchantName || initial.merchantName);
    }
  }, [applyValidQRIS]);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as { standalone?: boolean }).standalone === true;
    setIsStandalone(standalone);

    const ua = window.navigator.userAgent;
    setIsIOS(/iPad|iPhone|iPod/.test(ua));

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const handleInstalled = () => {
      setInstallPrompt(null);
      setIsStandalone(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  const showMobileFullscreen = !isDesktop && mobilePreviewOpen && Boolean(result);

  useEffect(() => {
    if (!showMobileFullscreen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobilePreviewOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [showMobileFullscreen]);

  const handleTriggerInstall = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === "accepted") {
      setInstallPrompt(null);
    }
  };

  const activeSaved = useMemo(
    () => savedItems.find((item) => item.id === activeId) ?? null,
    [savedItems, activeId]
  );

  const isSavedAlready = useMemo(() => {
    const trimmed = qrisString.trim();
    if (!trimmed) return false;
    return savedItems.some((item) => item.qrisString === trimmed);
  }, [qrisString, savedItems]);

  const handleQRISInput = useCallback(
    (value: string) => {
      const matched = savedItems.find((item) => item.qrisString === value.trim());
      const data = applyValidQRIS(
        value,
        matched ? matched.defaultMerchantName || matched.merchantName : undefined
      );
      if (data) {
        const nextId = matched?.id ?? null;
        setActiveId(nextId);
        persistActiveQRISId(nextId);
        setIsAddingNew(false);
      } else if (!value.trim()) {
        setActiveId(null);
        persistActiveQRISId(null);
      }
    },
    [applyValidQRIS, savedItems]
  );

  const handleResetInput = useCallback(() => {
    setQrisString("");
    setParsed(null);
    setActiveMerchantName("");
    setErrors([]);
    setResult("");
    setMobilePreviewOpen(false);
    setActiveId(null);
    persistActiveQRISId(null);
  }, []);

  const handleSelectSaved = useCallback(
    (item: SavedQRIS) => {
      setIsAddingNew(false);
      setActiveId(item.id);
      persistActiveQRISId(item.id);
      applyValidQRIS(item.qrisString, item.defaultMerchantName || item.merchantName);
    },
    [applyValidQRIS]
  );

  const handleStartAddNew = useCallback(() => {
    setIsAddingNew(true);
    handleResetInput();
  }, [handleResetInput]);

  const handleSaveLocal = useCallback(
    (label: string, merchantName: string) => {
      if (!parsed || !qrisString.trim()) return;
      const trimmed = qrisString.trim();
      const now = Date.now();
      const customMerchant =
        merchantName && merchantName !== parsed.merchantName ? merchantName : undefined;

      const existing = savedItems.find((item) => item.qrisString === trimmed);
      let nextItems: SavedQRIS[];
      let targetId: string;

      if (existing) {
        targetId = existing.id;
        nextItems = savedItems.map((item) =>
          item.id === existing.id
            ? { ...item, label, defaultMerchantName: customMerchant, updatedAt: now }
            : item
        );
      } else {
        targetId = createSavedQRISId();
        const newItem: SavedQRIS = {
          id: targetId,
          label,
          qrisString: trimmed,
          merchantName: parsed.merchantName,
          merchantCity: parsed.merchantCity,
          nmid: parsed.nmid,
          defaultMerchantName: customMerchant,
          defaultFeeType: "none",
          defaultFeeValue: "",
          createdAt: now,
          updatedAt: now,
        };
        nextItems = [newItem, ...savedItems];
      }

      const persisted = persistSavedQRIS(nextItems);
      if (!persisted.ok) {
        setStorageError(persisted.error ?? "Gagal menyimpan ke HP.");
        return;
      }

      setStorageError(null);
      setSavedItems(nextItems);
      setActiveId(targetId);
      setActiveMerchantName(customMerchant || parsed.merchantName);
      setIsAddingNew(false);
      persistActiveQRISId(targetId);
    },
    [parsed, qrisString, savedItems]
  );

  const handleUpdateProfile = useCallback(
    (id: string, newLabel: string, newMerchantName: string) => {
      const nextItems = savedItems.map((item) =>
        item.id === id
          ? {
              ...item,
              label: newLabel,
              defaultMerchantName:
                newMerchantName && newMerchantName !== item.merchantName
                  ? newMerchantName
                  : undefined,
              updatedAt: Date.now(),
            }
          : item
      );
      const persisted = persistSavedQRIS(nextItems);
      if (!persisted.ok) {
        setStorageError(persisted.error ?? "Gagal memperbarui profil QRIS.");
        return;
      }
      setStorageError(null);
      setSavedItems(nextItems);
      if (id === activeId) {
        setActiveMerchantName(newMerchantName);
        setResult("");
        setMobilePreviewOpen(false);
      }
    },
    [activeId, savedItems]
  );

  const handleDeleteSaved = useCallback(
    (id: string) => {
      const nextItems = savedItems.filter((item) => item.id !== id);
      const persisted = persistSavedQRIS(nextItems);
      if (!persisted.ok) {
        setStorageError(persisted.error ?? "Gagal menghapus QRIS.");
        return;
      }
      setStorageError(null);
      setSavedItems(nextItems);

      if (activeId === id) {
        const nextActive = nextItems[0] ?? null;
        if (nextActive) {
          setActiveId(nextActive.id);
          persistActiveQRISId(nextActive.id);
          applyValidQRIS(
            nextActive.qrisString,
            nextActive.defaultMerchantName || nextActive.merchantName
          );
        } else {
          handleResetInput();
        }
      }
    },
    [savedItems, activeId, applyValidQRIS, handleResetInput]
  );

  const handleSaveFeeDefault = useCallback(
    (feeType: FeeType, feeValue: string) => {
      if (!activeId) return;
      const nextItems = savedItems.map((item) =>
        item.id === activeId
          ? {
              ...item,
              defaultFeeType: feeType,
              defaultFeeValue: feeType === "none" ? "" : feeValue,
              updatedAt: Date.now(),
            }
          : item
      );
      const persisted = persistSavedQRIS(nextItems);
      if (!persisted.ok) {
        setStorageError(persisted.error ?? "Gagal menyimpan biaya tambahan bawaan.");
        return;
      }
      setStorageError(null);
      setSavedItems(nextItems);
    },
    [activeId, savedItems]
  );

  const handleConvert = useCallback(
    (options: ConvertOptions) => {
      if (!qrisString.trim()) return;
      try {
        const converted = convertQRIS(qrisString.trim(), options);
        setErrors([]);
        setResult(converted);
        if (!isDesktop) {
          setMobilePreviewOpen(true);
        }
      } catch (err) {
        setErrors([
          err instanceof Error ? err.message : "Gagal membuat kartu QRIS.",
        ]);
      }
    },
    [qrisString, isDesktop]
  );

  return (
    <div className="min-h-dvh flex flex-col">
      <Header
        dark={dark}
        onToggleTheme={toggleTheme}
        canInstall={installPrompt !== null}
        isStandalone={isStandalone}
        isIOS={isIOS}
        onTriggerInstall={handleTriggerInstall}
      />

      <main className="flex-1 w-full max-w-5xl mx-auto px-3 sm:px-6 py-2.5 sm:py-5">
        {/* <h1 className="page-title font-extrabold tracking-tight text-[#1C242B] dark:text-neutral-100 mb-2 sm:mb-4">
          Buat QRIS Pembayaran
        </h1> */}

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] gap-3 sm:gap-5 lg:gap-6 items-start">
          <div className="space-y-2.5 sm:space-y-4 min-w-0">
            <SavedQRISList
              items={savedItems}
              activeId={activeId}
              activeMerchantName={activeMerchantName}
              storageError={storageError}
              isAddingNew={isAddingNew}
              onSelect={handleSelectSaved}
              onStartAddNew={handleStartAddNew}
              onUpdateProfile={handleUpdateProfile}
              onDelete={handleDeleteSaved}
            />

            <QRISInput
              value={qrisString}
              parsed={parsed}
              activeMerchantName={activeMerchantName}
              errors={errors}
              isSavedAlready={isSavedAlready}
              forceOpen={isAddingNew}
              onCloseInput={() => setIsAddingNew(false)}
              onChange={handleQRISInput}
              onMerchantNameChange={setActiveMerchantName}
              onReset={handleResetInput}
              onSaveLocal={handleSaveLocal}
            />

            {parsed && (
              <ConvertForm
                parsed={parsed}
                activeSaved={activeSaved}
                activeMerchantName={activeMerchantName}
                onConvert={handleConvert}
                onSaveFeeDefault={handleSaveFeeDefault}
              />
            )}

            {!isDesktop && result && !mobilePreviewOpen && (
              <button
                type="button"
                onClick={() => setMobilePreviewOpen(true)}
                className="w-full min-h-[48px] px-4 py-2.5 rounded-xl border bg-white dark:bg-[#1C2026] hover:bg-[#F0EEE9] dark:hover:bg-[#232830] text-sm font-bold text-[#1C242B] dark:text-neutral-100 transition-colors"
              >
                Lihat Kartu QRIS Terakhir
              </button>
            )}
          </div>

          {isDesktop && (
            <div className="lg:sticky lg:top-20 min-w-0">
              <QRISPosterCard qrisString={result} />
            </div>
          )}
        </div>
      </main>

      {showMobileFullscreen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="qris-result-heading"
          className="fixed inset-0 z-50 bg-[#F7F5F0] dark:bg-[#14171A] overflow-y-auto px-4 pt-3 pb-6 safe-pb"
        >
          <QRISPosterCard
            qrisString={result}
            isFullscreen
            onCloseFullscreen={() => setMobilePreviewOpen(false)}
          />
        </div>
      )}

      <Footer />
    </div>
  );
}
