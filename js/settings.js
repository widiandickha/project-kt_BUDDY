// Pengaturan uji coba. Satu-satunya file yang perlu diubah sebelum link dibagikan.

// URL Web App Google Apps Script (lihat web/README.md langkah 2). Kosong = jawaban tidak terkirim,
// responden hanya bisa mengunduh salinan jawaban.
export const SHEET_ENDPOINT = "https://script.google.com/macros/s/AKfycbwTJNjdM484tV-aABfTVwnsk03wBhiLksUuZvcP8ze8g2QgoPGMzGRvhfa2gu4FjJ2Evw/exec";

// Lama minimal sesi demo sebelum tombol "Selesai" aktif (detik). Disarankan 5 menit.
export const MIN_DEMO_SEC = 180;
export const SUGGESTED_DEMO_SEC = 300;

// Kode uji coba, ikut tersimpan di setiap baris jawaban (berguna kalau ada beberapa gelombang).
export const STUDY_CODE = "uji-sus-v1";
