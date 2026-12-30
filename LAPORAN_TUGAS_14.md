# LAPORAN TUGAS PEKAN 14
## Deployment Aplikasi Web Full-Stack — PLAYANG

- **Nama / NIM:** `[ISI NAMA / NIM]`
- **Mata Kuliah:** Pemrograman Pengembangan Web (PPW)
- **Repositori:** `https://github.com/nadia2622/PPW-Tugas-14`
- **Arsitektur Production:** React + Vite (Vercel) · NestJS API Serverless (Vercel) · PostgreSQL Terkelola (Supabase PostgreSQL) · Groq AI API

> Catatan sebelum ekspor ke PDF/Word (maksimal 5 halaman): ganti seluruh placeholder `[...]` dengan tautan publik aktif dan tangkapan layar asli setelah proses *deploy* selesai.

---

## 1. Deployment Proyek

| Komponen | Platform | URL Publik Aktif |
|---|---|---|
| Frontend (React + Vite) | Vercel (Project 1, root `./`) | `https://playang-web.vercel.app` |
| Backend (NestJS Serverless) | Vercel (Project 2, root `backend/`) | `https://playang-api-eight.vercel.app/api` |
| Health Check Backend | Vercel | `https://playang-api-eight.vercel.app/api/health` |
| Database (PostgreSQL) | Supabase PostgreSQL | TLS via `DATABASE_URL` (*Session pooler*) |

**Arsitektur Production:**
- Frontend di-*deploy* sebagai SPA statis di Vercel (`vercel.json` mengatur `outputDirectory: dist` dan *rewrite* ke `/index.html`).
- Backend NestJS di-*deploy* sebagai proyek Vercel terpisah (`backend/vercel.json` + adapter *serverless* `backend/src/serverless.ts` dan `backend/api/index.js`) sehingga memiliki origin publik yang berbeda dari frontend (CORS lintas *origin* tetap nyata dan teruji). Status aplikasi & koneksi DB dipantau melalui `GET /api/health`.
- Fitur AI (**Susun Draf Tokoh dengan AI**) tetap berjalan *server-side* melalui endpoint `POST /api/ai/character-draft` yang diproteksi JWT, DTO validation, dan *rate limit* (5 permintaan/menit/IP). `GROQ_API_KEY` hanya berada di *environment variable* backend.

**Bukti Tangkapan Layar:**

1. **Aplikasi berjalan di domain publik (`https://playang-web.vercel.app`):** pengguna sudah login (`Luna`) dan seluruh aset gambar wayang termuat normal tanpa error 404.

   ![Halaman utama PLAYANG berjalan di domain publik Vercel](./screenshots/1_live_di_domain_publik.png)

2. **Fitur AI berjalan di *production*:** input `"arjuna sang pemanah salah satu dari pandawa bersaudara"` berhasil diproses oleh backend NestJS + Groq dan menampilkan *"Draf AI siap ditinjau"* (`Nama: Arjuna`, `Kategori: Punakawan Putera`, beserta daftar field yang perlu dilengkapi sebelum disimpan).

   ![Fitur Susun Draf Tokoh dengan AI berhasil menghasilkan draf di production](./screenshots/2_AI_sudah_berfungsi.png)

---

## 2. Audit Konfigurasi (Hard-Coded → Environment Variable)

Sebelum *deploy*, seluruh kode diaudit untuk menemukan nilai konfigurasi, kredensial, dan *secret* yang sebelumnya masih *hard-coded* atau memiliki *fallback* berbahaya.

