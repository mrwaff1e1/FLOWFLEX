# Flow Flex Security Specification (Phase 0)

## 1. Data Invariants
1. **Default-Deny Baseline**: Every path not explicitly matched under `/users/{userId}` or `/users/{userId}/targets/{targetId}` is denied read and write.
2. **Verified Identity**: All reads and writes require `request.auth != null` and `request.auth.token.email_verified == true`.
3. **Strict Ownership & PII Isolation**: A user can only `get`, `create`, `update`, or `delete` their own `/users/{userId}` profile (`uid == userId == request.auth.uid`). Listing `/users` is strictly disabled (`allow list: if false`).
4. **Master Gate on Subcollection**: Every operation on `/users/{userId}/targets/{targetId}` requires the parent `/users/{userId}` document to exist with `data.uid == request.auth.uid`.
5. **Query Enforcer**: `allow list` on `/users/{userId}/targets` enforces `existing().ownerId == request.auth.uid` on the rule side rather than delegating filtering to the client.
6. **Immutable Fields & Server Timestamps**: `uid`, `ownerId`, `modelId`, and `createdAt` cannot be modified after creation; `createdAt` and `updatedAt` must equal `request.time`.
7. **Strict Key & Size Bounds**: Extra/ghost fields are rejected via `hasAll` + `hasOnly` and `affectedKeys().hasOnly(...)`; all string fields and path IDs enforce explicit regex and `.size()` limits.

## 2. "Dirty Dozen" Adversarial Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated read/write**: Read `/users/userA/targets/1` with `auth == null`.
2. **Unverified email write**: Create `/users/userA` with `auth.token.email_verified == false`.
3. **Cross-user profile read**: User B (`uid = userB`) calls `get` on `/users/userA`.
4. **User directory scraping**: User A calls `list` on `/users`.
5. **Identity spoofing on profile create**: User B creates `/users/userB` with `uid: "userA"`.
6. **Ghost/shadow field injection**: User A creates `/users/userA/targets/1` with extra field `isAdmin: true`.
7. **Orphaned target write**: User A creates `/users/userA/targets/1` before `/users/userA` exists.
8. **Target ID mismatch poisoning**: User A creates `/users/userA/targets/999` with `modelId: 1`.
9. **Path ID poisoning**: User A writes `/users/userA/targets/../../bad` or non-numeric target ID `"abc"`.
10. **Server timestamp bypass**: User A creates `/users/userA/targets/1` with `createdAt: "2020-01-01T00:00:00Z"`.
11. **Immutable owner mutation**: User A updates `/users/userA/targets/1` changing `ownerId` or `createdAt`.
12. **Oversized string DoS**: User A creates `/users/userA/targets/1` with `modelName` of 500 characters (`> 200`).
