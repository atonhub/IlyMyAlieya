# Security Specification — Little Notes Replies

## 1. Data Invariants
- A reply MUST reside under `/letters/{letterId}/replies/{replyId}` with valid alphanumeric/underscore/hyphen IDs (`letterId`: 8–64 chars, `replyId`: 8–128 chars).
- A reply MUST contain exactly the keys: `letterId`, `senderName`, `message`, `isRead`, `createdAt`.
- `incoming.letterId` MUST match the `{letterId}` path variable.
- `senderName` MUST be a non-empty string (`1..80` chars); `message` MUST be a non-empty string (`1..1500` chars).
- `createdAt` MUST equal `request.time` on creation (no client-forged timestamps).
- `isRead` MUST be `false` on creation.
- Reading (`get`, `list`), updating (`isRead` toggle only), and deleting replies are restricted strictly to the verified letter owner (`email == 'allisonic19@gmail.com' && email_verified == true`).
- Public visitors (including the recipient opening the share link) cannot read, list, update, or delete any replies stored in Firestore.

## 2. Dirty Dozen Test Payloads (Expected: PERMISSION_DENIED)
1. Shadow field injection on create: `{ letterId, senderName, message, isRead: false, createdAt: serverTimestamp(), isAdmin: true }`
2. Forged `isRead: true` on create.
3. Forged client timestamp (`createdAt: new Date(0)`).
4. Oversized `message` (> 1500 chars).
5. Empty `message` (`""`).
6. Oversized `senderName` (> 80 chars).
7. Mismatched `letterId` body vs path variable.
8. Invalid path variable `letterId` containing spaces or > 64 chars.
9. Unauthenticated `list` query on `/letters/{letterId}/replies`.
10. Spoofed owner email with `email_verified: false` attempting `list` or `get`.
11. Authenticated non-owner attempting `get`, `list`, or `delete`.
12. Owner `update` attempting to mutate immutable field `message` or `createdAt`.
