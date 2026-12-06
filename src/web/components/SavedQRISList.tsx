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
    return `Biaya +${formatRupiah(num)}`;
  }
  if (item.defaultFeeType === "percentage" && num > 0) {
    return `Biaya +${num}%`;
  }
  return "Tanpa biaya";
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
      className="rounded-xl border bg-white dark:bg-neutral-900 overflow-hidden"
    >
      <div className="px-3 py-2.5 sm:px-4 sm:py-3 flex items-center justify-between gap-2 bg-neutral-50 dark:bg-neutral-900 border-b">
        <div className="min-w-0">
          <h2
            id="saved-qris-heading"
            className="text-[11px] font-bold uppercase tracking-wide text-neutral-600 dark:text-neutral-400"
          >
            QRIS Tersimpan ({items.length})
          </h2>
          {activeItem && !expandedList && !isAddingNew ? (
            <p className="text-xs sm:text-sm font-bold text-neutral-900 dark:text-neutral-100 truncate mt-0.5">
              {activeItem.label}
              <span className="font-normal text-neutral-600 dark:text-neutral-400">
                {" "}· Kartu: {activeMerchantName}
              </span>
            </p>
          ) : (
            <p className="text-[11px] sm:text-xs text-neutral-600 dark:text-neutral-400 mt-0.5">
              Pilih QRIS atau ubah nama kartu.
            </p>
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
              className="min-h-[44px] px-2.5 sm:px-3 rounded-lg border bg-white dark:bg-neutral-950 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-[11px] sm:text-xs font-semibold text-neutral-800 dark:text-neutral-200 transition-colors"
            >
              {expandedList ? "Tutup" : activeItem ? "Kelola" : "Lihat"}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setExpandedList(false);
              setEditingId(null);
              onStartAddNew();
            }}
            className="min-h-[44px] px-2.5 sm:px-3 rounded-lg bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 hover:bg-neutral-800 dark:hover:bg-neutral-200 text-[11px] sm:text-xs font-semibold transition-colors"
          >
            + Baru
          </button>
        </div>
      </div>

      {storageError && (
        <div
          role="alert"
          className="mx-3 my-2.5 sm:mx-4 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-2.5 text-xs text-red-800 dark:text-red-300"
        >
          {storageError}
        </div>
      )}

      {!expandedList && (items.length > 1 || isAddingNew) && (
        <div className="px-3 py-2 sm:px-4 flex gap-1.5 overflow-x-auto">
          {items.map((item) => {
            const selected = item.id === activeId && !isAddingNew;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelect(item)}
                aria-pressed={selected}
                className={`shrink-0 min-h-[44px] px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                  selected
                    ? "border-qris-red bg-qris-red-soft text-qris-red-dark dark:border-red-500 dark:bg-red-950/40 dark:text-red-300"
                    : "border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      )}

      {expandedList && (
        <div className="p-3 sm:p-4">
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {items.map((item) => {
              const isActive = item.id === activeId && !isAddingNew;
              const isEditing = editingId === item.id;
              const isConfirmingDelete = confirmDeleteId === item.id;

              return (
                <li
                  key={item.id}
                  className={`rounded-lg border transition-colors ${
                    isActive
                      ? "border-qris-red bg-qris-red-soft/60 dark:border-red-500 dark:bg-red-950/25"
                      : "border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950/40"
                  }`}
                >
                  {isEditing ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        submitEdit(item);
                      }}
                      className="p-3 space-y-2.5"
                    >
                      <div>
                        <label
                          htmlFor={`rename-label-${item.id}`}
                          className="block text-[11px] font-semibold text-neutral-700 dark:text-neutral-300 mb-1"
                        >
                          Nama di Daftar HP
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
                          className="w-full min-h-[44px] px-3 py-1.5 rounded-lg border bg-white dark:bg-neutral-900 text-xs sm:text-sm text-neutral-900 dark:text-neutral-100"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <label
                            htmlFor={`rename-merchant-${item.id}`}
                            className="text-[11px] font-semibold text-neutral-700 dark:text-neutral-300"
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
                              className="min-h-[36px] px-1.5 text-[11px] font-semibold text-qris-red-dark dark:text-red-400"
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
                          className="w-full min-h-[44px] px-3 py-1.5 rounded-lg border bg-white dark:bg-neutral-900 text-xs sm:text-sm text-neutral-900 dark:text-neutral-100"
                        />
                      </div>

                      {editError && (
                        <p role="alert" className="text-[11px] text-red-700 dark:text-red-300">
                          {editError}
                        </p>
                      )}

                      <div className="flex gap-2">
                        <button
                          type="submit"
                          className="flex-1 min-h-[44px] rounded-lg bg-qris-red hover:bg-qris-red-dark text-white text-xs font-semibold"
                        >
                          Simpan
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="flex-1 min-h-[44px] rounded-lg border text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                        >
                          Batal
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="p-2.5 sm:p-3 flex flex-col justify-between gap-2 h-full">
                      <button
                        type="button"
                        onClick={() => {
                          onSelect(item);
                          setExpandedList(false);
                        }}
                        aria-pressed={isActive}
                        className="w-full text-left min-h-[44px] rounded-md p-1 -m-1 hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs sm:text-sm font-bold text-neutral-900 dark:text-neutral-100 break-words">
                            {item.label}
                          </span>
                          {isActive && (
                            <span className="shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-qris-red text-white">
                              Dipakai
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] sm:text-xs text-neutral-600 dark:text-neutral-400 mt-0.5 truncate">
                          Kartu: {item.defaultMerchantName || item.merchantName}
                          {item.merchantCity ? `, ${item.merchantCity}` : ""}
                        </p>
                        <p className="text-[11px] text-neutral-600 dark:text-neutral-400 mt-0.5">
                          {formatDefaultFeeSummary(item)}
                        </p>
                      </button>

                      <div className="flex items-center gap-1.5 pt-1 border-t border-neutral-200/80 dark:border-neutral-800">
                        {isConfirmingDelete ? (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                onDelete(item.id);
                                setConfirmDeleteId(null);
                              }}
                              className="flex-1 min-h-[44px] px-2 rounded-md bg-red-700 hover:bg-red-800 text-white text-xs font-semibold"
                            >
                              Yakin Hapus
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="flex-1 min-h-[44px] px-2 rounded-md border text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                            >
                              Batal
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => startEdit(item)}
                              className="flex-1 min-h-[44px] px-2 rounded-md text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                            >
                              Ubah Nama
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(null);
                                setConfirmDeleteId(item.id);
                              }}
                              className="flex-1 min-h-[44px] px-2 rounded-md text-xs font-medium text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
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