| File | Nilai Sebelumnya | Variabel Env Baru | Risiko Jika Tertinggal di Repo Publik |
|---|---|---|---|
| `backend/src/auth/auth.module.ts` & `jwt.strategy.ts` | `'playang-super-secret-jwt-key-change-in-production'` | `JWT_SECRET` (wajib, *fail-fast*) | Siapa pun dapat memalsukan (*forge*) token JWT pengguna/admin bila env lupa diset. |
| `backend/src/app.module.ts` | `host: 'localhost'`, `user: 'postgres'`, `password: 'postgres'`, `database: 'playang_db'`, `synchronize: true` | `DATABASE_URL` / `DB_*`, `DB_SSL`, `DB_SYNC=false` | Kredensial bocor, koneksi gagal di cloud (tanpa SSL/`DATABASE_URL`), dan risiko kehilangan data akibat auto-sync skema. |
| `backend/src/main.ts` | `origin: process.env.FRONTEND_URL \|\| 'http://localhost:5173'`, `app.listen(port)` | `FRONTEND_URL` (multi-origin allowlist) & `HOST=0.0.0.0` | CORS gagal saat domain production memiliki trailing slash/preview URL; container tidak menerima trafik eksternal bila tidak bind `0.0.0.0`. |
| `src/utils/api.js` | `import.meta.env.VITE_API_URL \|\| 'http://localhost:3000/api'` | `VITE_API_URL` (dinormalisasi, `.env.example` ditambahkan) | Tanpa normalisasi trailing slash dapat memicu URL `//characters`; di production gagal menghubungi API bila masih mengarah ke `localhost`. |
| `docker-compose.yml` | `POSTGRES_USER: postgres`, `POSTGRES_PASSWORD: postgres`, `POSTGRES_DB: playang_db` | `${POSTGRES_USER:-postgres}`, `${POSTGRES_PASSWORD:-postgres}`, `${POSTGRES_DB:-playang_db}` | Kebiasaan *hard-coded* kredensial DB berisiko terbawa ke konfigurasi staging/production. |
| `backend/src/ai/ai.service.ts` | `GROQ_API_KEY` (sudah dari env), `GROQ_MODEL \|\| 'openai/gpt-oss-20b'` | Tetap di env backend + tidak pernah dikirim ke frontend | Jika `GROQ_API_KEY` ter-commit ke repo publik, kuota API dapat disalahgunakan pihak lain dan menimbulkan biaya/blokir akun. |

### Potongan Kode Sebelum vs Sesudah

**A. JWT Secret (`backend/src/auth/auth.module.ts` & `jwt.strategy.ts`)**
```ts
// SEBELUM: fallback secret hard-coded sangat berbahaya
secret: config.get<string>(
  'JWT_SECRET',
  'playang-super-secret-jwt-key-change-in-production',
),

// SESUDAH: wajib dari environment variable (validasi fail-fast saat startup)
secret: getRequiredJwtSecret(config),
```

**B. Konfigurasi Database & Synchronize (`backend/src/app.module.ts` → `backend/src/database/db-config.ts`)**
```ts
// SEBELUM: kredensial lokal hard-coded, tanpa SSL, synchronize selalu true
host: config.get<string>('DB_HOST', 'localhost'),
password: config.get<string>('DB_PASSWORD', 'postgres'),
database: config.get<string>('DB_NAME', 'playang_db'),
synchronize: true,

// SESUDAH: mendukung DATABASE_URL, SSL untuk managed DB, DB_SYNC=false di production
useFactory: (config: ConfigService) => buildTypeOrmOptions({ /* env vars */ })
// Di db-config.ts: melempar Error bila NODE_ENV=production && DB_SYNC=true
```

**C. Host Binding & Allowlist CORS (`backend/src/main.ts`)**
```ts
// SEBELUM
origin: process.env.FRONTEND_URL || 'http://localhost:5173',
await app.listen(port);

// SESUDAH
const allowedOrigins = parseAllowedOrigins(process.env.FRONTEND_URL);
app.enableCors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(normalizeOrigin(origin))) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: false,
});
await app.listen(port, process.env.HOST || '0.0.0.0');
```

**Risiko bila secret/API key ter-push ke repositori publik:**
1. **Bot scanner otomatis** di GitHub memindai kunci (JWT secret, API key Groq, password DB) dalam hitungan detik setelah `git push`.
2. **Pemalsuan autentikasi:** jika `JWT_SECRET` diketahui publik, penyerang dapat membuat token valid untuk akun mana pun tanpa mengetahui password.
3. **Penyalahgunaan kuota & kebocoran data:** `GROQ_API_KEY` yang bocor dapat dipakai untuk memanggil LLM atas beban akun pemilik; kredensial database yang bocor membuka akses baca/ubah/hapus seluruh data.

---

## 3. Database Production

**Layanan yang digunakan:** Supabase PostgreSQL (terkelola, skema terpisah `playang_tugas13`, terhubung dari Vercel menggunakan URI **Session pooler** port `5432` dengan TLS/SSL karena *Direct connection* gratis Supabase bersifat IPv6-only sedangkan Vercel Serverless berjalan di jaringan IPv4).

