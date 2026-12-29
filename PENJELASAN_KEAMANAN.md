# Penjelasan Implementasi JWT Auth & Keamanan Dasar — PLAYANG

## 1. Bagian Kode yang Menangani JWT Auth

1. **Registrasi & Hashing Password (`bcrypt`)**:
   - File: `backend/src/auth/auth.service.ts` (method `register`) dan `backend/src/users/user.entity.ts`.
   - Saat user mendaftar melalui `POST /api/auth/register`, input divalidasi dengan `RegisterDto` (`backend/src/auth/dto/register.dto.ts`). Password di-hash menggunakan `bcrypt.hash(dto.password, 10)` sebelum disimpan ke tabel `users` di PostgreSQL, sehingga password tidak pernah tersimpan sebagai plaintext.

2. **Login & Penerbitan JWT (`accessToken`)**:
   - File: `backend/src/auth/auth.service.ts` (method `login`) dan `backend/src/auth/auth.module.ts`.
   - Pada `POST /api/auth/login`, password diverifikasi dengan `bcrypt.compare(dto.password, user.password)`. Jika cocok, server menandatangani payload `{ sub, email, name }` menggunakan `JwtService.signAsync()` dan mengembalikan `{ accessToken, user }`.

3. **Proteksi Endpoint Privat (`JwtAuthGuard` & `JwtStrategy`)**:
   - File: `backend/src/auth/jwt.strategy.ts`, `backend/src/auth/jwt-auth.guard.ts`, `backend/src/characters/characters.controller.ts`, dan `backend/src/auth/auth.controller.ts` (`GET /api/auth/profile`).
   - `JwtStrategy` mengekstrak token dari header `Authorization: Bearer <token>`. `CharactersController` diproteksi dengan `@UseGuards(JwtAuthGuard)`, sehingga setiap request ke `/api/characters` tanpa token atau dengan token tidak valid otomatis ditolak dengan status **401 Unauthorized**.

4. **Integrasi Frontend (`React`)**:
   - File: `src/utils/api.js`, `src/components/AuthModal.jsx`, dan `src/App.jsx`.
   - Setelah login/register berhasil, `accessToken` disimpan di `localStorage` dan otomatis dilampirkan pada header `Authorization: Bearer <token>` di setiap request CRUD ke `/api/characters`.

---

## 2. Bagian Kode yang Menangani Keamanan Dasar

1. **Security Headers (`Helmet`)**:
   - File: `backend/src/main.ts` (`app.use(helmet())`).
   - Menambahkan HTTP security headers seperti `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, dan `Content-Security-Policy` untuk melindungi browser dari clickjacking dan MIME-sniffing.

2. **Rate Limiting pada Endpoint Login (`@nestjs/throttler`)**:
   - File: `backend/src/app.module.ts` (`ThrottlerModule`) dan `backend/src/auth/auth.controller.ts` (`@UseGuards(ThrottlerGuard)` + `@Throttle({ default: { limit: 5, ttl: 60000 } })` pada `POST /api/auth/login`).
   - Membatasi percobaan login maksimal 5 kali per 60 detik per IP. Percobaan ke-6 akan ditolak dengan status **429 Too Many Requests** untuk mencegah serangan *brute-force*.

---

## 3. Mitigasi Ancaman (SQL Injection, XSS, dan CSRF)

- **SQL Injection**: Seluruh query database di `backend/src/characters/characters.service.ts` dan `backend/src/users/users.service.ts` menggunakan **TypeORM parameterized query** (`:email`, `:kategori`, `:term`), bukan string concatenation, serta divalidasi terlebih dahulu oleh `ValidationPipe` (`whitelist: true`, `forbidNonWhitelisted: true`) di `backend/src/main.ts`.
- **XSS (Cross-Site Scripting)**: Frontend React secara bawaan melakukan *auto-escaping* pada seluruh data yang dirender di JSX, dikombinasikan dengan header `Content-Security-Policy` dan `X-Content-Type-Options` dari `helmet()`.
- **CSRF (Cross-Site Request Forgery)**: Aplikasi tidak menyimpan JWT di cookie, melainkan mengirimkannya secara eksplisit melalui header `Authorization: Bearer <token>` dengan konfigurasi CORS ketat (`credentials: false`, `origin: FRONTEND_URL`) di `backend/src/main.ts`, sehingga request lintas-situs tidak dapat membawa kredensial secara otomatis.
