# Security Summary

**Reviewed Files**: 14  
**Issues Resolved**: 11 (code-level fixes; 4 external or database-dependent follow-ups tracked below)

> **Database Isolation Guarantee**: No database schemas, tables, columns, or student/course records were modified, migrated, seeded, or dropped. `server/db.ts` was left untouched during this audit.

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Hardcoded Session Signing Key | `server.ts` | 27 | Session tokens fell back to a predictable hardcoded secret string when `JWT_SECRET` was missing. | High | Fixed | Replaced the fallback with `resolveJwtSecret()`, which uses a strong `JWT_SECRET` from the environment or generates a random 32-byte key at startup (warning in logs), and pinned signing/verification to `HS256`. |
| Unprotected Auto-Login Endpoint | `server.ts` | 220–221 | `POST /api/auth/auto-login` could issue a session without credentials when enabled by default/dev logic. | High | Fixed | Locked the route behind an explicit `ALLOW_AUTO_LOGIN === 'true'` check so it returns HTTP `403` by default. |
| Cross-Course Lesson & Comment Access | `server.ts` | 379–638 | Authenticated students could toggle completion, read/post comments, like comments, or rate lessons belonging to courses they were not enrolled in. | High | Fixed | Added read-only authorization helpers (`hasLessonAccess`, `hasCommentAccess`) and strict integer ID parsing (`parsePositiveIntId`) on lesson toggle, comments, likes, and ratings routes. |
| Permissive Cross-Origin Access | `server.ts` | 78–92 | Wildcard CORS allowed arbitrary external origins to call API routes. | Medium | Fixed | Restricted CORS to an explicit allowlist built from `APP_URL`, same-host requests, and local dev origins (`buildAllowedOrigins` / `isAllowedCorsOrigin`). |
| Missing Auth Rate Limiting & Input Bounds | `server.ts` | 35–46, 95, 133–294 | Auth and password-reset endpoints had no request throttling, no JSON body size cap, and weaker input checks; reset links were logged to stdout. | Medium | Fixed | Added per-IP rate limiters (`authRateLimiter` 25 req/15m, `resetRateLimiter` 10 req/15m), `100kb` JSON body limit, email/length validation, HTML escaping of email reset links (`escapeHtml`), and removed stdout logging of reset links. |
| Missing Security Response Headers | `server.ts` | 62–118 | Express exposed `X-Powered-By` and omitted baseline browser hardening headers and `nosniff` on `/uploads`. | Low | Fixed | Disabled `x-powered-by`, added `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy` (plus conditional HSTS on production HTTPS) without breaking iframe preview. |
| Unsafe Image Upload Content Validation | `server/images.ts` | — | Uploaded images relied on MIME headers rather than checking file signature bytes. | Medium | Fixed | Added `hasValidImageMagicBytes()` to verify real PNG, JPEG, GIF, WebP, or AVIF headers before storing files. |
| Unsafe Redirect & External Link Schemes | `server.ts` | 781–1492 | Admin lesson, banner, links-card, dashboard-link, library-link, and internal-tool endpoints accepted arbitrary URL strings including `javascript:` or `data:`. | High | Fixed | Validated URLs on both create and update routes using `sanitizeSafeUrl()`, allowing only `http:`, `https:`, or single-slash relative paths where appropriate. |
| Client-Side Link Rendering Validation | `src/pages/ClientCourse.tsx`, `src/pages/LibraryPage.tsx` | — | External and lesson resource links were rendered without client-side scheme filtering. | Medium | Fixed | Added `src/utils/safeUrl.ts` (`toSafeExternalUrl`, `toSafeNavigationUrl`) to filter rendered links before assigning `href` or router targets. |
| Invalid HTTP Status & Error Message Leaks | `server.ts` | — | `PUT /api/tracker/:id` returned non-standard status `440`, and certain course/module/lesson errors leaked raw backend messages. | Low | Fixed | Changed `440` to `404` and replaced raw `err.message` responses with safe Portuguese error messages. |
| Plaintext Password Column (`plain_password`) | `server.ts` / DB | — | Existing `users.plain_password` column stores readable passwords on create/edit/reset and returns them in admin user listing. | High | Needs Follow-Up | Left untouched to honor the strict no-database-interference instruction. Requires user approval to stop storing/returning plaintext passwords and migrate the column out of the database. |
| Persistent `JWT_SECRET` Configuration | Environment Secrets | — | Without `JWT_SECRET` configured (>= 16 chars), an ephemeral key is generated on every restart, invalidating active sessions. | Medium | Needs Follow-Up | Set a strong random `JWT_SECRET` in AI Studio Secrets / production hosting environment variables. |
| Token Storage in `localStorage` | `src/contexts/AuthContext.tsx` | — | The session token (`arco_token`) is stored in `localStorage`, which is accessible to same-origin scripts if an injection bug ever occurred. | Medium | Needs Follow-Up | Kept as-is to avoid breaking current session persistence. Recommended future architectural upgrade: `HttpOnly; Secure; SameSite=None` cookies with CSRF protection. |
| Supabase Connectivity (`ENOTFOUND`) | External DB | — | `db.cjianuyjnseyokdgrctp.supabase.co` fails DNS resolution on both IPv4 and IPv6, returning HTTP `503` on database-backed routes. | High | Needs Follow-Up | Unpause the Supabase project or update `DATABASE_URL` in environment secrets. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Secrets & Environment Hygiene | `.env.example`, `.gitignore` | `.env*` (except `.env.example`), `data/`, and `uploads/` are gitignored; no hardcoded API keys found in app source. |
| Dependency Audit | `bun.lock` | `bun audit` reported 0 known vulnerabilities across 384 packages. |
| Database Queries | `server.ts` | Queries use parameterized placeholders (`$1`, `$2`, ...) instead of string interpolation. |
| DOM Rendering | `src/` | No raw HTML injection sinks (`dangerouslySetInnerHTML`, `innerHTML`, `outerHTML`, `document.write`, `eval`) found; external `target="_blank"` links use `rel="noopener noreferrer"`. |
| Automated Logic Tests | `server/security.test.ts`, `server/dbUtils.test.ts` | 12/12 unit tests pass covering secret fallback, email/ID/URL validation, magic bytes, CORS allowlist, rate limiting, HTML escaping, and DB error classification. |

