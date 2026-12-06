import { useState } from "react";
import { formatRupiah, validateMerchantName } from "@core/index";
import type { SavedQRIS } from "@core/types";

interface Props {
  items: SavedQRIS[];
  activeId: string | null;
  activeMerchantName: string;
  storageError: string | null;
  isAddingNew: boolean;
  onSelect: (item: SavedQRIS) => void;
  onStartAddNew: () => void;
  onUpdateProfile: (id: string, newLabel: string, newMerchantName: string) => void;
  onDelete: (id: string) => void;
}

function formatDefaultFeeSummary(item: SavedQRIS): string {
  const num = Number(item.defaultFeeValue);
  if (item.defaultFeeType === "fixed" && num > 0) {
    return `Biaya tambahan +${formatRupiah(num)}`;
  }
  if (item.defaultFeeType === "percentage" && num > 0) {
    return `Biaya tambahan +${num}%`;
  }
  return "Tanpa biaya tambahan";
}

export function SavedQRISList({
  items,
  activeId,
  activeMerchantName,
  storageError,
  isAddingNew,
  onSelect,
  onStartAddNew,
  onUpdateProfile,
  onDelete,
}: Props) {
  const [expandedList, setExpandedList] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState("");
  const [editMerchant, setEditMerchant] = useState("");
  const [editError, setEditError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const activeItem = items.find((item) => item.id === activeId) ?? null;

  if (items.length === 0 && !storageError) {
    return null;
  }

  const startEdit = (item: SavedQRIS) => {
    setConfirmDeleteId(null);
    setExpandedList(true);
    setEditingId(item.id);
    setEditLabel(item.label);
    setEditMerchant(item.defaultMerchantName || item.merchantName);
    setEditError(null);
  };

  const submitEdit = (item: SavedQRIS) => {
    const trimmedLabel = editLabel.trim() || item.label;
    const trimmedMerchant = editMerchant.trim();
    const merchantErr = validateMerchantName(trimmedMerchant);
    if (merchantErr) {
      setEditError(merchantErr);
      return;
    }
    onUpdateProfile(item.id, trimmedLabel, trimmedMerchant);
    setEditingId(null);
    setEditError(null);
  };

  return (
    <section
      aria-labelledby="saved-qris-heading"
      className="rounded-2xl border bg-white dark:bg-[#1C2026] overflow-hidden"
    >
      <div className="px-3 py-2.5 sm:px-4 sm:py-3 flex items-center justify-between gap-2 bg-[#F0EEE9] dark:bg-[#232830]">
        <div className="min-w-0">
          {activeItem && !expandedList && !isAddingNew ? (
            <>
              <h2 id="saved-qris-heading" className="sr-only">
                QRIS yang Dipakai Sekarang
              </h2>
              <p className="text-sm sm:text-base font-bold text-[#1C242B] dark:text-neutral-100 truncate">
                {activeItem.label}
              </p>
              <p className="text-xs sm:text-sm text-[#4B5563] dark:text-neutral-400 truncate">
                Kartu: {activeMerchantName || activeItem.merchantName}
              </p>
            </>
          ) : (
            <>
              <h2
                id="saved-qris-heading"
                className="text-sm font-bold text-[#1C242B] dark:text-neutral-100"
              >
                QRIS Tersimpan ({items.length})
              </h2>
              <p className="text-xs sm:text-sm text-[#4B5563] dark:text-neutral-400 truncate">
                Pilih atau ubah nama kartu.
              </p>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {items.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setExpandedList((prev) => !prev);
                setEditingId(null);
              }}
              aria-expanded={expandedList}
              className="min-h-[44px] px-2.5 sm:px-3.5 py-2 rounded-xl border bg-white dark:bg-[#1C2026] hover:bg-[#F7F5F0] dark:hover:bg-[#2C333D] text-xs sm:text-sm font-semibold text-[#1C242B] dark:text-neutral-100 transition-colors"
            >
              {expandedList ? "Tutup" : "Ganti"}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setExpandedList(false);
              setEditingId(null);
              onStartAddNew();
            }}
            className="min-h-[44px] px-2.5 sm:px-3.5 py-2 rounded-xl bg-[#1E4D6B] hover:bg-[#163B52] border border-[#1E4D6B] dark:bg-[#286287] dark:border-[#3A7CA5] dark:hover:bg-[#3175A0] text-white text-xs sm:text-sm font-semibold transition-colors"
          >
            + Baru
          </button>
        </div>
      </div>

      {storageError && (
        <div
          role="alert"
          className="mx-4 my-3 rounded-xl border border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-3 text-sm text-red-900 dark:text-red-200"
        >
          {storageError}
        </div>
      )}

      {!expandedList && (items.length > 1 || isAddingNew) && (
        <div className="px-4 py-3 border-t flex gap-2 overflow-x-auto bg-white dark:bg-[#1C2026]">
          {items.map((item) => {
            const selected = item.id === activeId && !isAddingNew;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelect(item)}
                aria-pressed={selected}
                className={`shrink-0 min-h-[44px] px-4 py-2 rounded-xl border text-sm font-semibold transition-colors ${
                  selected
                    ? "border-[#1E4D6B] bg-[#EAF2F7] text-[#1E4D6B] dark:border-[#7EB6D9] dark:bg-[#243444] dark:text-[#BAE0F5]"
                    : "border-[#DCE0E5] bg-white dark:bg-[#181B20] dark:border-[#2B3138] text-[#1C242B] dark:text-neutral-200 hover:bg-[#F0EEE9] dark:hover:bg-[#232830]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      )}

      {expandedList && (
        <div className="p-4 border-t bg-white dark:bg-[#1C2026]">
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {items.map((item) => {
              const isActive = item.id === activeId && !isAddingNew;
              const isEditing = editingId === item.id;
              const isConfirmingDelete = confirmDeleteId === item.id;

              return (
                <li
                  key={item.id}
                  className={`rounded-xl border transition-colors ${
                    isActive
                      ? "border-[#1E4D6B] bg-[#EAF2F7] dark:border-[#7EB6D9] dark:bg-[#22303D]"
                      : "border-[#DCE0E5] dark:border-[#2B3138] bg-[#FAF9F6] dark:bg-[#181B20]"
                  }`}
                >
                  {isEditing ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        submitEdit(item);
                      }}
                      className="p-3.5 space-y-3"
                    >
                      <div>
                        <label
                          htmlFor={`rename-label-${item.id}`}
                          className="block text-sm font-semibold text-[#1C242B] dark:text-neutral-200 mb-1"
                        >
                          Nama Catatan di HP
                        </label>
                        <input
                          id={`rename-label-${item.id}`}
                          type="text"
                          value={editLabel}
                          onChange={(e) => setEditLabel(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Escape") setEditingId(null);
                          }}
                          maxLength={60}
                          autoFocus
                          className="w-full min-h-[44px] px-3 py-2 rounded-lg border bg-white dark:bg-[#14171A] text-sm text-[#1C242B] dark:text-neutral-100"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <label
                            htmlFor={`rename-merchant-${item.id}`}
                            className="text-sm font-semibold text-[#1C242B] dark:text-neutral-200"
                          >
                            Nama Toko di Kartu QRIS
                          </label>
                          {editMerchant.trim() !== item.merchantName && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditMerchant(item.merchantName);
                                setEditError(null);
                              }}
                              className="min-h-[44px] px-2 text-sm font-semibold text-[#1E4D6B] dark:text-[#93C5E3]"
                            >
                              Asli
                            </button>
                          )}
                        </div>
                        <input
                          id={`rename-merchant-${item.id}`}
                          type="text"
                          value={editMerchant}
                          onChange={(e) => {
                            setEditMerchant(e.target.value);
                            setEditError(null);
                          }}
                          maxLength={99}
                          className="w-full min-h-[44px] px-3 py-2 rounded-lg border bg-white dark:bg-[#14171A] text-sm text-[#1C242B] dark:text-neutral-100"
                        />
                      </div>

                      {editError && (
                        <p role="alert" className="text-sm text-red-800 dark:text-red-300">
                          {editError}
                        </p>
                      )}

                      <div className="flex gap-2.5">
                        <button
                          type="submit"
                          className="flex-1 min-h-[44px] rounded-xl bg-[#1E4D6B] hover:bg-[#163B52] dark:bg-[#286287] dark:hover:bg-[#3175A0] text-white text-sm font-semibold"
                        >
                          Simpan
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="flex-1 min-h-[44px] rounded-xl border bg-white dark:bg-[#1C2026] text-sm font-semibold text-[#1C242B] dark:text-neutral-200 hover:bg-[#F0EEE9] dark:hover:bg-[#232830]"
                        >
                          Batal
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="p-3.5 flex flex-col justify-between gap-3 h-full">
                      <button
                        type="button"
                        onClick={() => {
                          onSelect(item);
                          setExpandedList(false);
                        }}
                        aria-pressed={isActive}
                        className="w-full text-left min-h-[44px] rounded-lg p-1 -m-1 hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-base font-bold text-[#1C242B] dark:text-neutral-100 break-words">
                            {item.label}
                          </span>
                          {isActive && (
                            <span className="shrink-0 text-xs font-semibold px-2 py-0.5 rounded-md bg-[#1E4D6B] dark:bg-[#286287] text-white">
                              Dipakai
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-[#4B5563] dark:text-neutral-400 mt-0.5 truncate">
                          Kartu: {item.defaultMerchantName || item.merchantName}
                        </p>
                        <p className="text-sm text-[#4B5563] dark:text-neutral-400 mt-0.5">
                          {formatDefaultFeeSummary(item)}
                        </p>
                      </button>

                      <div className="flex items-center gap-2.5 pt-2 border-t">
                        {isConfirmingDelete ? (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                onDelete(item.id);
                                setConfirmDeleteId(null);
                              }}
                              className="flex-1 min-h-[44px] px-3 rounded-xl bg-[#B92B2B] hover:bg-[#941F1F] text-white text-sm font-semibold"
                            >
                              Yakin Hapus
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="flex-1 min-h-[44px] px-3 rounded-xl border bg-white dark:bg-[#1C2026] text-sm font-semibold text-[#1C242B] dark:text-neutral-200 hover:bg-[#F0EEE9] dark:hover:bg-[#232830]"
                            >
                              Batal
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => startEdit(item)}
                              className="flex-1 min-h-[44px] px-3 rounded-xl border bg-white dark:bg-[#1C2026] text-sm font-semibold text-[#1C242B] dark:text-neutral-200 hover:bg-[#F0EEE9] dark:hover:bg-[#232830] transition-colors"
                            >
                              Ubah Nama
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(null);
                                setConfirmDeleteId(item.id);
                              }}
                              className="flex-1 min-h-[44px] px-3 rounded-xl border border-red-300 dark:border-red-900/60 bg-white dark:bg-[#1C2026] text-sm font-semibold text-[#941F1F] dark:text-red-300 hover:bg-[#FDF2F2] dark:hover:bg-red-950/40 transition-colors"
                            >
                              Hapus
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
