import { Suspense, lazy, useState, useCallback, useEffect, useMemo, useRef } from "react";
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
import { useModalDialog } from "./hooks/useModalDialog";
import { Header, type BeforeInstallPromptEvent } from "./components/Header";
import { QRISPosterCard } from "./components/QRISPosterCard";

const SavedQRISList = lazy(() =>
  import("./components/SavedQRISList").then((m) => ({ default: m.SavedQRISList }))
);
const QRISInput = lazy(() =>
  import("./components/QRISInput").then((m) => ({ default: m.QRISInput }))
);
const ConvertForm = lazy(() =>
  import("./components/ConvertForm").then((m) => ({ default: m.ConvertForm }))
);

function buildConvertedQRIS(
  rawQris: string,
  amountVal: string,
  feeTypeVal: FeeType,
  feeValueStr: string,
  merchantNameVal: string
): string {
  const numericAmount = amountVal.trim() === "" ? 0 : Number(amountVal.replace(/\D/g, "")) || 0;
  const numericFee = parseFloat(feeValueStr) || 0;
  const options: ConvertOptions = {
    amount: numericAmount,
    merchantName: merchantNameVal.trim() || undefined,
  };
  if (feeTypeVal !== "none" && Number.isFinite(numericFee) && numericFee > 0) {
    options.fee = { type: feeTypeVal, value: numericFee };
  }
  return convertQRIS(rawQris.trim(), options);
}

interface InitialState {
  savedItems: SavedQRIS[];
  storageError: string | null;
  activeId: string | null;
  qrisString: string;
  parsed: QRISData | null;
  activeMerchantName: string;
  feeType: FeeType;
  feeValue: string;
  result: string;
}

function loadInitialAppState(): InitialState {
  const loaded = loadSavedQRIS();
  const savedActiveId = loadActiveQRISId();
  const initial =
    loaded.items.find((item) => item.id === savedActiveId) ?? loaded.items[0] ?? null;

  if (!initial) {
    return {
      savedItems: loaded.items,
      storageError: loaded.error ?? null,
      activeId: null,
      qrisString: "",
      parsed: null,
      activeMerchantName: "",
      feeType: "none",
      feeValue: "",
      result: "",
    };
  }

  const trimmed = initial.qrisString.trim();
  try {
    const data = parseQRIS(trimmed);
    const merchant = initial.defaultMerchantName || initial.merchantName || data.merchantName;
    let converted = trimmed;
    try {
      converted = buildConvertedQRIS(
        trimmed,
        "0",
        initial.defaultFeeType,
        initial.defaultFeeValue,
        merchant
      );
    } catch {
      converted = trimmed;
    }

    return {
      savedItems: loaded.items,
      storageError: loaded.error ?? null,
      activeId: initial.id,
      qrisString: trimmed,
      parsed: data,
      activeMerchantName: merchant,
      feeType: initial.defaultFeeType,
      feeValue: initial.defaultFeeValue,
      result: converted,
    };
  } catch {
    return {
      savedItems: loaded.items,
      storageError: loaded.error ?? null,
      activeId: initial.id,
      qrisString: trimmed,
      parsed: null,
      activeMerchantName: "",
      feeType: "none",
      feeValue: "",
      result: "",
    };
  }
}

