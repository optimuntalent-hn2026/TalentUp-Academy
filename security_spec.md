# Security Specification & Payload-First TDD (`TalentUp Academy by Optimun Talent`)

## 1. Data Invariants & Trust Model
1. **Default Deny Catch-All**: All unmatched paths under `/databases/{database}/documents` are denied.
2. **Verified Identity**: All writes and private reads require `request.auth != null && request.auth.token.email_verified == true`.
3. **Bootstrap Admin**: Only `request.auth.token.email == 'optimuntalent@gmail.com'` with `email_verified == true` (or UIDs explicitly registered in `/admins/{uid}`) holds `isAdmin()` privileges.
4. **No Self-Assigned Roles**: Users registering their own `/users/{userId}` document may ONLY create `role == 'STUDENT'`, never `ADMIN` or `COMPANY`.
5. **PII Isolation**: `users` and `companies` documents containing `email`, `phone`, or `legalId` are readable ONLY by `isAdmin()`, the verified document owner (`ownerUid == request.auth.uid` or verified matching `email`), or the verified `COMPANY` manager for that exact `companyId`.
6. **Parent Integrity**: When creating an `Enrollment` or `Certificate`, the referenced `courseId` MUST exist in `/courses/{courseId}`.
7. **Immutable Fields**: `id`, `createdAt`, `createdTimestamp`, `userId`, `courseId`, and `ownerUid` (once claimed) cannot be reassigned by non-admins.
8. **Terminal State Locking**: Once a `TrainingRequest` reaches `'COMPLETED'` or `'REJECTED'`, non-admins cannot modify it. Once a `Certificate` is issued, scores and codes are immutable for non-admins.
9. **Temporal Integrity**: `createdTimestamp == request.time` on create; `updatedTimestamp == request.time` on create and update.
10. **Bounded Lists & Payload Sizing**: Every string field checks `.size()` bounds matching `firebase-blueprint.json`; every array checks `.size() <= MAX`.

## 2. "Dirty Dozen" Adversarial Payloads (Expected: `PERMISSION_DENIED`)
1. **Self-Assigned Admin Role**: Student creates `/users/{uid}` with `{ role: 'ADMIN' }`.
2. **Shadow Field Injection**: Student updates `/users/{uid}` adding `{ isAdmin: true, verified: true }`.
3. **Email Spoofing (Unverified Email)**: Caller sends token with `email: 'optimuntalent@gmail.com'`, `email_verified: false` to read `/quotes`.
4. **Blanket User Listing (PII Scraping)**: Student issues a list query on `/users` without `ownerUid == uid`.
5. **Cross-Company Data Access**: Company A manager queries `/users` or `/enrollments` with `companyId == 'comp-B'`.
6. **ID Poisoning**: Caller attempts `setDoc` on `/trainingRequests` with 2KB junk ID exceeding `128` chars or invalid regex characters.
7. **Orphaned Enrollment**: Student creates `/enrollments/e1` referencing nonexistent `courseId: 'fake-course-999'`.
8. **Fake Passing Certificate**: Student creates `/certificates/c1` with `score: 40` (below passing threshold 80) or `ownerUid != request.auth.uid`.
9. **Timestamp Forgery**: Caller creates `/trainingRequests/r1` with client-forged `createdTimestamp` != `request.time`.
10. **Terminal State Tampering**: Company manager updates `/trainingRequests/r1` after status is `'APPROVED'` or `'COMPLETED'` to reset status or inject `adminResponse`.
11. **Unbounded Array / Denial-of-Wallet**: Caller writes `assignedCourseIds` with >50 elements or 1MB `bio` string.
12. **Catalog / Quotes / Campaigns Tampering**: Non-admin attempts write on `/courses/{courseId}`, `/quotes/{quoteId}`, `/emailCampaigns/{id}`, or `/settings/diplomaDesign`.
