# Learning Platform — Codex Prompt Pack

Kumpulan prompt Codex untuk membangun Digital Learning & Mentoring Platform secara bertahap.

## Isi folder

| File | Kegunaan |
|---|---|
| `00-master-instructions.md` | Instruksi utama yang menjadi konteks tetap Codex selama project |
| `01-phase-0-documentation-audit.md` | Audit dokumentasi dan ekstraksi dokumen Markdown kanonis |
| `02-phase-1-project-foundation.md` | Setup fondasi project dan tooling |
| `03-phase-2-authentication-authorization.md` | Google authentication, user identity, RBAC |
| `04-phase-3-learning-catalog-management.md` | Program, class/cohort, course, curriculum, content |
| `05-phase-4-order-payment-entitlement.md` | Checkout, payment, enrollment, entitlement |
| `06-phase-5-learner-experience.md` | Catalog, My Learning, lesson player, progress |
| `07-phase-6-tutor-experience-and-qa.md` | Tutor workflows, scheduling, quality gates dan QA |

## Cara menggunakan

1. Simpan dokumentasi produk `Learning_Platform_Product_Documentation_v1.0.docx` di repository, misalnya:
   `docs/reference/Learning_Platform_Product_Documentation_v1.0.docx`
2. Buka repository di Codex.
3. Berikan `00-master-instructions.md` sebagai instruksi utama.
4. Jalankan prompt fase secara berurutan. Mulai dari Phase 0.
5. Review hasil setiap fase sebelum menjalankan fase berikutnya.

## Aturan penting

- Jangan menjalankan semua fase sekaligus.
- Jangan mulai implementasi sebelum Phase 0 selesai dan hasil dokumentasi direview.
- Dokumen produk adalah sumber kebenaran. Jika ada konflik, tandai dan minta keputusan; jangan mengarang aturan bisnis.
- Keputusan yang belum ditetapkan harus tetap berstatus `TBD`.
- Implementasikan secara incremental, dengan test dan dokumentasi pada setiap fase.
