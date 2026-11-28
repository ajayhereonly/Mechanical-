# PhysicaLive Firestore Security Specification

## Data Invariants
1. **Default-Deny Baseline**: Every path not explicitly matched is denied (`match /{document=**} { allow read, write: if false; }`).
2. **Verified Authentication Required**: Every read and write requires `request.auth != null && request.auth.token.email_verified == true`.
3. **Strict Owner Isolation**: All user data lives under `/users/{userId}/...` and requires `request.auth.uid == userId` and `isValidId(userId)`. Cross-user reads, lists, or writes are impossible.
4. **PII Separation**: Email, displayName, and photoURL reside exclusively in `/users/{userId}/private/profile` with `allow get: if isOwner(userId)` and `allow list: if false`.
5. **Immutable Ownership & Timestamps**: `uid`, `id`/`simId`, and `createdAt` cannot be modified after creation. Every `createdAt` (on create) and `updatedAt` (on create/update) must equal `request.time`.
6. **Bounded Payloads**: Every string is bounded (`email <= 254`, `titleEn <= 120`, `blueprintJson <= 16000`), every numeric field is range-checked (`narratorRate 0.75..1.5`, `score <= total <= 200`, `accuracy 0..100`), and every create enforces exact `hasAll` + `hasOnly` schemas while updates use action-based `affectedKeys().hasOnly(...)`.

## Adversarial Test Cases ("Dirty Dozen")
1. **Unauthenticated Read**: Anonymous user tries `get` on `/users/u1/settings/preferences` -> **DENY**.
2. **Unverified Email Write**: Auth user with `email_verified: false` tries to create `/users/u1/bookmarks/projectile` -> **DENY**.
3. **Cross-Tenant Read/List**: Signed-in user `u2` tries `get` or `list` on `/users/u1/customLabs` -> **DENY**.
4. **Cross-Tenant Profile Sniff**: User `u2` tries `get` on `/users/u1/private/profile` -> **DENY**.
5. **UID Spoofing on Create**: User `u1` tries to create `/users/u1/bookmarks/sim1` with `uid: "u2"` -> **DENY**.
6. **Immutable Field Hijack on Update**: User `u1` tries to update `createdAt` or `uid` on `/users/u1/customLabs/lab1` -> **DENY**.
7. **Timestamp Forgery**: User `u1` creates a `QuizRecord` with a backdated `createdAt` instead of `serverTimestamp()` (`request.time`) -> **DENY**.
8. **Extra Arbitrary Field Injection**: User `u1` adds `isAdmin: true` or `role: "admin"` to `/users/u1/private/profile` -> **DENY**.
9. **Oversized Payload DoS**: User `u1` submits a 25 KB `blueprintJson` string to `/users/u1/customLabs/lab1` -> **DENY**.
10. **Invalid Document ID Path Traversal**: User `u1` writes `/users/u1/bookmarks/..bad$id` -> **DENY**.
11. **Out-of-Range Numeric Score**: User `u1` submits `QuizRecord` with `score: 50, total: 20` (`score > total`) -> **DENY**.
12. **Immutable Record Tampering**: User `u1` attempts `update` on `/users/u1/quizProgress/rec1` or `/users/u1/bookmarks/sim1` -> **DENY**.
