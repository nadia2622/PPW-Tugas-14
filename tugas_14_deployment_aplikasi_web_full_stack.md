# TUGAS PERKULIAHAN
## PEKAN 14 - Deployment Aplikasi Web Full-Stack

Tugas ini melanjutkan proyek aplikasi yang telah dibangun mahasiswa sejak pekan 11 (aplikasi sederhana) dan diperkaya dengan fitur AI pada tugas pekan 13. Pekan ini, proyek yang sama di-*deploy* ke lingkungan *production* sekaligus dianalisis dari sisi konsep, bukan sekadar diikuti langkah demi langkah. 

Tidak dinilai berdasarkan platform yang dipilih (boleh Render/Vercel/Railway/Netlify/lainnya), melainkan berdasarkan ketepatan penerapan konsep dan kejelasan analisis. 

Berikut tahapan-tahapannya:

1. **Deploy proyek.**  
   *Deploy* aplikasi (backend + frontend + basis data) yang sudah dibangun sejak pekan 11 dan disempurnakan di tugas 13 (dengan fitur AI) ke layanan hosting pilihan Anda. Lampirkan URL frontend dan backend yang aktif serta tangkapan layar aplikasi berjalan di domain publik, termasuk fitur AI yang tetap berfungsi di *production*.

2. **Audit konfigurasi.**  
   Sebelum *deploy*, identifikasi seluruh *value* di kode Anda yang sebelumnya *hard-coded* (port, secret, connection string, API key untuk fitur AI, dsb). Tunjukkan (potongan kode sebelum vs sesudah) bagaimana Anda memindahkannya menjadi *environment variable*, dan jelaskan risiko bila salah satunya tetap tertinggal di kode saat di-*push* ke repositori publik.

3. **Database production.**  
   Jelaskan basis data terkelola apa yang Anda gunakan untuk *production*, dan jelaskan perbedaan perlakuan migrasi yang Anda lakukan di *production* dibanding saat pengembangan lokal.

4. **CORS di aplikasi.**  
   Lampirkan bukti (tangkapan layar tab Network) bahwa frontend dan backend Anda berhasil berkomunikasi lintas *origin* tanpa CORS *error*, dan jelaskan konfigurasi spesifik apa yang membuatnya berhasil di proyek Anda.

5. **Laporan akhir.**  
   Ceritakan minimal satu kendala yang benar-benar Anda temui saat *deploy* proyek sendiri (bukan dari contoh di modul), bagaimana Anda mendiagnosisnya, dan kategori akar penyebabnya (config/koneksi DB/build/karakteristik platform, lihat klasifikasi). Jika proyek Anda kebetulan berjalan mulus tanpa kendala, jelaskan potensi titik rawan yang menurut Anda paling berisiko gagal dan alasannya.

---

**Format pengumpulan:** Laporan tertulis (PDF/Word) + tautan (link) proyek aktif, maksimal 5 halaman.