## PoC Verification

### Unprotected Auto-Login Bypass

#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Authentication Enforcement |
| Impact | High |
| Affected File | `server.ts:220-221` |
| Test Scenario | `POST /api/auth/auto-login` with body `{}` and no credentials |

#### How It Was Fixed
The endpoint now requires an explicit opt-in environment flag (`ALLOW_AUTO_LOGIN === 'true'`) and returns `403` otherwise, regardless of `NODE_ENV`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `POST /api/auth/auto-login` arrives at `server.ts:220` | Enters rate-limited handler |
| 2 | Checks `if (process.env.ALLOW_AUTO_LOGIN !== 'true')` at `server.ts:221` | Flag is unset/false |
| 3 | Responds immediately before any database query or token signing | **HTTP `403` (Verified live via `curl`)** |

#### Conclusion
**Fix Verified** - Passwordless auto-login is blocked by default in the running server.

---

### Unauthenticated Protected API Access

#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Sign-In / Token Check |
| Impact | High |
| Affected File | `server.ts:379-638` |
| Test Scenario | Requests to `/api/admin/users`, `/api/client/lessons/1/toggle`, and `/api/client/lessons/1/comments` with no token or an invalid Bearer token |

#### How It Was Fixed
Protected endpoints verify `Bearer` tokens pinned to `HS256`, reject missing/invalid tokens with `401`, and verify course enrollment for lesson/comment interactions via `hasLessonAccess` and `hasCommentAccess`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request arrives without a valid `Authorization: Bearer <token>` header | Enters `authenticate` middleware |
| 2 | Token extraction / `jwt.verify(..., { algorithms: ['HS256'] })` fails | Rejected before route logic runs |
| 3 | Final HTTP response | **HTTP `401` on all four live `curl` checks** |