**Perbedaan perlakuan migrasi lokal vs production:**

| Aspek | Pengembangan Lokal | Production |
|---|---|---|
| Mekanisme skema | Sempat memakai `synchronize: true` untuk iterasi cepat | **Wajib** `DB_SYNC=false` + TypeORM Migration eksplisit (`InitialSchema1735450000000`) |
| Eksekusi | Saat server dev mulai (`npm run start:dev`) | Dijalankan **terpisah sebelum** trafik masuk via `npm run migration:run` terhadap `DATABASE_URL` Supabase (bukan otomatis saat request serverless) |
| Koneksi & keamanan | TCP lokal tanpa TLS (`DB_SSL=false`) | `DATABASE_URL` *Session pooler* dengan TLS/SSL (`DB_SSL=true`) |
| Riwayat & rollback | Tidak ada histori perubahan skema | Tercatat pada tabel `typeorm_migrations` dan memiliki method `down()` untuk rollback |
| Risiko perubahan kolom | Data lokal mudah di-seed ulang | `synchronize: true` bisa otomatis menghapus kolom/tabel dan menghilangkan data pengguna |

Migrasi `backend/src/database/migrations/1735450000000-InitialSchema.ts` menggunakan `gen_random_uuid()` bawaan PostgreSQL 13+ (tidak bergantung pada ekstensi `uuid-ossp` yang di Supabase berada di skema `extensions`), `CREATE SCHEMA IF NOT EXISTS`, dan `CREATE TABLE IF NOT EXISTS` sehingga aman dijalankan pada database baru maupun yang sudah ada.

---

## 4. CORS di Aplikasi

**Bukti komunikasi lintas origin:**

![Bukti DevTools Network komunikasi lintas origin tanpa CORS error](./screenshots/3_CORS_di_aplikasi.png)

