# Panduan Integrasi Frontend → Supabase

Paket ini: `supabase.js`, `useAuth.jsx`, `ContentContext.supabase.jsx`.

## 0. Prasyarat

- 4 file SQL sudah di-run berurutan di Supabase SQL Editor:
  `supabase_schema.sql` → `supabase_rls.sql` → `supabase_lms.sql` → `supabase_frontend_sync.sql`
- Auth → Providers → **Email aktif** (matikan "Confirm email" untuk dev)

## 1. Install package

```bash
npm install @supabase/supabase-js
```

## 2. File `.env` (root frontend)

```
VITE_SUPABASE_URL=https://xyzcompany.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
```

Ambil dari dashboard: Project Settings → API. **Jangan commit `.env`.**

## 3. Copy file

| File paket | Tujuan di project |
|---|---|
| `supabase.js` | `src/lib/supabase.js` |
| `useAuth.jsx` | `src/hooks/useAuth.jsx` |
| `ContentContext.supabase.jsx` | `src/context/ContentContext.jsx` (backup yang lama dulu!) |

## 4. Buat akun

**Admin** — di dashboard Supabase: Authentication → Users → Add user → email + password.
Lalu di SQL Editor, jadikan admin:

```sql
update profiles set role = 'admin', nama = 'Nama Admin'
where id = '<id user dari Auth>';
```

**Siswa demo** — Add user dengan email alias NISN:

```
email:    0068192341@siswa.smkmuh8.sch.id
password: mapan2026
```

Lalu hubungkan ke data siswa + guru bila perlu:

```sql
-- contoh: daftarkan sebagai siswa kelas XII TKJ 1
insert into students (nisn, nama, class_id)
values ('0068192341', 'Rian Pratama', '<id kelas>');
```

Catatan: trigger otomatis membuatkan row `profiles` (role `siswa`) setiap ada user baru.

## 5. Migrasi halaman login

**LoginSiswa.jsx** — ganti blok `handleLogin`:

```jsx
import { useAuth } from '../hooks/useAuth';

const { signInSiswa } = useAuth();

const handleLogin = async (e) => {
  e.preventDefault();
  setError('');
  if (!nisn || !password) { setError('NISN dan kata sandi wajib diisi.'); return; }
  setLoading(true);
  try {
    await signInSiswa(nisn, password);
    navigate('/lms/dashboard');
  } catch (err) {
    setError(err.message);
  } finally {
    setLoading(false);
  }
};
```

Hapus semua `sessionStorage` terkait auth di file ini dan `DashboardSiswa.jsx`
(ganti pengecekan `smk_lms_auth` dengan `useAuth`: kalau `!user && !loading` → redirect ke `/login/siswa`).

**LoginAdmin.jsx** — pola sama, tapi pakai `signInEmail(email, password)`,
lalu cek `profile.role === 'admin'` sebelum masuk dashboard.

## 6. Yang berubah di ContentContext baru

- Semua `localStorage` hilang — baca/tulis langsung ke Supabase.
- Bentuk data yang dikembalikan **sama persis** dengan versi lama,
  jadi komponen (`Hero`, `TeacherDirectory`, `CurriculumAndTuition`, dll) tidak perlu diubah.
- `ppdbSubmissions` / `contactMessages` hanya terisi saat yang login **admin**
  (RLS menolak untuk publik) — halaman form PPDB/kontak tetap bisa *kirim* tanpa login.
- `deletePpdbSubmission` / `deleteContactMessage` sekarang hanya warning:
  hapus data lewat dashboard Supabase (aman, hanya admin).
- `importContentJson` / `resetToDefaults` dihapus — tidak relevan untuk DB live.
  Edit konten lewat fungsi `update*` (butuh login admin).

## 7. Testing checklist

- [ ] Homepage tampil (jurusan, guru, eskul, fasilitas, showcase) — tanpa login
- [ ] Form PPDB terkirim → cek tabel `ppdb_registrations` di dashboard
- [ ] Form saran terkirim → cek tabel `suggestions`
- [ ] Login siswa (NISN `0068192341` / `mapan2026`) → masuk dashboard
- [ ] Login admin → `ppdbSubmissions` & `contactMessages` terisi di CMS
- [ ] Edit konten di CMS → tersimpan ke DB (cek Table Editor), bukan localStorage

## 8. Catatan keamanan

- `anon key` boleh ada di frontend (itu desain Supabase) — yang menjaga data adalah **RLS**.
- Jangan pernah taruh `service_role key` di frontend.
- Kunci jawaban CBT tidak pernah dikirim ke siswa (pakai view `questions_safe`).