#### Conclusion
**Fix Verified** - Protected admin and student routes refuse unauthenticated and forged token requests.

---

### Dangerous URL Scheme Rejection

#### Summary
| Field | Value |
|---|---|
| Issue Type | Unsafe Link / Script Protocol Handling |
| Impact | High |
| Affected File | `server/security.ts:28-48`, `server.ts:781-1492`, `src/utils/safeUrl.ts` |
| Test Scenario | Supplying `javascript:alert(1)`, `data:text/html,<script>alert(1)</script>`, `vbscript:msgbox(1)`, `//evil.example/phish`, or newline characters |

#### How It Was Fixed
Both backend create/update handlers and frontend link renderers validate URLs against an explicit allowlist (`http:`, `https:`, or single-slash relative paths where intended).

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Unsafe URL enters `sanitizeSafeUrl()` in `server/security.ts:28` | Control-char / protocol-relative / URL parser checks run |
| 2 | Scheme is not `http:` or `https:` (or starts with `//`) | Returns `null` |
| 3 | API route rejects the payload with HTTP `400` and client helper strips unsafe `href` | **Blocked (`server/security.test.ts` passes)** |

#### Conclusion
**Fix Verified** - Dangerous URL schemes are rejected on write and neutralized on render.

---

### Untrusted Cross-Origin Request & Security Headers

#### Summary
| Field | Value |
|---|---|
| Issue Type | Overly Permissive CORS & Missing Browser Hardening Headers |
| Impact | Medium |
| Affected File | `server.ts:62-92` |
| Test Scenario | `GET /api/health` with `Origin: https://evil.example` |

#### How It Was Fixed
Configured an explicit origin allowlist (`buildAllowedOrigins` / `isAllowedCorsOrigin`), disabled `x-powered-by`, and added `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request with `Origin: https://evil.example` enters CORS middleware | Checked against allowlist and request host |
| 2 | Origin is not trusted | No `Access-Control-Allow-Origin` header returned |
| 3 | Response headers inspected via live `curl` | **Verified: `ACAO` omitted, `nosniff` / `Referrer-Policy` / `Permissions-Policy` present, `X-Powered-By` absent** |

#### Conclusion
**Fix Verified** - Untrusted origins are blocked by CORS and baseline security headers are active.

---

### Spoofed File Upload & Auth Rate Limiting

#### Summary
| Field | Value |
|---|---|
| Issue Type | Weak Upload Content Check & Unthrottled Auth Endpoints |
| Impact | Medium |
| Affected File | `server/security.ts:50-84`, `server/security.ts:126-161`, `server/images.ts` |
| Test Scenario | Uploading HTML bytes labeled as `image/png`; sending requests beyond `maxRequests` from one IP |

#### How It Was Fixed
`hasValidImageMagicBytes()` validates binary file signatures before saving uploads, and `createRateLimiter()` enforces per-IP limits with HTTP `429` and `Retry-After`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Spoofed HTML buffer labeled `image/png` hits `hasValidImageMagicBytes()` | PNG header signature mismatch -> returns `false` |
| 2 | Third request in a 2-request window hits `createRateLimiter()` | Returns HTTP `429` with `Retry-After` header while other IPs continue |
| 3 | Unit tests executed via `npx tsx --test` | **Passed (`server/security.test.ts` 8/8)** |

#### Conclusion
**Fix Verified** - Spoofed image uploads are rejected and per-process auth throttling returns `429` when exceeded. Note: if scaled across multiple server instances, move rate limiting to a shared store such as Redis.
