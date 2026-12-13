# Admin Change Password — Design (short)

Date: 2026-12-13 · Approved by the owner in conversation.

**Intent:** let the single admin change their password from the dashboard. Today the only route is deleting the admin row in the database and re-bootstrapping, and the current password appeared in a chat log.

**Approaches:** (1) **chosen** — authenticated `POST /api/auth/change-password` that requires the current password, plus a dashboard form; old tokens simply expire (30-min TTL). (2) Same, plus a `password_changed_at` column that invalidates older JWTs immediately — rejected: needs a migration and a token check for a single admin whose tokens last 30 minutes. (3) Keep the DB-reset procedure — rejected: it's what the owner wants to get away from.

**Goals:** a sidebar link "Change password" (AR/EN) above Log out, route `/admin/change-password`, form with current / new / confirm fields.

**Rules:** current password required and verified with BCrypt; new password ≥ 12 characters, different from the current one, confirmation must match (checked in the form; length and difference also checked on the backend). A wrong current password → 400 with a field error on `currentPassword`, shown in the form. On success → 204; the client logs out and returns to `/admin/login` with a notice to sign in with the new password.

**Non-goals:** changing the username, password reset by email, invalidating other sessions immediately, rate limiting.

**Constraints:** follow the existing patterns (DTO + `@Valid`, `GlobalExceptionHandler` field errors, admin form components, ngx-translate keys in `public/i18n/{ar,en}.json`). Endpoint is authenticated (not permitAll).