Pada tangkapan layar tab **Network** di atas terlihat:
- **Request URL:** `POST https://playang-api-eight.vercel.app/api/ai/character-draft` (berasal dari frontend `https://playang-web.vercel.app`).
- **Status Code:** `200 OK` (tanpa error CORS).
- **Response Header CORS:** `Access-Control-Allow-Origin: https://playang-web.vercel.app`.
- **Header keamanan & *rate limit* tambahan:** `Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, serta `X-Ratelimit-Limit: 5` dan `X-Ratelimit-Remaining: 4` (tanpa membocorkan header `Authorization`).

**Konfigurasi spesifik yang membuatnya berhasil:**
- **Backend (`backend/src/main.ts`):** `app.enableCors()` mengizinkan secara eksplisit origin frontend dari `FRONTEND_URL` (dinormalisasi tanpa trailing slash dan mendukung beberapa origin dipisahkan koma). Method yang diizinkan: `GET, POST, PATCH, DELETE, OPTIONS`. Header yang diizinkan: `Content-Type, Authorization`.
- **Preflight `OPTIONS`:** Karena frontend mengirim header `Authorization: Bearer <token>` dan `Content-Type: application/json`, browser mengirim *preflight* `OPTIONS` terlebih dahulu; NestJS membalas `204` dengan header CORS yang cocok sebelum request utama dijalankan.
- **`credentials: false`:** Token JWT dikirim melalui header `Authorization: Bearer`, bukan cookie, sehingga mode *credentials* tidak diperlukan dan justru lebih aman dari risiko CSRF.
- **Frontend (`src/utils/api.js`):** Menggunakan `VITE_API_URL` (tanpa trailing slash) agar semua panggilan API menuju origin backend production yang sesuai.

---

## 5. Laporan Akhir — Kendala Nyata & Diagnosis

### Kendala 1 (Kategori: Build / Asset Bundling)
- **Gejala:** Saat menjalankan `npm run build` pada frontend sebelum deployment, hasil folder `dist/assets/` hanya berisi `index-*.css`, `index-*.js`, dan `logoPlayang-*.png` hasil ES import dari `NavbarHeader.jsx`. Seluruh 14 gambar lain (`bawor.png`, `semar.png`, `gareng.png`, `petruk.png`, `dalang1-5.jpg`, `bgGame.jpeg`, `footer.jpeg`, dll.) **tidak ikut ter-bundle** ke `dist/`.
- **Diagnosis:** Menginspeksi isi `dist/assets/` setelah `vite build` dan menelusuri penggunaan string URL `/assets/...` di `src/data/punakawanData.js`, `index.html`, serta `backend/src/characters/characters.seed.ts`. Vite hanya menyalin file statis dari folder `public/` atau file yang di-*import* sebagai modul ES; proyek tidak memiliki folder `public/` sehingga seluruh path string `/assets/...` akan menghasilkan **404 Not Found** di production.
- **Solusi:** Menambahkan plugin Vite `copyStaticAssetsPlugin()` di `vite.config.js` (hook `closeBundle`) yang menyalin seluruh isi `assets/` ke `dist/assets/` saat `vite build`, sehingga tidak perlu menduplikasi file biner di Git dan semua referensi gambar tetap bekerja di dev maupun production.

### Kendala 2 / Titik Rawan Deployment (Kategori: Config / Koneksi DB / Karakteristik Platform)
- **Keterbatasan kartu kredit pada platform & arsitektur *serverless*:** Awalnya direncanakan memakai Render Blueprint, namun platform meminta verifikasi kartu kredit (*Add Card*). Solusinya bermigrasi ke **Vercel (Frontend + Backend Serverless) + Supabase PostgreSQL** yang 100% gratis tanpa kartu. Karena NestJS di Vercel berjalan sebagai *serverless function* (bukan proses server persisten), dibuat *adapter* `backend/src/serverless.ts` dengan *caching* instance `app.init()` agar *warm invocation* cepat, serta `backend/api/index.js` yang membungkus hasil kompilasi `nest build` (`dist/serverless.js`) agar *decorator metadata* TypeScript tetap utuh.
- **Kompatibilitas jaringan & ekstensi Supabase (koneksi DB):** Koneksi *Direct* Supabase gratis bersifat IPv6-only sehingga berisiko gagal diakses dari Vercel Serverless (IPv4). Oleh karena itu digunakan URI **Session pooler** (`port 5432`) dan *default UUID* migrasi diganti ke `gen_random_uuid()` bawaan PostgreSQL agar tidak bergantung pada lokasi ekstensi `uuid-ossp`.
- **Cold start, *auto-pause*, & migrasi terpisah (karakteristik platform gratis):** Vercel Serverless mengalami *cold start* saat idle, sedangkan proyek gratis Supabase akan **di-*pause* otomatis setelah 7 hari tanpa aktivitas** (perlu di-*resume* dari dashboard jika lama tidak diakses). Migrasi skema juga dijalankan eksplisit sebelum deploy (`npm run migration:run`) karena tidak ada `startCommand` persisten pada lingkungan *serverless*.
- **Kendala 3 — Build backend gagal di Vercel (Kategori: Config / Build):** Saat deployment backend pertama di Vercel, build gagal dengan pesan `sh: line 1: nest: command not found` (`Command "npm run build" exited with 127`). Dari log build terlihat hanya sebagian kecil *package* yang terpasang karena *environment variable* `NODE_ENV=production` membuat `npm ci` melewati `devDependencies` (tempat `@nestjs/cli` dan `typescript` berada). **Solusi:** mengubah `installCommand` pada `backend/vercel.json` menjadi `npm ci --include=dev` agar dependensi build tetap terpasang saat `NODE_ENV=production` aktif.
- **Kendala 4 — Kredensial AI tidak valid di *production* (Kategori: Config):** Setelah frontend dan backend berhasil *live*, pengujian fitur **Susun Draf Tokoh dengan AI** sempat menampilkan error *"Kredensial layanan AI tidak valid"*. Dari penanganan error di `backend/src/ai/groq-client.ts` dan `ai.service.ts`, pesan tersebut dipicu oleh respons HTTP `401/403` dari Groq karena `GROQ_API_KEY` yang tersimpan di environment Vercel tidak valid/sudah tidak aktif. **Solusi:** membuat API key baru di Groq Console, memperbarui `GROQ_API_KEY` di **Vercel → Project Backend → Settings → Environment Variables** (tanpa spasi/tanda kutip), lalu melakukan **Redeploy** agar nilai baru diterapkan ke deployment aktif. Setelah itu endpoint `POST /api/ai/character-draft` mengembalikan `200 OK`.
