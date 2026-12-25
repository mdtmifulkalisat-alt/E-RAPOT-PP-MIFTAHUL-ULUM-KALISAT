# Security Specification — E-Raport PP Miftahul Ulum Kalisat

## 1. Data Invariants
1. Only authenticated, email-verified users (`request.auth != null && request.auth.token.email_verified == true`) can write data.
2. Users cannot self-assign privileged roles (`admin`, `kepala`, `ustaz`, `wali`). New profiles default strictly to `santri`, except the bootstrapped verified admin email (`mdtmifulkalisat@gmail.com`).
3. `userProfiles/{uid}` contains email PII; reads are restricted to the owner (`request.auth.uid == uid`) or `isAdmin()`.
4. `teachers/{teacherId}` contains phone PII; reads are restricted to staff (`admin`, `kepala`, `ustaz`, `wali`). Non-staff read homeroom teacher names from `classes/{classId}.waliName`.
5. `students/{studentId}`, `grades`, `akhlak`, `attendance`, `records`, and `waliNotes` are readable strictly by staff OR by the student whose `userProfiles/{uid}.linkedId` matches the document's `studentId` (or document ID for `students`).
6. When `settings/global.raportLocked == true`, non-admin staff cannot create or modify `grades`, `akhlak`, or `attendance`.
7. Document IDs must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters.
8. Every string field enforces strict `.size()` limits; numeric scores enforce `0 <= val <= 100`; absence counts enforce `0 <= val <= 365`.
9. Every `create` enforces `hasAll` and `hasOnly` (no shadow/ghost fields); every `update` runs `isValid[Entity](incoming())` and `affectedKeys().hasOnly(...)`.
10. Timestamp fields (`createdAt`, `updatedAt`) match `request.time` on write, and `createdAt` is immutable on update.
11. `auditLogs/{logId}` are append-only by staff (`actorUid == request.auth.uid`); updates and deletes by non-admins are denied.
12. `classes`, `subjects`, and `announcements` contain no PII and are readable by authenticated users.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Self-Assigned Admin Profile**: `POST /userProfiles/attacker { uid: "attacker", email: "a@b.com", displayName: "X", role: "admin", linkedId: "", createdAt: now, updatedAt: now }` -> `PERMISSION_DENIED`.
2. **Unverified Admin Email Spoof**: Request with `email: "mdtmifulkalisat@gmail.com", email_verified: false` writing `/settings/global` -> `PERMISSION_DENIED`.
3. **Shadow Field Injection on Student**: `POST /students/s99 { ...validStudent, isVerified: true }` -> `PERMISSION_DENIED`.
4. **Oversized Document ID Poisoning**: `POST /subjects/{1500_char_id}` -> `PERMISSION_DENIED`.
5. **Out-of-Range Grade Score**: `POST /grades/s1_m1_Ganjil { ..., uas: 150 }` -> `PERMISSION_DENIED`.
6. **Grade Edit While Raport Locked**: Staff (`ustaz`) updates `/grades/s1_m1_Ganjil` when `settings/global.raportLocked == true` -> `PERMISSION_DENIED`.
7. **Student Reads Another Student PII**: Santri linked to `s1` calls `GET /students/s2` -> `PERMISSION_DENIED`.
8. **Student Scrapes Teachers Collection**: Santri calls `LIST /teachers` -> `PERMISSION_DENIED`.
9. **Audit Log Tampering**: Staff updates or deletes `/auditLogs/l1` -> `PERMISSION_DENIED`.
10. **Forged Actor UID in Grade**: Ustaz writes `/grades/s1_m1_Ganjil` with `updatedBy: "other_uid"` -> `PERMISSION_DENIED`.
11. **Forged Timestamp**: Client writes `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time` -> `PERMISSION_DENIED`.
12. **Role Escalation via Update**: Santri calls `UPDATE /userProfiles/{ownUid}` changing `role` to `"kepala"` -> `PERMISSION_DENIED`.
