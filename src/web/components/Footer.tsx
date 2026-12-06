export function Footer() {
  return (
    <footer className="border-t bg-white dark:bg-neutral-950 py-3.5 sm:py-4 mt-auto safe-pb">
      <div className="max-w-5xl mx-auto px-3 sm:px-6 space-y-1 text-[11px] sm:text-xs text-neutral-600 dark:text-neutral-400">
        <p>
          Semua foto dan data QRIS diproses serta disimpan langsung di HP/perangkat Anda, tidak dikirim ke server.
        </p>
        <p>
          Catatan: Perubahan nama toko hanya memperbarui teks di dalam kode QRIS, bukan verifikasi resmi dari penerbit QRIS.
        </p>
      </div>
    </footer>
  );
}
