# PaniSewa Firestore Security Specification

## 1. Data Invariants
1. Every `tankerOrders/{orderId}` and `problemReports/{reportId}` document is owned by the authenticated, email-verified user whose `request.auth.uid` matches `ownerId`.
2. `ownerId`, `referenceCode`, and `createdAt` are immutable after creation.
3. Initial status on create is strictly `requested` for tanker orders and `open` for problem reports.
4. `users/{userId}` stores only non-PII display data (`uid`, `displayName`, `defaultArea`, timestamps). Sensitive contact info (`email`, `phone`, `defaultAddress`) is isolated under `/users/{userId}/private/contact` readable only by the owner or verified admin.
5. All writes validate exact required and allowed keys (`hasAll`/`hasOnly` on create, `affectedKeys().hasOnly(...)` on update), strict string `.size()` bounds, numeric enums/bounds, regex formats, and server timestamps (`request.time`).
6. Terminal states (`delivered` / `cancelled` on tanker orders; `closed` on problem reports) block non-admin updates.
7. List queries require `resource.data.ownerId == request.auth.uid || isAdmin()` at the rules level — zero blanket reads.
8. `/admins/{adminUid}` cannot be written from client SDKs.

## 2. The "Dirty Dozen" Attack Payloads (All Must Fail with PERMISSION_DENIED)
1. **Identity Spoofing on Tanker Create**: `ownerId: "victim_uid"` while signed in as `attacker_uid`.
2. **Shadow Field Injection on Tanker Create**: Extra field `isPaid: true` or `role: "admin"`.
3. **Status Shortcutting on Tanker Create**: `status: "delivered"` instead of `"requested"`.
4. **Invalid Capacity Poisoning**: `capacityGallons: 9999999`.
5. **Client Timestamp Forgery**: `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
6. **ID Poisoning on Doc Create**: Document ID exceeding 128 chars or containing special chars (`../admin`).
7. **Unauthorized Status Escalation on Update**: Resident sets tanker `status: "dispatched"` directly.
8. **Terminal State Mutation**: Non-admin updates a `cancelled` or `delivered` tanker order.
9. **Cross-User PII Read**: Authenticated user B reads `/users/userA/private/contact`.
10. **Blanket List Query Scraping**: Authenticated user queries `collection('problemReports')` without `where('ownerId', '==', uid)`.
11. **Unverified Admin Email Spoof**: Token with `email: "ayanayanaftab777@gmail.com"` and `email_verified: false`.
12. **Self-Privilege Escalation**: Client attempts `setDoc(doc(db, 'admins', myUid), { uid: myUid })`.

## 3. Red Team Verification Matrix
- Identity Spoofing: Blocked by `data.ownerId == request.auth.uid` on create and `incoming().ownerId == existing().ownerId` on update.
- State Shortcutting: Blocked by create status literal checks and action-based `affectedKeys().hasOnly(...)` transitions.
- Resource Poisoning: Blocked by `isValidId()` on path variables and `.size()` caps on every string field.
- Value Poisoning on Update: Every `allow update` branch is wrapped inside `isValidTankerOrder(incoming())` / `isValidProblemReport(incoming())` / `isValidUserProfile(incoming())` / `isValidUserContact(incoming())`.
- PII Isolation: Split `/users/{userId}` and `/users/{userId}/private/contact`, both restricted to owner or verified admin.
