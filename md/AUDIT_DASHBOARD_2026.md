# Audit Report — Admin, Guru, Siswa Dashboards & Backend Relations

**Project:** SMK Muhammadiyah 8 Medan (FE `smk_muhammdiyah`)
**Date:** 22 October 2026
**Scope:** Functional flow, UI/UX consistency, missing features/buttons, and database relations/RLS across the three portals.
**Method:** Static review of every admin menu (19 tabs), all three portals, shared context layer, and every SQL file in `md/`.
**Revision:** 3 — Part F (Rev 2) and Part G (Rev 3) appended on 22 Oct 2026 after two remediation passes: glass/dark-mode reskin, contrast, search + pagination, sidebar affordance, skeleton states, and a second full re-scan. See [Part F](#part-f--implementation-log-22-oct-2026) and [Part G](#part-g--revision-3--re-audit-22-oct-2026).

---

## 0. Executive Summary

The app is feature-rich but carries three structural problems that generate most of the defects below:

1. **Two sources of truth for the same data** — `content CMS` vs `profiles/accounts` (guru counts, teacher directory vs Data Guru), and two auth layers (Supabase role + CMS PIN).
2. **Data pipelines that stop at the UI** — PPDB has no form that writes to the DB; contact messages are fire-and-forget; backup/restore only covers half the tables; "Reset Data" does nothing.
3. **Schema migrations that contradict each other** — `supabase_all_in_one.sql` and `SETUP_FULL.sql` redefine the same tables/policies in different order, so the effective RLS and constraints depend on which file was run last.

### Severity board

| Level | Count | Meaning |
|---|---|---|
| **P0** | 7 | Broken core promise, data loss, or security hole |
| **P1** | 18 | Major functional gap / scale problem |
| **P2** | 17 | UX inconsistency, misleading copy, missing affordance |
| **P3** | 9 | Polish, dead code, naming |

Counts are the **Rev 1 (pre-remediation)** snapshot. Findings closed or partially closed in Rev 2 carry a **✅ Rev 2** tag inline; anything changed afterwards is listed in [Part G](#part-g--revision-3--re-audit-22-oct-2026). The full mapping is in [F9](#f9-audit-id-status).

---

## Part A — Admin Dashboard (menu 1 → 19)

Shell: `src/components/AdminCMSDashboard.jsx` (3,968 lines, 19 tabs defined at L60–80). Tab state is local (`useState('overview')`), so **refresh always returns to Overview and no menu can be deep-linked**.

### A0. Cross-cutting (affects all menus)

| # | Severity | Finding | Evidence |
|---|---|---|---|
| A0.1 | **P0** | **Hardcoded CMS PIN backdoor.** `handleLogin` accepts `profileExtras.pin || 'admin123'` **or** the literal `'mapan2026'`, and the login screen prints both defaults. This is a second gate on top of Supabase `RequireRole`, adding no security while publishing a universal password. | `AdminCMSDashboard.jsx` L431–441, L1168 |
| A0.2 | **P0** | **PIN change is never saved.** The Profil tab edits `editProfile.pin`, but `updateProfileExtras` whitelists fields and has no `pin` branch → admin thinks the PIN changed; it did not. Also, storing a PIN in `site_settings` is unsafe because that table is world-readable (`using (true)`). | `ContentContext.jsx` L474–489; `supabase_all_in_one.sql` L390–392 |
| A0.3 | **P0** | **"Reset Data Default" is a no-op** that only shows an `alert()` and reloads the page. The sidebar presents it as a real destructive action with a confirm dialog. | `ContentContext.jsx` `resetToDefaults` |
| A0.4 | **P0** | **"Backup/Restore" is partial and mislabeled.** Export includes content + PPDB + messages; import restores only `schoolInfo, profileExtras, majors, teachers, eskul, facilities` — **not** gallery, PPDB, or messages, and it drops `sort_order`. UI text still says data is stored "di browser (localStorage)" while it lives in Supabase. | `ContentContext.jsx` import/export; Overview + Hosting Guide copy |
| A0.5 | **P1** | `refresh()` after every create re-hydrates `editHero/editSchool/editProfile/editGaleri` via effects → **unsaved edits in other tabs are silently discarded**. No dirty-state indicator or navigation guard. | `AdminCMSDashboard.jsx` |
| A0.6 | **P1** | Mixed feedback patterns: `GlassConfirmModal` for some deletes, native `confirm()` for gallery/PPDB, native `alert()` for every create/save error. No toast system with a single queue; `showNotification` uses uncleared `setTimeout`. | multiple |
| A0.7 | **P2** | Sidebar prints the count **twice** for PPDB/Pesan (`(${badgeCount})` inside the label plus a separate `cms-count-badge`). | Sidebar render |
| A0.8 | **P2** | Overview status chips "Sumber Data: Live", "Sync Cloud: Siap", "Status Penyimpanan: Aktif" are hardcoded, not derived from state. | Overview |
| A0.9 | **P2** | Mobile nav: 19 tabs split into 5 slides of 4 (`maxPerSlide={4}`), and `MobileBottomNav` only shows the label of the **active** item — the other three are unlabeled icons. Discoverability is very low. | `MobileBottomNav.jsx` L108–143; `AdminCMSDashboard.jsx` L1009–1019 |
| A0.10 | **P2** | No global search / command palette across 19 menus. | — |
| A0.11 | **P2** | **Sidebar truncates silently.** 19 nav items live in an 80 px rail with `scrollbar-width: none` and no fade/gradient/indicator, so every menu below the fold is undiscoverable. **✅ Rev 2 (F4):** measured sticky affordance showing the hidden-item count, one screenful per click, auto-hides at the end. | `.cms-sidebar` CSS; `AdminCMSDashboard.jsx` |

**Recommendations (A0):** delete the PIN gate entirely (Supabase role is enough) or move it to a server-verified `admin_verify_pin` RPC with the value hashed in a private table; keep `activeTab` in the URL (`/admin/dashboard?tab=ppdb`); group the 19 tabs into 5 sidebar sections (Konten, Akademik, PPDB & Pesan, Pengguna, Pengaturan) with a "More" sheet on mobile; add one `useConfirm` + `useToast` pair and remove `alert/confirm("…")`; implement a real `admin_reset_content()` RPC with typed confirmation, or delete the button.

---

### A1. Ringkasan (Overview)

**Works:** KPI cards, quick links, latest lists.
**Issues:**
- **P0:** The two "Terbaru" lists render `ppdbSubmissions.slice(-5).reverse()` / `contactMessages.slice(-5).reverse()` on an **already descending** array → the panel shows the **5 oldest** records labeled as newest.
- **P1:** "Guru & Tenaga Kependidikan" counts CMS `teachers`, while Statistik counts `profiles.role='guru'` → **two different numbers for the same KPI**.
- **P2:** Copy claims all updates are saved to browser localStorage (false; Supabase).
- **P2:** KPI "Guru" links to the read-only directory tab (`teachers`), not to `data-guru`, so the admin lands somewhere they cannot edit.

**Suggested:** "Needs attention" strip (PPDB `baru`, unapproved exams, ungraded submissions), 7-day sparkline, and a single canonical `guruCount` from `profiles`.

---

### A2. Statistik

**Works:** Role distribution and content totals.
**Issues:**
- **P1:** Account counts come from an **unpaged** `profiles.select('role')`, capped at 1,000 rows → wrong totals at scale.
- **P2:** Mixes CMS content counts with auth account counts without labeling the source.

**Suggested:** server-side `count: 'exact', head: true` per role; a "data health" block (teachers without `profile_id`, students without `class_id`, classes without `major_id`).

---

### A3. Hero

**Works:** text/image fields, preview.
**Issues:** P2 — no "unsaved changed" marker; save feedback is a toast only, fields all reset on refresh (A0.5).

**Suggested:** media library picker instead of URL-only input; device preview (desktop/mobile).

---

### A4. Profil Sekolah (incl. PIN)

**Works:** school identity, visi/misi, headmaster card, history.
**Issues:** P0 — the PIN field is non-functional and the default PIN is displayed (A0.1, A0.2). P2 — long single-column form with no section anchors.

**Suggested:** remove PIN; split into tabs (Identitas / Visi-Misi / Kepala Sekolah / Sejarah).

---

### A5. Tampilan and A6. Teks Section

**Works:** theme/accent and per-section copy editing.
**Issues:** P2 — no reset-to-default per field (only global "reset" which is broken); no character counter for hero titles; no preview of overflow.

**Suggested:** per-field "restore default", max-length hints, inline preview.

---

### A7. Jurusan (Majors)

**Works:** create/edit/delete, pricing, curriculum chips.
**Issues:**
- **P1:** `updateMajors` matches by `id`, otherwise by `kode`; editing the code and saving can match **0 rows with no error** (silent failed save).
- **P1:** Fallback `MAJORS_DATA` rows have non-UUID ids → edit/delete fails against the DB with a confusing error.
- **P2:** Delete button lives inside the editor footer while the rest of the CMS puts destructive actions elsewhere (inconsistent placement).

**Suggested:** always resolve by `id`; hide fallback rows in edit mode; add drag-order (there is no `sort_order` on majors); warn that deleting a major cascades classes and attendance (see D3).

---

### A8. Guru (directory) — duplicates A17

**Works:** search, department pills, 10/page pagination.
**Issues:**
- **P1:** Read-only duplicate of **Data Guru**. Overview's "Guru" KPI points here, so the admin sees a list they cannot edit.
- **P2:** No add/edit action on this screen at all; no "Kelola di Data Guru" CTA in the empty state.

**Suggested:** merge into one menu, or make this the *public profile* editor (bio/photo) and Data Guru the *account* manager, with a visible link between them.

---

### A9. Eskul and A10. Fasilitas

**Works:** create/edit/delete with image upload.
**Issues:**
- **P1:** `createEskul` **silently renames** a duplicate to `Eskul Baru <random>` instead of rejecting the input — the admin's typed name is lost without consent.
- **P2:** "Hapus Eskul Ini" / "Hapus Fasilitas Ini" sit in the **page header**, far from the item being edited, and use inline `style={{ color:'#ef4444' }}` instead of a danger class. On a 3-item list this deletes the *currently selected* item with no visible association.
- **P2:** Delete is blocked when only one item remains (length ≤ 1) with no explanation.

**Suggested:** catch 23505 and show "Nama sudah dipakai"; per-card kebab menu with Edit/Duplicate/Delete; explain the minimum-item rule.

---

### A11. Galeri

**Works:** create/edit/delete, image upload.
**Issues:**
- **P1:** `updateGallery` writes judul/kategori/tanggal/deskripsi/image_url/rotate/is_active but **not `sort_order`**, and there is no reorder UI even though the column exists → ordering is unmanageable.
- **P2:** Rotation is a raw number input labeled "Miring (derajat, mis. -5)" — no slider, presets, or preview.
- **P2:** Delete uses native `confirm()`; layout uses inline `style={{display:'flex',gap:8}}`.

**Suggested:** drag-and-drop grid writing `sort_order`; rotate presets (−10/−5/0/5/10) with live preview; bulk select + delete; albums by `kategori`.

---

### A12. PPDB — **the biggest functional hole**

**Works:** table of registrations, status update, delete, CSV export.
**Issues:**
- **P0:** **Nothing in the public site writes to `ppdb_registrations`.** `PpdbModal` is a pricing grid with a WhatsApp CTA only — no form; `addPpdbSubmission` is exported but **never called** anywhere. The admin PPDB menu is empty by design.
- **P1:** No search, no filter by status/major/wave, no pagination, no detail view, no edit. **✅ Rev 2 (F3):** search, status filter and pagination shipped (10/page); major/wave filter, detail view and edit remain open.
- **P1:** CSV export emits only 8 columns (no `email`, `gelombang`, address) via `encodeURI` data URI.
- **P2:** `mapPpdb` drops `email` and `gelombang` even though the table stores them.
- **P2:** `App.jsx` passes `preselectedMajorId="tkj"` to `PpdbModal`, which ignores it.

**Suggested:** replace the modal with a 2-step form (identity → major) posting through `addPpdbSubmission`, then show a success screen with the WhatsApp link; add `gelombang` filter and a detail drawer; export full columns; add `ppdb_registrations.created_at` range filter; status workflow `baru → menunggu_verifikasi → diterima/ditolak` with an audit trail.

---

### A13. Pesan (Messages)

**Works:** list, WhatsApp reply, delete.
**Issues:**
- **P1:** No read/unread state even though `suggestions.status` supports `baru/dibaca/ditindaklanjuti`; no search, no pagination. **✅ Rev 2 (F3):** search + pagination shipped (6/page); read/unread remains open.
- **P1:** Public form is **fire-and-forget** (`addContactMessage(...).catch(() => {})` then `window.open`), so a failed insert is invisible and the message is lost; `category` is hardcoded `'Website'`.
- **P2:** No reply-by-email; WhatsApp only. No spam protection (`insert ... with check (true)` for `anon`).

**Suggested:** mark-as-read on open; status chips; search + pagination; surface insert errors in the landing form; add a honeypot/rate limit.

---

### A14. Presensi (AdminAttendance)

**Works:** class + date-range recap, CSV.
**Issues:**
- **P1:** Loads **all** students and up to 5,000 attendance rows, then aggregates client-side; no pagination, no per-day drill-down.
- **P1:** No correction/edit path — if a teacher marks the wrong status, admin cannot fix it.
- **P2:** `persen = (hadir + terlambat) / total` counts late as present (same formula in guru and siswa — policy must be explicit).
- **P2:** CSV uses `;` separator without documenting it; no Excel/PDF.

**Suggested:** server-side recap RPC (`attendance_recap(class_id, from, to)`), day drill-down with editable statuses, separate "Kehadiran" vs "Ketepatan waktu" metrics, export to xlsx.

---

### A15. Ujian (AdminExamSettings)

**Works:** global CBT switch, approve/revoke, admin override, attempt reset, schema hints.
**Issues:**
- **P1:** Loads **all** exams and **all** attempts with no filter or limit.
- **P1:** "Batalkan Persetujuan" is one click, no confirmation.
- **P2:** Row shows three equal-weight buttons → no visual hierarchy between "Details", "Approve", and "Reset".
- **P2:** Reset attempt uses native `confirm()`; no search/sort; no indication of which exams are currently open.

**Suggested:** filter by status (`menunggu/aktif/selesai`), approve with confirm, "open now" badge, bulk approve, and a `count` per exam instead of loading attempts eagerly.

---

### A16. Hosting Guide

**P2:** Documents the obsolete localStorage model and tells admins to run SQL files whose ordering is contradictory (see Part D). Replace with the canonical migration order and a "schema health" checklist.

---

### A17. Data Guru (AdminGuruManager)

**Works:** teacher CRUD, photo upload, account creation via RPC, password reset.
**Issues:**
- **P1:** **No search, no filter, no pagination** — unusable beyond a few dozen rows. **✅ Rev 2 (F3):** search + pagination shipped (8/page); department filter remains open.
- **P1:** **Delete is non-transactional**: `admin_delete_account` runs first, then `teachers.delete`. If step 2 fails, the auth account is gone but the teacher row remains (orphan). Confirm dialog is native `window.confirm` and does not mention that materials/assignments are cascade-deleted and exams are orphaned.
- **P1:** No way to **create an account for an existing teacher**; edit cannot change login email/username; no `is_active` toggle although queries filter on it.
- **P2:** Photo upload happens separately from the RPC, so a failed update leaves an orphan file.

**Suggested:** `admin_delete_teacher(p_teacher_id)` doing both steps in one function with `restrict` when dependents exist; search + department filter + pagination; "Buat Akun" action per row; active/inactive switch; account fields inside the edit modal.

---

### A18. Data Siswa (AdminSiswaManager)

**Works:** student CRUD, class manager (add/edit), account create/reset.
**Issues:**
- **P1:** No search/filter (class/major)/pagination. **✅ Rev 2 (F3):** search + class filter (grouped by tingkat) + pagination shipped (10/page).
- **P1:** **"Kelola Kelas" cannot delete** a class → orphan/duplicate classes accumulate; duplicates are only checked client-side on `nama + tahun_ajaran`.
- **P1:** Account RPC errors are **swallowed silently** (unlike the guru manager the error is ignored), so the admin believes an account was created when it was not.
- **P1:** No bulk import/export — a school-wide roster cannot be entered realistically.
- **P2:** Edit cannot reset the linked account email; no gender/parent/status fields; only digits allowed for NISN.

**Suggested:** CSV/XLSX import with a downloadable template (there is already a question template pipeline to copy), class archive instead of hard delete, surface RPC errors, and a "siswa tanpa akun" filter.

---

### A19. Kelola Akun (AdminAccountManager)

**Works:** list, search, role change, reset password, delete, self/last-admin protection.
**Issues:**
- **P1:** No role filter and no pagination; only search. **✅ Rev 2 (F3):** role filter + pagination shipped (10/page).
- **P1:** Changing role via the inline `<select>` applies **immediately with no confirmation** — one misclick promotes a student to admin.
- **P2:** Delete uses native `confirm()`.

**Suggested:** role filter chips + pagination; "Simpan" button with confirm for role changes; an audit log table (`admin_audit_log`) for role changes/deletes.

---

## Part B — Guru Dashboard (`src/pages/DashboardGuru.jsx`, 2,233 lines)

Tabs: `kelas`, `presensi`, `materi`, `tugas`, `ujian`, `rekap`; mobile nav 3/slide.

### Functional

| # | Severity | Finding |
|---|---|---|
| B1 | **P1** | `loadData` fetches **all** `submissions`, **all** `attempts`, and **all** `questions` (`select('id, exam_id')` just to count per exam). Correctness currently depends entirely on RLS; payload grows with the whole school and every live event re-runs the full load. |
| B2 | **P1** | Teacher not linked (`teachers.profile_id` missing) → `setTeacher(null)`, loading ends, and the page renders an **empty dashboard with no explanation**. There is no blocked state telling the admin what to fix. |
| B3 | **P1** | No realtime for new submissions; only CBT has live events. Grading depends on manual refresh. |
| B4 | **P1** | Submission lifecycle is incomplete: guru can only set `dinilai`; schema allows `revisi`, but neither GradeModal nor the student UI supports it, and `unique(assignment_id, student_id)` makes resubmission impossible (see D5). |
| B5 | **P2** | Root guard `if (loading || !user || role !== 'guru') return null;` → blank white screen while loading (siswa uses `DashboardSkeleton`). **✅ Rev 2:** the guard is split; both `DashboardGuru` and `DashboardSiswa` now render `DashboardSkeleton` inside `.dashboard-shell` during auth load. |
| B6 | **P2** | `Mata Pelajaran` KPI's `onClick` goes to `kelas`, identical to the `Kelas` KPI — a dead navigation target. |
| B7 | **P2** | Hardcoded "SEMESTER GENAP 2026" in the hero. |
| B8 | **P2** | Exam creation requires admin approval, but the teacher only sees a passive note; there is no status badge on the card and no notification when approved. |

### UI/UX

- **P2:** Materi/Tugas/Ujian share `GuruModal` but each form has different field density; Tugas has no rich text or attachment for the brief.
- **P2:** Materi `tipe='teks'` stores the body in `deskripsi` — confusing in the edit form (the "deskripsi" field becomes the content).
- **P2:** No bulk actions in Materi/Tugas lists (publish/unpublish many, delete many).
- **P3:** Pagination exists for Materi/Tugas (PAGE_SIZE 9) but not for Ujian.

### Suggested features

"Tugas baru dikumpulkan" badge + realtime toast, bulk publish, duplicate assignment to another class, grading progress bar per assignment, per-exam question bank reuse, and a "Kelas" tab that shows students of the class with quick links to their submissions.

---

## Part C — Siswa Dashboard (`src/pages/DashboardSiswa.jsx`, 1,524 lines)

Tabs: `dashboard`, `mapel`, `jadwal`, `presensi`, `tugas`, `ujian`.

### Functional

| # | Severity | Finding |
|---|---|---|
| C1 | **P1** | **Subjects are derived only from `schedules`.** Materials/assignments/exams are attached to a subject only if that subject exists in the student's schedule. A class with content but no schedule row sees **nothing**, and the content is invisible with no error. |
| C2 | **P1** | **No resubmission.** `submissions` has `unique(assignment_id, student_id)`; the student inserts once and the UI then only shows "Menunggu nilai". There is no "revisi" state in the UI. |
| C3 | **P1** | **No realtime.** If a teacher opens an exam or publishes an assignment while the student is on the page, nothing appears until a manual reload. Guru has `useExamLiveEvents`; siswa has none. |
| C4 | **P1** | Self-attendance has **no time window**: a student can check in before class starts or at 23:00 for a 07:00 class (it only marks `terlambat` after +10 minutes). No server-side validation. |
| C5 | **P2** | Exam list is gated by `is_active` in the client but approval (`is_approved`) is enforced only by RLS — inconsistent, and the base `supabase_all_in_one.sql` policy omits `is_approved` (see D4). |
| C6 | **P2** | `students.profile_id` has **no unique constraint** in `md/*.sql`; `maybeSingle()` would throw on duplicates and the student portal would silently render empty. `teachers.profile_id` does have one. |
| C7 | **P2** | "Materi Tersedia" KPI and "Mata Pelajaran" KPI both navigate to `mapel` — redundant. |
| C8 | **P2** | No announcements anywhere, although `announcements` exists in the schema and is unused. |
| C9 | **P2** | Hardcoded "SEMESTER GENAP 2026"; exam history shows only status, never the final score (even after grading), which contradicts the "Nilai diumumkan oleh guru" note. |

### Exam runner (`ExamRunner.jsx`)

- Solid: RPC-based `submit_attempt` / `terminate_attempt` / `record_exam_warning`, tab-switch detection, code verification, question shuffle via `question_order`.
- **P1:** `terminateExam` runs on **unmount** — navigating back or a re-render that remounts the tree can terminate an attempt with reason "Meninggalkan halaman ujian".
- **P2:** `questions_safe` is read directly; the view filters `is_active` (and `is_approved` in later versions) but **not by class or session**, so any authenticated student can read questions of any active exam (no answer keys exposed).
- **P2:** No "essay saved as draft" indicator per question; no auto-save feedback.

### Suggested features

Realtime exam/assignment badges, mark "materi selesai dibaca", per-assignment thread with the teacher (feedback already exists), downloadable feedback, "Ujian selesai" result card, offline detection banner before starting an exam.

---

## Part D — Backend: schema, relations, RLS

### D1. Migration drift (root cause of many frontend bugs)

| Issue | Evidence |
|---|---|
| `SETUP_FULL.sql` creates `attendance` **twice** with different unique rules (L1100 and L1418), and `supabase_all_in_one.sql` contains the same section repeated. | `md/SETUP_FULL.sql`, `md/supabase_all_in_one.sql` |
| Base `attempts.status` check allows only `berjalan/dikumpulkan/dinilai`; the app writes `dibatalkan`. A later block drops and recreates the constraint — so it works only if the later block is executed. | `supabase_all_in_one.sql` L223–234 vs L2399–2405 |
| `exams` needs `acak_soal`, `is_approved`, `admin_override`, `waktu_mulai/selesai`, `butuh_kode` — all added by separate files (`cbt_session_guard`, `admin_exam_control`, `exam_code`), each of which also re-defines views/policies. | `md/*.sql` |
| `teachers` needs `department`, `email`, `jam_kerja`, and `sertifikasi` converted `text → jsonb`; `createTeacher` inserts those columns, so a partially migrated DB fails on every create. | `supabase_all_in_one.sql` L924–935; `ContentContext.jsx` L842–859 |
| **Attendance upsert requires a unique constraint on `(student_id, schedule_id, tanggal)`**, but the base table declares `(student_id, class_id, tanggal)`. `PresensiGuru` even has a friendly error for `no unique or exclusion constraint` — proof this has broken in production. | `PresensiGuru.jsx` L31–33, L164–166 |
| `students` has **two identity columns** (`nis` and later-added `nisn`). The whole app uses `nisn`; `nis` is dead. | `supabase_all_in_one.sql` L188, L1154 |

**Fix:** one canonical, ordered migration set (single `supabase/` folder with numbered files), a `schema_migrations` table, and delete the duplicated blocks. Anything the app relies on (`is_approved`, `dibatalkan`, `gambar_url`, `nisn`) must be in the base schema.

### D2. Foreign keys and destructive cascades

| Relation | On delete | Consequence in the app |
|---|---|---|
| `exams.teacher_id → teachers` | **set null** | Deleting a teacher orphanes exams: students still see them if `is_active` and approved, but no teacher can grade/reset. |
| `materials.teacher_id`, `assignments.teacher_id` | **cascade** | Deleting a teacher silently deletes every material and assignment (and, through assignments, all submissions/grades). |
| `classes.major_id → majors` | **cascade** | Deleting a major (CMS Jurusan supports delete) deletes all its classes → `schedules` cascade, **`attendance` cascade (history lost)**, `students.class_id` set null (students stranded). |
| `attendance.class_id → classes` | **cascade** | Same as above; attendance history is destroyed by a class/major delete. |
| `attendance.student_id → students` | cascade | Deleting a student erases their whole attendance history. |
| `submissions.student_id`, `attempts.student_id` | cascade | Deleting a student erases all grades and exam attempts. |
| `assignments.teacher_id` + `submissions.assignment_id` | cascade | Deleting a teacher deletes assignments → submissions → **all student grades for those tasks**. |
| `students.class_id → classes` | set null | Orphan student: can log in but sees an empty LMS. |
| `teachers.profile_id` | unique partial index (good) | — |
| `students.profile_id` | **no unique index found** | Two rows per profile possible; `maybeSingle()` in the student portal breaks. |
| `classes` | **no unique `(nama, tahun_ajaran)`** | Duplicate classes; students/schedules split between them. Only a client-side check exists. |
| `subjects.kode` | not unique | Duplicate subject codes; display-only. |
| `schedules` | no unique `(class_id, hari, jam_mulai)` | Overlapping sessions can be saved. |

**Fix policy:** hard-delete only for content with no dependents. For `teachers`, `students`, `classes`, `majors` use **archive/soft-delete** (`is_active`) or `on delete restrict` plus a guided "move dependents first" flow. Add the missing unique indexes (`students.profile_id`, `classes(nama, tahun_ajaran)`, `schedules(class_id, hari, jam_mulai)`). Never cascade-delete attendance or grades.

### D3. Admin delete flows are non-transactional

`AdminGuruManager` deletes the auth account via RPC, then deletes the `teachers` row in a separate request. Any failure between the two leaves an orphan account or an orphan teacher. `AdminSiswaManager` has the same shape and additionally **ignores the account RPC error**.

**Fix:** single `security definer` RPC per entity (`admin_delete_teacher`, `admin_delete_student`) that validates dependents, deletes both rows in one transaction, and returns a structured error the UI can render.

### D4. RLS inconsistencies (order-dependent)

| # | Severity | Finding |
|---|---|---|
| D4.1 | **P1** | `siswa lihat ujian aktif` is defined **twice**: `using (is_active = true)` and later `using (is_active = true and is_approved = true)`. Which one wins depends on file execution order. |
| D4.2 | **P1** | The attempt-insert policy checks only `is_active` — an unapproved exam can still be attempted via direct API calls. |
| D4.3 | **P1** | `questions_safe` bypasses RLS (view owner) and filters only by exam `is_active`/`is_approved`; it does **not** restrict to the student's class or the current session window. Question text of other classes is readable by any authenticated student. |
| D4.4 | **P2** | Storage `tugas` policy allows **any** teacher (`my_teacher_id() is not null`) to read **any** file in the bucket, not just their students' submissions. Paths are guessable (`<nisn>/<assignment_id>-<timestamp>.<ext>`). |
| D4.5 | **P2** | `suggestions` and `ppdb_registrations` accept anonymous inserts with `with check (true)` → no rate limit/honeypot, spam goes straight into the admin inbox. |
| D4.6 | **P2** | `site_settings` is readable by `anon` — fine for branding, but it must never hold admin secrets (see A0.2). |
| D4.7 | **P2** | `students` has no unique `profile_id` (C6), so `my_class_id()` can resolve unpredictably when duplicates exist. |

### D5. Grade/submission lifecycle is broken end-to-end

`submissions.status` supports `dikumpulkan | dinilai | revisi`, and `unique(assignment_id, student_id)` forbids a second row. GradeModal only ever writes `dinilai`. Therefore:

1. Teacher cannot request a revision (no UI).
2. Student cannot resubmit (unique violation; only `INSERT` policy exists, no student `UPDATE` policy).
3. The `revisi` status is dead code.

**Fix (pick one):** (a) add a student `UPDATE` policy limited to `status = 'revisi'` and `student_id = mine`, plus "Perbaiki & kirim ulang" in the UI and a "Minta revisi" action for the teacher; or (b) drop `revisi` and provide a teacher-initiated `delete_submission` RPC.

### D6. Unused / orphan schema objects

- `announcements`, `grades`, `videos`, `lab_modules` are defined but **never used** by any page (no query found).
- `classes.wali_kelas_id` is added but never read/written.
- `students.nis` is superseded by `nisn`.
- `addPpdbSubmission` and `ContactAndPPDB.jsx` are dead code (`ContactAndPPDB` references an undefined `SCHOOL_INFO` and would crash if mounted).
- `dist/` is committed alongside `src/` — deploy artifacts in the repo.

---

## Part E — Prioritized Fix Plan

> **Status 22 Oct 2026:** item **#9** (search/filter/pagination) and the P3 **dark-mode contrast pass** are implemented — see **Part F**. Everything listed below that is not in Part F is still open.

### Sprint 1 — P0 (stop the bleeding)

1. Remove the CMS PIN gate, delete `mapan2026`, remove the hint strip (A0.1); remove the PIN field (A0.2).
2. Build the real PPDB form → `addPpdbSubmission` → success screen; or hide the PPDB menu until it exists (A12).
3. Either implement `resetToDefaults` as an `admin_reset_content()` RPC with typed confirmation, or delete the button (A0.3).
4. Fix `overview` "Terbaru" (`slice(0, 5)`), and relabel Backup/Restore + include gallery/PPDB/messages/`sort_order` (A0.4, A1).
5. Change `exams.teacher_id` to `restrict` (or soft-delete teachers) so teacher deletion cannot orphan live exams (D2).
6. Decide the submission lifecycle: revision path or explicitly no-resubmit (D5).
7. Add the missing unique indexes: `students.profile_id`, `classes(nama, tahun_ajaran)` (D2).

### Sprint 2 — P1 (make it usable at scale)

8. One canonical migration set; drop duplicate blocks; rebase `attendance` unique key and `attempts.status` (D1).
9. Search + filter + pagination for Data Guru, Data Siswa, PPDB, Pesan, Akun (A12, A13, A17–A19).
10. Transactional delete RPCs + visible error handling in both managers (D3).
11. Bulk import/export students (CSV/XLSX) and class archive instead of hard delete (A18).
12. Scope guru queries: `submissions` by the teacher's assignments, `attempts` by the teacher's exams, question counts via `head: true` count queries (B1).
13. Canonical RLS: one `is_approved` exam policy, attempt insert checks approval + session, `questions_safe` filters by class and session (D4.1–D4.3).
14. Fix `updateMajors` to match by `id` only; catch 23505 in `createEskul` (A7, A9).
15. Attendance: server-side recap RPC, day drill-down, admin correction, define "late counts as present" policy (A14).
16. Add realtime for siswa (exam published/opened) and for guru (new submission) (B3, C3).
17. Surface contact-form insert errors; add honeypot/rate limit (A13, D4.5).
18. Fix `AdminSiswaManager` swallowed RPC errors; add "create account for existing teacher/student" (A17, A18).

### Sprint 3 — P2 (consistency & polish)

19. Replace every `alert()/confirm()` with the existing `GlassConfirmModal` + a toast queue (A0.6).
20. Remove inline styles; move destructive header buttons into per-card kebab menus; add a real danger button class (A9, A11).
21. Persist `activeTab` in the URL; group 19 tabs into 5 sections; fix mobile nav labels/“More” sheet (A0.7–A0.10).
22. Gallery drag-reorder (`sort_order`) + rotate presets with preview (A11).
23. Dirty-state guard + "unsaved changes" badge (A0.5).
24. Unify guru counts to `profiles`; fix the two "Guru" menus (A1, A8).
25. Replace hardcoded semester labels and fake status chips with real config (A0.8, B7, C9).
26. Add realtime badge/toast and blocked-state screens for unlinked teacher/student rows (B2, B5, C6).
27. Clean dead code and unused tables (D6); move `dist/` out of version control.

### P3 — nice to have

Announcements, audit log, question bank reuse, bulk publish, dashboard "needs attention" strip, per-field restore-default, command palette. *(Dark-mode contrast pass on the glass panels: **done in Rev 2** — F1/F2.)*

---

## Part F — Implementation Log (22 Oct 2026)

Second pass on top of the audit: close the visual-consistency findings and the two backlog items that could be done without schema changes. **22 files touched** (CSS + JSX). `npm run build` passes; the only warning is the pre-existing 1.8 MB main-chunk notice.

### F1. Glass reskin — cards, modals, dropdowns (fixes the "masih biru / putih di darkmode" findings)

The recurring root cause: panels that live **outside** `.dashboard-shell` (portal modals) or that were authored before the token layer still paint literal `#fff` / `#e2e8f0` / `#2563eb`, so they never responded to `html.dark`.

| Area | File | What was done |
|---|---|---|
| Data Guru, Data Siswa, Kelola Akun — **every** add/edit/delete modal, reset-password modal, class-assignment modal, all inputs, selects, badges, photo picker, class table, search bar | `src/components/AdminPeopleManager.css` | Appended a `GLASS RESKIN` block (~370 lines) for all `.apm-*` selectors. Modals portal to `document.body`, so **explicit** light/dark literals were used instead of tokens: light `rgba(255,255,255,0.82)` + `blur(26px)`, dark `rgba(24,26,32,0.82)` + `rgba(255,255,255,0.14)` border. Previously this file had **zero** dark rules despite serving 3 admin menus. |
| Pagination bar | `src/components/ui/Pagination.css` | Rewritten: token-driven glass buttons, active page = accent orange, mobile stacked layout. |
| Skeleton / shimmer | `src/components/ui/Skeleton.css` | Rewritten: theme-aware surfaces, glass panel classes, dark variants, reduced-motion guard. |
| Presensi Guru | `src/components/guru/PresensiGuru.css` | Appended glass + dark block for `pgr-*` cards, summary tiles, buttons, recap bar, alerts. |
| Presensi Siswa | `src/components/siswa/PresensiSiswa.css` | Appended glass + dark block for `psr-*`. |
| Submission (upload tugas) modal | `src/components/siswa/SubmissionModal.css` | Appended glass + dark block for `sbm-*`, incl. dropzone. |
| Material viewer modal | `src/components/siswa/MaterialViewerModal.css` | Appended glass + dark block for `mvm-*`. |
| Statistik — chart cards | `src/components/AdminAnalytics.css` | `.analytics-chart-card` switched from solid `#fff` to `var(--card-bg)` glass; dark states for `.analytics-error` / `.analytics-empty`. |
| Bank soal modal (guru) | `src/components/guru/ExamQuestionsModal.css` | Dark block for `.eqm-pane/-item/-input/-tab/-drop*/-import-preview/-cancel`. |
| Rekap ujian kelas (guru) | `src/components/guru/ExamClassRecap.css` | `.ecr-card` / `.ecr-table-wrap` / `.ecr-mcard` / `.ecr-btn` glass + dark; sticky name column given an opaque dark surface so it does not smear. |
| CMS fields | `src/components/AdminCMSDashboard.css` | Tokenised `input[type="color"]`, logo preview, `.inline-table-input option`; new sidebar affordance (F4). |

#### Blue removal

| Where | Before | After |
|---|---|---|
| `.eqm-btn.is-csv` (Export CSV) | `#2563eb` blue | `var(--accent)` orange family |
| `.ecr-stats .is-avg` (Rata-rata) | blue chip | neutral slate — the value is not interactive, blue implied a link |
| `.ecr-table td.is-running`, `.ecr-mcard … .is-running` | blue tint | amber tint |
| Skeleton `glow` variant | blue halo | orange halo (matches `--ps-accent`) |
| `Pagination` active page | teal `#0f766e` (light only) | `#e8702a` light / `#fb923c` dark, dark text on dark active |

**Kept on purpose (semantic, not decorative):** attendance status tints (`is-hadir / is-terlambat / is-izin / is-sakit / is-alpa`) and the `tone="info"` icon in `GlassConfirmModal`. They carry meaning; only their dark-mode luminance was corrected.

### F2. Contrast / invisible text

| Defect | Cause | Fix |
|---|---|---|
| Dropdown options white-on-white in dark mode | Native `<option>` inherits the dark text colour but the OS paints the popup using the element background | Explicit `option` / `optgroup` rules in `.apm-select` and `.inline-table-input` (dark: `#1b202b` bg, `#e2e8f0` text) |
| Pagination bar a white slab in dark mode | File was 100 % light-only | `html.dark` fallbacks on every `.pgn-*` part |
| Skeleton blocks brighter than the card in light mode | Inline `rgba(255,255,255,0.04)` baked into `DashboardSkeleton` | Inline styles removed; `--skeleton-bg` is `rgba(15,23,42,0.08)` in light, `rgba(255,255,255,0.07)` in dark |
| Status numbers unreadable on dark cards (`pgr-sum-*`) | Dark text on a dark tinted pill | Per-status light hues: hadir `#6ee7b7`, terlambat `#fcd34d`, izin `#93c5fd`, sakit `#c4b5fd`, alpa `#fca5a5` |
| Modal helper text, error box, hint, `code` | Fixed `#64748b` / light pink that vanishes on dark glass | Re-tinted per theme in the `apm-*` block |
| Yellow-on-yellow warnings | Literal `#f59e0b` text on an amber tint | Kept the hue, darkened the light-mode text to `#b45309` and lightened the dark-mode text to `#fcd34d` |

### F3. Search + pagination (Part E item #9)

| Surface | Search fields | Extra filter | Page size |
|---|---|---|---|
| Data Guru (`AdminGuruManager.jsx`) | nama, gelar, jabatan, departemen, email | — | **8** |
| Data Siswa (`AdminSiswaManager.jsx`) | NISN, nama, kelas, no. HP, status akun | kelas (grouped by tingkat via `optgroup`) | **10** |
| Kelola Akun (`AdminAccountManager.jsx`) | email, nama | role (admin/guru/siswa) | **10** |
| PPDB (`AdminCMSDashboard.jsx`) | nama, NISN, jurusan, asal sekolah, HP | status | **10** |
| Pesan (`AdminCMSDashboard.jsx`) | nama, kategori, isi pesan, email, HP | — | **6** |

Implementation details:

- Filtering is a `useMemo` over the already-loaded rows — no extra queries, so it works offline and instantly. Toolbar shows `n dari total <entity>` so the effect of the filter is legible.
- Page is **clamped**, not reset by an effect: `const currentPage = Math.min(page, pageCount)`. Deleting the last row of the last page can never leave the table blank.
- Each page slice is `filtered.slice((currentPage-1)*PAGE_SIZE, currentPage*PAGE_SIZE)`; `Pagination` is hidden automatically when `pageCount === 1`.
- Empty state text now distinguishes "belum ada data" from "tidak ada hasil untuk pencarian ini".
- **Regression caught by lint and fixed:** the PPDB/Pesan filters were first written as `useMemo` **below** the `contentLoading` early return, which violates rules-of-hooks and would throw *"Rendered more hooks than during the previous render"* the moment the CMS finished loading. They are now plain derived values (no hook), so the ordering hazard is gone for good. `oxlint` reports 0 errors.

### F4. Sidebar affordance — "masih ada menu di bawah"

The admin sidebar is 80 px wide, collapses to icons, and hides its scrollbar (`scrollbar-width: none`), so the 19 menu items silently truncated below the fold with no cue.

- New sticky `.cms-sidebar-more` button pinned to the bottom of `<aside>`, glass surface (`var(--header-bg)`), accent-coloured chevron with a slow bounce.
- Visibility is **measured**, not guessed: `remaining = el.scrollHeight - el.scrollTop - el.clientHeight`; the button appears only when `remaining > 12` px.
- The label counts the hidden items — `"N menu lagi"` — by comparing each `.cms-nav-item` `getBoundingClientRect().top` against the sidebar's bottom edge.
- Click ➜ `scrollBy({ top: max(140, clientHeight * 0.6), behavior: 'smooth' })`, so it walks down one screenful per click and disappears at the end.
- Re-measured on `scroll`, `resize`, `ResizeObserver`, and whenever `activeTab` changes (a tab switch can move the highlight and change the offset). All listeners are torn down in the effect cleanup.
- On desktop (`min-width: 1024px`) the text label is hidden until the sidebar is hovered, so the icon rail stays 80 px.

### F5. Skeleton / shimmer

Shared primitives live in `src/components/ui/Skeleton.{jsx,css}` — variants `pulse`, `shimmer`, `glow`, `glass`.

| View | Component used | Notes |
|---|---|---|
| `pages/DashboardAdmin.jsx` | `DashboardSkeleton cards={4} showHero` | Was a bare spinner / null render on first paint. Wrapped in `.dashboard-shell` so the gradient background does not flash. |
| `pages/DashboardGuru.jsx`, `pages/DashboardSiswa.jsx` | `DashboardSkeleton cards={4} showHero` | The root guard was split: `loading` now renders the skeleton instead of `return null`, so the auth handshake no longer shows a white screen (B5). |
| `AdminCMSDashboard.jsx` (`contentLoading`) | `DashboardSkeleton cards={4} showHero` | Same shell wrapper (`admin-cms-overlay cms-fullpage-wrapper dashboard-shell`) — prevents the white flash before the CMS mounts. |
| `AdminAttendance.jsx` | `ListSkeleton rows={6} height={46}` | Replaces the "Memuat data…" text row. |
| `AdminExamSettings.jsx` | `TableSkeleton rows={4} template="1.5fr 1fr 130px 130px 150px"` | Column template mirrors the real exam table. |
| `AdminAnalytics.jsx` | `DashboardSkeleton cards={4} showHero={false}` | Chart area keeps its own placeholder. |
| Data Guru / Data Siswa / Kelola Akun | `TableSkeleton` with a per-table `template` | Toolbar suppressed (`withToolbar={false}`) because the real toolbar is already rendered above. |

Added `TableSkeleton` and `ListSkeleton` exports so future tables inherit the same rhythm instead of rolling their own `div` shimmer. All skeleton animation is disabled under `prefers-reduced-motion: reduce`.

### F6. Deliberately not changed

- **`GlassConfirmModal` `tone="info"`** stays blue — it is the semantic "information" tone, not a stray accent. Converting it would make info/confirm indistinguishable.
- **Exam shells (`eqm-*`, `ecr-*`)**: only the identifiers reachable by search were converted. A visual QA pass over the full tryout → rekap flow is still recommended before calling dark mode "done" there.
- **No schema, RLS, or data-layer changes** — nothing from Part D was touched; the blockers in Part A/B/C/D remain open.
- **`alert()` / `confirm()`** replacement (item #19) was out of scope for this pass.

### F7. Change set

```
src/components/AdminAccountManager.jsx      src/components/AdminCMSDashboard.css
src/components/AdminAttendance.jsx          src/components/AdminCMSDashboard.jsx
src/components/AdminExamSettings.jsx        src/components/AdminAnalytics.css
src/components/AdminAnalytics.jsx           src/components/AdminPeopleManager.css
src/components/AdminGuruManager.jsx         src/components/guru/PresensiGuru.css
src/components/AdminSiswaManager.jsx        src/components/guru/ExamQuestionsModal.css
src/components/ui/Skeleton.jsx              src/components/guru/ExamClassRecap.css
src/components/ui/Skeleton.css              src/components/siswa/PresensiSiswa.css
src/components/ui/Pagination.css            src/components/siswa/SubmissionModal.css
src/pages/DashboardAdmin.jsx                src/components/siswa/MaterialViewerModal.css
src/pages/DashboardGuru.jsx                 src/pages/DashboardSiswa.jsx
```

### F8. Verification

Automated:

| Check | Result |
|---|---|
| `npm run build` | ✅ `built in 5.69s` (only the pre-existing >500 kB chunk warning) |
| `npm run lint` (oxlint, 111 files) | ✅ 0 errors · 1 pre-existing warning: `backgrounds/LightTunnel.jsx:283` writes a ref during render — unrelated to the dashboards |

Still needs a human pass in the browser (not covered by the build):

| Check | Expected |
|---|---|
| Light mode — modals over the page gradient | 82 % white glass keeps text legible on any background |
| Dark mode — modals, dropdown options, pagination | No white slab, no white-on-white `<option>` |
| Paging with 0 / 1 / many rows, after delete | Page clamped, control hidden at `pageCount === 1` |
| Sidebar 19 items at 1080p and 768 px tall | Affordance appears only when content overflows, counts correctly, disappears at the bottom |
| Skeleton on throttled network | Same radius/shape as the content it replaces, no layout shift |

### F9. Audit-ID status

Single source of truth for "is it fixed?". ✅ = closed in Rev 2, ◐ = partially closed, ⬜ = still open.

| Audit ID | Finding | Status | Where |
|---|---|---|---|
| A0.11 *(new)* | Admin sidebar hides menus below the fold with no cue | ✅ | F4 |
| A12 · P1 | PPDB search / status filter / pagination | ◐ (10/page; major + wave filter, detail view, edit still open) | F3 |
| A13 · P1 | Pesan search + pagination | ◐ (6/page; read/unread state still open) | F3 |
| A17 · P1 | Data Guru search + pagination | ◐ (8/page; department filter still open) | F3 |
| A18 · P1 | Data Siswa search + class filter + pagination | ✅ (10/page) | F3 |
| A19 · P1 | Kelola Akun role filter + pagination | ✅ (10/page) | F3 |
| B5 | Blank white screen while auth loads (guru) | ✅ (fixed for guru **and** siswa) | F5 |
| Part E · P3 | Dark-mode contrast pass on glass panels | ✅ | F1 / F2 |
| A0.1–A0.4 | PIN gate, non-functional PIN, reset no-op, partial backup | ⬜ | — |
| A1, A8 | Two "Guru" menus / wrong KPI counts | ⬜ | — |
| A7, A9–A11 | Major code matching, silent eskul rename, gallery ordering | ⬜ | — |
| A14, A15 | Attendance recap, exam filters / bulk approve | ◐ (A15: search + status filter + 8/page shipped in Rev 3; bulk approve still open. A14 untouched) | G3 |
| B1–B4, B6–B8 | Guru query scoping, blocked state, realtime, lifecycle | ⬜ | — |
| C1–C9 | Siswa subject derivation, resubmission, realtime, windows | ⬜ | — |
| D1–D6 | Schema migrations, constraints, RLS, transactionality | ⬜ | — |
| Part E · #19 | Replace `alert()` / `confirm()` with modal + toast | ⬜ | — |

Nothing in Part D was touched by this pass: **no schema, RLS, RPC, or data-layer change**. Everything marked ⬜ above is still a real defect, not a documentation gap.

---

## Part G — Revision 3 · Re-audit (22 Oct 2026)

Rev 2 fixed what the first pass found. Rev 3 re-ran the same six checks from scratch with a stricter method, then fixed the residue. The re-scan was scripted, so the result is exhaustive rather than sampled.

### G0. Re-scan method

| Check | How |
|---|---|
| Non-glass surfaces | Every `*.css` under `src/components/**` and `src/pages/**` parsed for `background: #fff/#ffffff/#f8fafc/#f1f5f9/#fff7ed/#fffbeb` outside `html.dark`/`:hover`/`::`/`:focus` blocks |
| Dark-mode coverage | For each such selector, its classes were looked up in the same file's `html.dark` rules **and** in `portal-shell.css`; anything with no dark counterpart at all was treated as an offender |
| Invisible text | Same sweep for `color: #0f172a/#111827/#1e293b/#334155/#475569/#64748b` without a dark counterpart |
| Yellow text | `color: #facc15/#fbbf24/#eab308/#fde047/#fcd34d/#ffd700` audited one by one; all remaining are `html.dark`-scoped status colours, which is correct |
| Search / pagination | Grep for `PAGE_SIZE`, `Pagination`, `search`, `.slice(` per list component |
| Skeleton | Grep for `ui/Skeleton` imports and `loading ?` branches per page and modal |
| Dead code | Every CSS class cross-checked against JSX `className` strings; every component cross-checked against `import` statements |

### G1. Glass + dark mode — components that had **zero** dark rules

These were the real offenders: not overridden by `portal-shell.css`, and rendered in both themes.

| File | Before | After |
|---|---|---|
| `siswa/ExamRunner.css` | 15 solid `#fff` surfaces, `#f1f5f9` fullscreen canvas, 0 dark rules — the entire CBT screen stayed white in dark mode | Light: translucent white + `blur(16px)`; Dark: `#0b0e14` canvas with orange/blue radial glow, `rgba(255,255,255,.045)` surfaces; option/nav states re-toned (`is-answered` → mint, `is-current` → orange, `is-active` → peach); image canvas deliberately kept `#fff` so diagrams stay readable |
| `guru/GradeModal.css` | 4 solid surfaces, 0 dark rules | Glass panes (`rgba(255,255,255,.78)` / warm `rgba(255,247,237,.86)` for the form pane), dark surfaces, dark inputs, dark focus ring, badge/alerts re-toned |
| `guru/ExamCodeModal.css` | 3 solid surfaces, 0 dark rules | Glass code box, dark rows/alerts, teal code chip (`rgba(16,185,129,.14)` / `#6ee7b7`), switch track |
| `guru/AssignmentSubmissionsModal.css` | 1 solid surface, 0 dark rules | Dark rows, summary chips, avatar, badges, empty state |
| `ExamAttemptsModal.css` | 2 solid surfaces, 0 dark rules | Dark rows + `is-danger` row, note/alert, icon tones, reset button, empty state |
| `ui/AppModal.css` (shared shell for the four modals above) | Solid `#0f172a` dialog in dark, solid `#f8fafc` head/foot in light | Light: `rgba(255,255,255,.88)` + `blur(26px)`; Dark: `rgba(18,21,28,.86)` + `blur(26px)`; head/foot translucent in both themes; `.gm-head-icon` gained a dark rule |
| `ExamRecapCard.css` | 3 pastel badges + 4 muted text rules with no dark rule (the card itself was already covered by `portal-shell.css`) | Badges → translucent tint + light text; `erc-no-match`/`erc-foot`/`erc-empty` → `#94a3b8`; `erc-foot-icon` → `#fca5a5`; `td.is-note` → `#fbbf24` |
| `AdminPeopleManager.css` | `.apm-class-list-head h5` stayed `#0f172a` in dark (invisible heading in the class-list modal) | `#f8fafc`; count `#94a3b8`; table border translucent |
| `guru/ExamQuestionsModal.css` | `.eqm-label` `#64748b` in dark (~4.4:1) | `#94a3b8` |
| `pages/DashboardGuru.css` | `.guru-class-day` `#ea580c` on a dark card (~3.2:1) | `#fb923c` in dark |

### G2. Contrast

No yellow-on-white or white-on-white text survived the scan. The only non-dark-scoped yellow was the `#fff7ed` icon chip inside `AppModal` (now `rgba(234,88,12,.16)` + `#fb923c` in dark). Every `#fbbf24/#fcd34d` left in the tree is a `html.dark`-scoped status colour on a dark tint — intentional.

### G3. Search / filter / pagination

| Surface | Before | After |
|---|---|---|
| `AdminExamSettings` — “Daftar Ujian dari Guru” (A15) | No search, no filter, no paging; header just said `N ujian` | Search over title / mapel / guru, status filter (Semua · Tampil ke siswa · Menunggu persetujuan · Draft), `8` per page, dedicated “no match” state, page resets on every filter change. New `.aes-toolbar` styles with explicit dark rules |
| `ExamRecapCard` — recap table (A15) | Search + 5 filters, but all rows rendered at once (hundreds in admin) | `15` per page, row numbers continue across pages, “Total X dari Y pengerjaan” footer, page resets on filter/reset |

Already sufficient and left alone: `AdminGuruManager` (8/page), `AdminSiswaManager` (10/page), `AdminAccountManager` (10/page), `AdminCMSDashboard` PPDB (10/page) & Pesan (6/page), `AdminAttendance` (search + class + date range), `DashboardGuru` (9/page).

### G4. Deliberately not restyled — dead code found by the re-scan

These have **no JSX reference at all**, so restyling them would only hide the real problem:

| Kind | Names |
|---|---|
| Dead CSS classes | `guru-sub-card`, `timeline-item-card`, `btn-browse-file`, `lib-material-card`, `guru-materi-row`, `siswa-file-drop`, `siswa-submit-input`, `siswa-cancel-btn`, `attendance-verified-pill`, `att-badge-calendar`, `uploaded-file-tag`, `bnsp-readiness-pill` — all still carry solid white/pastel backgrounds in `DashboardGuru.css`, `DashboardSiswa.css`, `DashboardSiswaModular.css` |
| Dead components | `src/components/AdminGatewayModal.jsx` (its only reference in the whole tree is its own `import './AdminGatewayModal.css'`), `src/components/StudentLmsModal.jsx` (same pattern) |

Recommendation: delete the blocks/components in a dedicated cleanup commit so the next audit does not re-flag them. Deleting CSS is out of scope for a UI pass because a typo in a `className` elsewhere could silently resurrect the rule.

### G5. Confirmed already safe (avoided ~600 lines of duplicate overrides)

`src/styles/portal-shell.css` already carries **168** distinct `html.dark .dashboard-shell .<class>` rules. Verified programmatically that these cover every solid white background and dark text rule in `DashboardGuru.css`, `DashboardSiswa.css` and `DashboardSiswaModular.css` — including `.kpi-card`, `.siswa-tab-btn`, `.siswa-nav-tabs`, `.guru-item-*`, `.guru-task-card`, `.guru-wide-card`, `.siswa-day-*`, `.siswa-feedback-box`, `.siswa-exam-note`, `.siswa-section-title`, `.siswa-task-score`, and 11 `.erc-*` selectors. Their hardcoded light values are therefore harmless and were left untouched.

### G6. Change set (Rev 3)

```
src/components/siswa/ExamRunner.css                 +159
src/components/guru/GradeModal.css                     +100
src/components/ExamAttemptsModal.css                    +81
src/components/guru/ExamCodeModal.css                   +79
src/components/guru/AssignmentSubmissionsModal.css      +67
src/components/ExamRecapCard.css                         +35
src/components/ui/AppModal.css                          +25 −7
src/components/AdminPeopleManager.css                    +13
src/components/guru/ExamQuestionsModal.css               +4
src/pages/DashboardGuru.css                              +5
src/components/AdminExamSettings.css                    +112
src/components/AdminExamSettings.jsx                     +67 −3
src/components/ExamRecapCard.jsx                         +26 −7
```

### G7. Verification

| Check | Result |
|---|---|
| `npm run lint` (oxlint, 111 files) | ✅ 0 errors · 1 pre-existing warning (`backgrounds/LightTunnel.jsx:283` ref-during-render, untouched) |
| `npm run build` | ✅ `built in 4.97s` warm / `15.67s` cold, only the pre-existing >500 kB chunk warning |
| Dark-mode CSS coverage | ✅ every dashboard selector with a solid light background or dark text now resolves to a dark rule (scripted check returns only the dead classes listed in G4) |

Still open after Rev 3 (unchanged from F9, minus A15): A0.1–A0.4, A1/A8, A7/A9–A11, A14, B1–B4/B6–B8, C1–C9, D1–D6, Part E #19 (replace `alert()`/`confirm()`), and the bulk-approve half of A15. No backend, schema, RLS or data-layer change was made in this revision.

---

## Appendix — Evidence Index

| Area | File |
|---|---|
| Admin shell, 19 tabs, PIN gate, overview lists | `src/components/AdminCMSDashboard.jsx` |
| Admin managers | `src/components/AdminGuruManager.jsx`, `AdminSiswaManager.jsx`, `AdminAccountManager.jsx` |
| Admin attendance / exams / analytics | `src/components/AdminAttendance.jsx`, `AdminExamSettings.jsx`, `AdminAnalytics.jsx` |
| Data layer, mappings, reset/backup | `src/context/ContentContext.jsx` |
| PPDB modal (no form) | `src/components/PpdbModal.jsx` |
| Contact form (fire-and-forget) | `src/landing/components/Kontak.jsx` |
| Guru portal | `src/pages/DashboardGuru.jsx` + `src/components/guru/*` |
| Siswa portal | `src/pages/DashboardSiswa.jsx` + `src/components/siswa/*` |
| Mobile nav | `src/components/MobileBottomNav.jsx` |
| Glass/dark reskin (Part F) | `AdminPeopleManager.css`, `guru/PresensiGuru.css`, `guru/ExamQuestionsModal.css`, `guru/ExamClassRecap.css`, `siswa/PresensiSiswa.css`, `siswa/SubmissionModal.css`, `siswa/MaterialViewerModal.css`, `AdminAnalytics.css`, `AdminCMSDashboard.css` |
| Skeleton system (Part F) | `src/components/ui/Skeleton.jsx`, `src/components/ui/Skeleton.css`, `src/components/ui/Pagination.css` |
| Glass/dark reskin (Part G) | `siswa/ExamRunner.css`, `guru/GradeModal.css`, `guru/ExamCodeModal.css`, `guru/AssignmentSubmissionsModal.css`, `ExamAttemptsModal.css`, `ui/AppModal.css`, `ExamRecapCard.css`, `AdminPeopleManager.css`, `guru/ExamQuestionsModal.css`, `pages/DashboardGuru.css` |
| Search/pagination (Part G) | `AdminExamSettings.jsx` + `AdminExamSettings.css`, `ExamRecapCard.jsx` |
| Theme token layer (source of truth for dark mode) | `src/styles/portal-shell.css` — 168 `html.dark .dashboard-shell .*` rules |
| Schema / RLS | `md/supabase_all_in_one.sql`, `SETUP_FULL.sql`, `supabase_cbt_session_guard.sql`, `supabase_attendance.sql`, `supabase_exam_code.sql`, `supabase_admin_management.sql`, `supabase_fix_admin_crud.sql` |