export default function App() {
  const initialState = useMemo(() => loadInitialAppState(), []);
  const { dark, toggle: toggleTheme } = useTheme();
  const isDesktop = useIsDesktop();
  const desktopPriceInputRef = useRef<HTMLInputElement>(null);

  const [savedItems, setSavedItems] = useState<SavedQRIS[]>(initialState.savedItems);
  const [activeId, setActiveId] = useState<string | null>(initialState.activeId);
  const [storageError, setStorageError] = useState<string | null>(initialState.storageError);
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [usingWithoutSaving, setUsingWithoutSaving] = useState(false);

  const [qrisString, setQrisString] = useState(initialState.qrisString);
  const [parsed, setParsed] = useState<QRISData | null>(initialState.parsed);
  const [activeMerchantName, setActiveMerchantName] = useState(initialState.activeMerchantName);
  const [errors, setErrors] = useState<string[]>([]);
  const [result, setResult] = useState(initialState.result);

  const [amount, setAmount] = useState("0");
  const [feeType, setFeeType] = useState<FeeType>(initialState.feeType);
  const [feeValue, setFeeValue] = useState(initialState.feeValue);

  const [priceModalOpen, setPriceModalOpen] = useState(false);
  const [storeModalOpen, setStoreModalOpen] = useState(false);
  const priceDialogRef = useRef<HTMLDivElement>(null);
  const storeDialogRef = useRef<HTMLDivElement>(null);

  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  const activateQRIS = useCallback(
    (
      rawValue: string,
      preferredMerchantName?: string,
      defaultFeeType: FeeType = "none",
      defaultFeeValue = ""
    ) => {
      const trimmed = rawValue.trim();
      setQrisString(trimmed);
      setErrors([]);
      setParsed(null);
      setResult("");

      if (!trimmed) {
        setActiveMerchantName("");
        setAmount("0");
        setFeeType("none");
        setFeeValue("");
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
        const merchant = preferredMerchantName || data.merchantName;
        setParsed(data);
        setActiveMerchantName(merchant);
        setAmount("0");
        setFeeType(defaultFeeType);
        setFeeValue(defaultFeeValue);
        try {
          setResult(buildConvertedQRIS(trimmed, "0", defaultFeeType, defaultFeeValue, merchant));
        } catch {
          setResult(trimmed);
        }
        return data;
      } catch {
        setErrors(["Data QRIS ini tidak bisa dibaca. Coba foto atau kode QRIS lain."]);
        setActiveMerchantName("");
        return null;
      }
    },
    []
  );

  useEffect(() => {
    const checkStandalone = () =>
      window.matchMedia("(display-mode: standalone)").matches ||
      window.matchMedia("(display-mode: minimal-ui)").matches ||
      window.matchMedia("(display-mode: window-controls-overlay)").matches ||
      (window.navigator as { standalone?: boolean }).standalone === true;

    let markedInstalled = false;
    try {
      markedInstalled = localStorage.getItem("qris_pwa_installed") === "1";
    } catch {
      // Ignore storage read errors.
    }

    setIsStandalone(checkStandalone() || markedInstalled);

    const navWithRelated = window.navigator as Navigator & {
      getInstalledRelatedApps?: () => Promise<unknown[]>;
    };
    if (typeof navWithRelated.getInstalledRelatedApps === "function") {
      navWithRelated
        .getInstalledRelatedApps()
        .then((apps) => {
          if (Array.isArray(apps) && apps.length > 0) {
            setIsStandalone(true);
            try {
              localStorage.setItem("qris_pwa_installed", "1");
            } catch {
              // Ignore storage write errors.
            }
          }
        })
        .catch(() => {});
    }

    const ua = window.navigator.userAgent;
    setIsIOS(/iPad|iPhone|iPod/.test(ua));

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      try {
        localStorage.removeItem("qris_pwa_installed");
      } catch {
        // Ignore storage errors.
      }
      setIsStandalone(checkStandalone());
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const handleInstalled = () => {
      setInstallPrompt(null);
      setIsStandalone(true);
      try {
        localStorage.setItem("qris_pwa_installed", "1");
      } catch {
        // Ignore storage write errors.
      }
    };

    const standaloneMq = window.matchMedia("(display-mode: standalone)");
    const handleDisplayModeChange = () => {
      if (checkStandalone()) setIsStandalone(true);
    };

    standaloneMq.addEventListener("change", handleDisplayModeChange);
    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleInstalled);
    return () => {
      standaloneMq.removeEventListener("change", handleDisplayModeChange);
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  useModalDialog(!isDesktop && priceModalOpen && Boolean(parsed), () => setPriceModalOpen(false), priceDialogRef);
  useModalDialog(storeModalOpen, () => setStoreModalOpen(false), storeDialogRef);

  const handleTriggerInstall = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === "accepted") {
      setInstallPrompt(null);
      setIsStandalone(true);
      try {
        localStorage.setItem("qris_pwa_installed", "1");
      } catch {
        // Ignore storage write errors.
      }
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
      setUsingWithoutSaving(false);
      const data = activateQRIS(
        value,
        matched ? matched.defaultMerchantName || matched.merchantName : undefined,
        matched?.defaultFeeType ?? "none",
        matched?.defaultFeeValue ?? ""
      );
      if (data) {
        const nextId = matched?.id ?? null;
        setActiveId(nextId);
        persistActiveQRISId(nextId);
        if (matched) {
          setIsAddingNew(false);
        }
      } else if (!value.trim()) {
        setActiveId(null);
        persistActiveQRISId(null);
      }
    },
    [activateQRIS, savedItems]
  );

  const handleResetInput = useCallback(() => {
    setQrisString("");
    setParsed(null);
    setActiveMerchantName("");
    setErrors([]);
    setResult("");
    setAmount("0");
    setFeeType("none");
    setFeeValue("");
    setUsingWithoutSaving(false);
    setActiveId(null);
    persistActiveQRISId(null);
  }, []);

  const handleSelectSaved = useCallback(
    (item: SavedQRIS) => {
      setIsAddingNew(false);
      setUsingWithoutSaving(false);
      setActiveId(item.id);
      persistActiveQRISId(item.id);
      activateQRIS(
        item.qrisString,
        item.defaultMerchantName || item.merchantName,
        item.defaultFeeType,
        item.defaultFeeValue
      );
    },
    [activateQRIS]
  );

  const handleStartAddNew = useCallback(() => {
    setStoreModalOpen(false);
    setPriceModalOpen(false);
    setIsAddingNew(true);
    handleResetInput();
  }, [handleResetInput]);

  const handleCancelAddNew = useCallback(() => {
    setIsAddingNew(false);
    const fallback = savedItems[0] ?? null;
    if (fallback) {
      handleSelectSaved(fallback);
    }
  }, [savedItems, handleSelectSaved]);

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

      const resolvedMerchant = customMerchant || parsed.merchantName;
      setStorageError(null);
      setSavedItems(nextItems);
      setActiveId(targetId);
      setActiveMerchantName(resolvedMerchant);
      setIsAddingNew(false);
      setUsingWithoutSaving(false);
      persistActiveQRISId(targetId);

      try {
        setResult(buildConvertedQRIS(trimmed, amount, feeType, feeValue, resolvedMerchant));
      } catch {
        setResult(trimmed);
      }
    },
    [parsed, qrisString, savedItems, amount, feeType, feeValue]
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
      if (id === activeId && qrisString) {
        setActiveMerchantName(newMerchantName);
        try {
          setResult(buildConvertedQRIS(qrisString, amount, feeType, feeValue, newMerchantName));
        } catch {
          // Keep existing QR if merchant update failed.
        }
      }
    },
    [activeId, savedItems, qrisString, amount, feeType, feeValue]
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
          handleSelectSaved(nextActive);
        } else {
          handleResetInput();
          setStoreModalOpen(false);
        }
      }
    },
    [savedItems, activeId, handleSelectSaved, handleResetInput]
  );

  const handleSaveFeeDefault = useCallback(
    (nextFeeType: FeeType, nextFeeValue: string) => {
      if (!activeId) return;
      const nextItems = savedItems.map((item) =>
        item.id === activeId
          ? {
              ...item,
              defaultFeeType: nextFeeType,
              defaultFeeValue: nextFeeType === "none" ? "" : nextFeeValue,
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
    (options: ConvertOptions): string | null => {
      if (!qrisString.trim()) return "Data QRIS belum tersedia.";
      try {
        const converted = convertQRIS(qrisString.trim(), options);
        setErrors([]);
        setResult(converted);
        setPriceModalOpen(false);
        return null;
      } catch (err) {
        return err instanceof Error ? err.message : "Gagal membuat kartu QRIS.";
      }
    },
    [qrisString]
  );

  const handleResetPrice = useCallback(() => {
    if (!qrisString.trim()) return;
    setAmount("0");
    setFeeType("none");
    setFeeValue("");
    try {
      setResult(buildConvertedQRIS(qrisString, "0", "none", "", activeMerchantName));
    } catch {
      setResult(qrisString);
    }
  }, [qrisString, activeMerchantName]);

  const handleOpenPriceEditor = useCallback(() => {
    if (isDesktop) {
      desktopPriceInputRef.current?.focus();
      desktopPriceInputRef.current?.select();
    } else {
      setPriceModalOpen(true);
    }
  }, [isDesktop]);

  const showSetupView =
    !parsed || isAddingNew || (!isSavedAlready && !usingWithoutSaving);

  const hasCustomPriceOrFee = useMemo(() => {
    const numAmount = amount.trim() === "" ? 0 : Number(amount.replace(/\D/g, "")) || 0;
    const numFee = parseFloat(feeValue) || 0;
    return numAmount > 0 || (feeType !== "none" && numFee > 0);
  }, [amount, feeType, feeValue]);

  return (
    <div className="min-h-full flex flex-col">
      <Header
        dark={dark}
        onToggleTheme={toggleTheme}
        canInstall={installPrompt !== null}
        isStandalone={isStandalone}
        isIOS={isIOS}
        onTriggerInstall={handleTriggerInstall}
        hasActiveQRIS={Boolean(parsed && result && !showSetupView)}
        savedCount={savedItems.length}
        onOpenStoreManager={() => setStoreModalOpen(true)}
      />

      <main className="flex-1 w-full bg-[#FCFDFE] dark:bg-[#181E26] flex flex-col">
        <div className="w-full max-w-4xl mx-auto flex-1 flex flex-col sm:px-6 sm:py-6 sm:justify-center">
        {showSetupView ? (
          <div className="my-auto w-full px-4 py-6 sm:px-0 sm:py-0">
            <Suspense
              fallback={
                <div className="w-full max-w-[388px] mx-auto rounded-2xl border border-[#CBD5E1] dark:border-[#64748B] bg-white dark:bg-[#1A2028] p-6 text-center text-sm text-[#475569] dark:text-[#CBD5E1]">
                  Memuat...
                </div>
              }
            >
              <QRISInput
                value={qrisString}
                parsed={parsed}
                activeMerchantName={activeMerchantName}
                errors={errors}
                isSavedAlready={isSavedAlready}
                canCancelAdd={isAddingNew && savedItems.length > 0}
                onCancelAdd={handleCancelAddNew}
                onChange={handleQRISInput}
                onMerchantNameChange={setActiveMerchantName}
                onReset={handleResetInput}
                onSaveLocal={handleSaveLocal}
                onUseWithoutSaving={() => setUsingWithoutSaving(true)}
              />
            </Suspense>
          </div>
        ) : (
          <div className="w-full flex-1 sm:flex-none flex flex-col lg:grid lg:grid-cols-[minmax(0,380px)_minmax(0,400px)] justify-center items-stretch lg:items-center gap-8 lg:gap-10">
            {isDesktop && parsed && (
              <div className="min-w-0">
                <Suspense fallback={null}>
                  <ConvertForm
                    parsed={parsed}
                    activeSaved={activeSaved}
                    activeMerchantName={activeMerchantName}
                    amount={amount}
                    feeType={feeType}
                    feeValue={feeValue}
                    onAmountChange={setAmount}
                    onFeeTypeChange={setFeeType}
                    onFeeValueChange={setFeeValue}
                    onConvert={handleConvert}
                    onSaveFeeDefault={handleSaveFeeDefault}
                    inputRef={desktopPriceInputRef}
                  />
                </Suspense>
              </div>
            )}

            <div className="min-w-0 w-full flex-1 sm:flex-none flex flex-col">
              <QRISPosterCard
                qrisString={result}
                showPriceButton={!isDesktop}
                onOpenPriceEditor={handleOpenPriceEditor}
                onResetPrice={handleResetPrice}
                hasCustomPriceOrFee={hasCustomPriceOrFee}
                isSavedAlready={isSavedAlready}
                onSaveTemporaryQRIS={() => setUsingWithoutSaving(false)}
              />
            </div>
          </div>
        )}
        </div>
      </main>

      {!isDesktop && priceModalOpen && parsed && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="price-form-heading"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4"
          onClick={() => setPriceModalOpen(false)}
        >
          <div
            ref={priceDialogRef}
            className="w-full max-w-md sm:max-w-[390px] max-h-[90%] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <Suspense fallback={null}>
              <ConvertForm
                parsed={parsed}
                activeSaved={activeSaved}
                activeMerchantName={activeMerchantName}
                amount={amount}
                feeType={feeType}
                feeValue={feeValue}
                onAmountChange={setAmount}
                onFeeTypeChange={setFeeType}
                onFeeValueChange={setFeeValue}
                onConvert={handleConvert}
                onSaveFeeDefault={handleSaveFeeDefault}
                isModal
                onCloseModal={() => setPriceModalOpen(false)}
              />
            </Suspense>
          </div>
        </div>
      )}

      {storeModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="saved-qris-heading"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4"
          onClick={() => setStoreModalOpen(false)}
        >
          <div
            ref={storeDialogRef}
            className="w-full max-w-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <Suspense fallback={null}>
              <SavedQRISList
                items={savedItems}
                activeId={activeId}
                storageError={storageError}
                onSelect={handleSelectSaved}
                onStartAddNew={handleStartAddNew}
                onUpdateProfile={handleUpdateProfile}
                onDelete={handleDeleteSaved}
                onClose={() => setStoreModalOpen(false)}
              />
            </Suspense>
          </div>
        </div>
      )}
    </div>
  );
}
