import { useState } from "react";
import {
  EMVCO_MERCHANT_NAME_MAX_LENGTH,
  MERCHANT_NAME_MAX_LENGTH,
  validateMerchantName,
} from "@core/index";
import type { SavedQRIS } from "@core/types";

interface Props {
  items: SavedQRIS[];
  activeId: string | null;
  storageError: string | null;
  onSelect: (item: SavedQRIS) => void;
  onStartAddNew: () => void;
  onUpdateProfile: (id: string, newLabel: string, newMerchantName: string) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

export function SavedQRISList({
  items,
  activeId,
  storageError,
  onSelect,
  onStartAddNew,
  onUpdateProfile,
  onDelete,
  onClose,
}: Props) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState("");
  const [editMerchant, setEditMerchant] = useState("");
  const [editError, setEditError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const startEdit = (item: SavedQRIS) => {
    setConfirmDeleteId(null);
    setEditingId(item.id);
    setEditLabel(item.label);
    setEditMerchant(item.defaultMerchantName || item.merchantName);
    setEditError(null);
  };

  const submitEdit = (item: SavedQRIS) => {
    const trimmedLabel = editLabel.trim() || item.label;
    const trimmedMerchant = editMerchant.trim();
    const isUnmodifiedBankName = trimmedMerchant === item.merchantName.trim();
    const maxLen = isUnmodifiedBankName
      ? Math.max(EMVCO_MERCHANT_NAME_MAX_LENGTH, item.merchantName.trim().length)
      : MERCHANT_NAME_MAX_LENGTH;
    const merchantErr = validateMerchantName(trimmedMerchant, maxLen);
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
      className="w-full rounded-t-2xl sm:rounded-2xl bg-white dark:bg-[#1A2028] shadow-xl overflow-hidden flex flex-col max-h-[85dvh] safe-pb"
    >
      <div className="pt-2.5 flex justify-center sm:hidden shrink-0" aria-hidden="true">
        <span className="w-10 h-1 rounded-full bg-[#CBD5E1] dark:bg-[#64748B]" />
      </div>

      <div className="relative px-4 pt-3 pb-2 flex items-center justify-center shrink-0">
        <h2
          id="saved-qris-heading"
          className="text-base font-bold text-[#141B22] dark:text-[#F1F5F9]"
        >
          Daftar QRIS
        </h2>

        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup daftar QRIS"
          className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-[#475569] dark:text-[#CBD5E1] hover:bg-[#E8EDF3] dark:hover:bg-[#232B35] transition-colors"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div className="px-4 pb-4 pt-2 overflow-y-auto space-y-3">
        {storageError && (
          <div
            role="alert"
            className="rounded-xl border border-[#B92B2B] dark:border-[#F87171] bg-[#FEE2E2] dark:bg-[#450A0A] p-3 text-sm text-[#991B1B] dark:text-[#FCA5A5]"
          >
            {storageError}
          </div>
        )}

        {items.length === 0 ? (
          <p className="py-4 text-center text-sm text-[#475569] dark:text-[#CBD5E1]">
            Belum ada QRIS tersimpan.
          </p>
        ) : (
          <ul className={items.length > 1 ? "grid grid-cols-1 sm:grid-cols-2 gap-2.5" : "space-y-2.5"}>
            {items.map((item) => {
              const isActive = item.id === activeId;
              const isEditing = editingId === item.id;
              const isConfirmingDelete = confirmDeleteId === item.id;
              const cardName = item.defaultMerchantName || item.merchantName;

              return (
                <li
                  key={item.id}
                  className={`rounded-xl border transition-colors ${
                    isActive
                      ? "border-[#0E4D8A] bg-[#E8EDF3] dark:border-[#7AB8F5] dark:bg-[#232B35]"
                      : "border-[#CBD5E1] dark:border-[#64748B] bg-[#F8FAFC] dark:bg-[#12161B]"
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
                          className="block text-xs font-semibold text-[#475569] dark:text-[#CBD5E1] mb-1"
                        >
                          Nama di Daftar
                        </label>
                        <input
                          id={`rename-label-${item.id}`}
                          type="text"
                          value={editLabel}
                          onChange={(e) => setEditLabel(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Escape") {
                              e.preventDefault();
                              setEditingId(null);
                            }
                          }}
                          placeholder="Label di daftar ini"
                          maxLength={60}
                          autoFocus
                          className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#808E9F] dark:border-[#64748B] bg-white dark:bg-[#1A2028] text-sm text-[#141B22] dark:text-[#F1F5F9]"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <label
                            htmlFor={`rename-merchant-${item.id}`}
                            className="text-xs font-semibold text-[#141B22] dark:text-[#F1F5F9]"
                          >
                            Nama di Kartu QRIS
                          </label>
                          {editMerchant.trim() !== item.merchantName && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditMerchant(item.merchantName);
                                setEditError(null);
                              }}
                              className="min-h-[44px] -my-2.5 px-2 text-xs font-semibold text-[#0E4D8A] dark:text-[#7AB8F5]"
                            >
                              Pakai Asli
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
                          placeholder="Tampil di kartu QRIS"
                          maxLength={MERCHANT_NAME_MAX_LENGTH}
                          className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#808E9F] dark:border-[#64748B] bg-white dark:bg-[#1A2028] text-sm font-semibold text-[#141B22] dark:text-[#F1F5F9]"
                        />
                      </div>

                      {editError && (
                        <p role="alert" className="text-sm text-[#991B1B] dark:text-[#FCA5A5]">
                          {editError}
                        </p>
                      )}

                      <div className="flex gap-2">
                        <button
                          type="submit"
                          className="flex-1 min-h-[44px] rounded-xl bg-[#0E4D8A] hover:bg-[#0A3B6B] dark:bg-[#1D63A8] dark:hover:bg-[#2574C2] text-white text-sm font-semibold"
                        >
                          Simpan
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="flex-1 min-h-[44px] rounded-xl border border-[#808E9F] dark:border-[#64748B] bg-white dark:bg-[#1A2028] text-sm font-semibold text-[#141B22] dark:text-[#F1F5F9]"
                        >
                          Batal
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="p-3.5 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onSelect(item);
                          onClose();
                        }}
                        aria-pressed={isActive}
                        className="flex-1 min-w-0 text-left min-h-[44px] rounded-lg px-1 py-0.5 hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-sm sm:text-base font-bold text-[#141B22] dark:text-[#F1F5F9] truncate">
                            {item.label}
                          </span>
                          {isActive && (
                            <span className="shrink-0 text-xs font-bold px-2 py-0.5 rounded-md bg-[#0E4D8A] dark:bg-[#1D63A8] text-white">
                              Aktif
                            </span>
                          )}
                        </div>
                        {cardName !== item.label && (
                          <p className="text-xs text-[#475569] dark:text-[#CBD5E1] truncate mt-0.5">
                            {cardName}
                          </p>
                        )}
                      </button>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {isConfirmingDelete ? (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                onDelete(item.id);
                                setConfirmDeleteId(null);
                              }}
                              className="min-h-[44px] px-3 rounded-xl bg-[#B92B2B] hover:bg-[#991B1B] text-white text-xs font-semibold"
                            >
                              Hapus?
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="min-h-[44px] px-2.5 rounded-xl border border-[#808E9F] dark:border-[#64748B] bg-white dark:bg-[#1A2028] text-xs font-semibold text-[#141B22] dark:text-[#F1F5F9]"
                            >
                              Batal
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => startEdit(item)}
                              className="min-h-[44px] px-2.5 rounded-xl text-xs font-semibold text-[#0E4D8A] dark:text-[#7AB8F5] hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
                            >
                              Ubah
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(null);
                                setConfirmDeleteId(item.id);
                              }}
                              className="min-h-[44px] px-2.5 rounded-xl text-xs font-semibold text-[#991B1B] dark:text-[#FCA5A5] hover:bg-[#FEE2E2] dark:hover:bg-[#450A0A] transition-colors"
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
        )}

        <button
          type="button"
          onClick={() => {
            setEditingId(null);
            onStartAddNew();
          }}
          className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-[#0E4D8A] hover:bg-[#0A3B6B] dark:bg-[#1D63A8] dark:hover:bg-[#2574C2] text-white text-sm font-bold tracking-wide transition-colors"
        >
          + TAMBAH QRIS
        </button>
      </div>
    </section>
  );
}
