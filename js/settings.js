// Pengaturan uji coba. Satu-satunya file yang perlu diubah sebelum link dibagikan.

// URL Web App Google Apps Script (lihat web/README.md langkah 1). Kosong = jawaban tidak terkirim,
// responden hanya bisa mengunduh salinan jawaban.
export const SHEET_ENDPOINT = "https://script.google.com/macros/s/AKfycbwTJNjdM484tV-aABfTVwnsk03wBhiLksUuZvcP8ze8g2QgoPGMzGRvhfa2gu4FjJ2Evw/exec";

// Tidak ada batas minimal lama mencoba; responden bebas lanjut kapan saja.
// Setelah sekian detik, petunjuk di layar berganti menjadi ajakan lanjut ke kuesioner.
export const SUGGESTED_DEMO_SEC = 120;

// Kode uji coba, ikut tersimpan di setiap baris jawaban (berguna kalau ada beberapa gelombang).
export const STUDY_CODE = "uji-sus-v1";
