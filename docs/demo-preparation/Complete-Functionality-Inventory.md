# Complete Functionality Inventory

This inventory was checked against the current source tree. “Implemented” means a source path exists; it does not imply a live MongoDB/browser journey has been verified. See [testing](11-Testing-and-Test-Cases.md) for what is automated.

## Public catalog and authentication

| Functionality | Status | Evidence / actual boundary |
|---|---|---|
| Learnwell shell/landing | Implemented | Public header, brand, tagline, footer, and `/` redirect in `Layout.jsx` and `App.jsx`. `/` redirects by identity; it is not a separate marketing landing page. |
| Published course list | Implemented | `CourseListPage` calls `GET /courses`; public backend filter includes `published: true`. |
| Course search | Implemented | Debounced input in `CourseListPage`; backend escapes regex metacharacters and searches title/description/category case-insensitively. |
| Category filtering | Implemented | Categories returned from published courses and selected in the catalog. |
| Course details | Implemented | `CourseDetailsPage` calls `GET /courses/:courseId`; response includes instructor name and aggregated lesson/quiz/enrollment counts. |
| Instructor name | Implemented | Course query populates `instructor` with `name`; UI has a fallback label if absent. |
| Sign-in required for enrollment | Implemented | Visitor is directed to login; student enrollment uses a protected API. Admin is offered content management instead. |
| Student registration | Implemented | Frontend controlled form and backend registration validator/model. |
| Admin registration | Implemented | Same `ADMIN` role; server requires `ADMIN_INVITE_CODE`. There is no separate Instructor role. |
| Full-name validation | Implemented | Unicode-aware length (2–100 code points) and supported name punctuation rules in backend/frontend validators. |
| Email validation/normalization | Implemented | Format and length checks; trim/lowercase normalization; case-insensitive lookup and unique index. |
| Duplicate registration prevention | Implemented | Pre-check plus Mongo unique email index; duplicate-key race mapped to HTTP 409. |
| Password checklist/show-hide | Implemented | Registration UI has per-rule checklist and visibility toggles. |
| Password policy | Implemented | 8+ characters, upper/lower/digit/special, max 72 UTF-8 bytes. Login intentionally does not reapply registration policy. |
| Password hashing | Implemented | User `pre('save')` hashes modified password using bcryptjs cost 12; compare method verifies login. |
| Login/JWT | Implemented | `POST /api/auth/login`, signed user ID claim, configurable expiry (default `7d`). |
| JWT verification/current user | Implemented | `protect` verifies signature/expiry, reloads user, sets `req.user`; `/api/auth/me` returns public fields. |
| Role-based authorization | Implemented | `allowRoles('ADMIN'|'STUDENT')` on protected route groups; current DB role is used. |
| Protected frontend routes | Implemented | `ProtectedRoute` controls navigation/rendering; backend authorization remains authoritative. |
| Logout/session persistence | Implemented | Token stored in `localStorage` under `lms-token`; auth context restores via `/auth/me`; logout clears browser token and state. No server revocation endpoint. |

## Admin / instructor

| Functionality | Status | Evidence / actual boundary |
|---|---|---|
| Admin dashboard/statistics | Implemented | `/api/dashboard/admin`: course, student, enrollment, quiz, lesson counts and up to five recent courses. No per-instructor scoped data. |
| Create/edit/delete course | Implemented | Admin page/modal and protected course endpoints. |
| Publish/draft course | Implemented | `published` Boolean; public catalog only includes published courses. |
| Course search/category/publication filters | Implemented | `/api/admin/courses`; query validation plus frontend debounce. |
| Delete confirmation | Implemented | Accessible reusable `Modal`; explicit confirmation, busy state, error feedback, and dashboard refresh event. |
| Lesson CRUD/order | Implemented | Course workspace; title/content required; optional URL; order minimum 1 and sorted ascending. |
| Quiz CRUD/MCQs | Implemented | Course workspace builder supports prompts/options/correct-option index; answer index hidden from students. |
| Timer configuration | Implemented | Optional duration `null`/omitted means untimed; configured value must be whole minutes 1–180. |
| Passing threshold | Implemented | Optional whole percentage 1–100, default 60; editor submits and edits it. |
| Enrollment/student detail views | Partially implemented | Counts are visible in course list/admin dashboard, but no dedicated roster or student-by-student admin progress page is implemented. |

## Student learning

| Functionality | Status | Evidence / actual boundary |
|---|---|---|
| Student dashboard | Implemented | Enrolled courses, lesson progress, complete/in-progress counts, overall average, recent quiz results, recommendations, certificates. |
| Available courses and My Courses | Implemented | Public catalog and authenticated My Courses list with all/in-progress/completed filters. |
| Enrollment and duplicate prevention | Implemented | Published course required; Enrollment unique `(student, course)` index. |
| Protected lesson/quiz content | Implemented | Course-access middleware permits admins or enrolled students. |
| Lesson navigation/content | Implemented | Learning workspace displays ordered lesson list and text/video URL. |
| Mark lesson complete | Implemented | Student endpoint checks enrollment; `$addToSet` avoids duplicate completion. |
| Course progress | Implemented | Rounded completed lessons / total lessons; zero lessons yields 0%. This is lesson-only. |
| Untimed quiz participation | Implemented | Existing `POST /api/quizzes/:quizId/attempts` scores and stores answers/feedback. |
| Quiz results/feedback | Implemented | Latest attempt endpoint returns score, percentage, selected/correct answers, pass state. |
| Quiz attempt history | Partially implemented | Backend stores all attempts and dashboard exposes latest five attempts; result page/API presents only the latest attempt for a quiz. There is no full history page. |
| Course recommendations | Implemented | Up to three most recently created published courses not already enrolled; not personalized ranking. |

## Timed quizzes

| Functionality | Status | Evidence / actual boundary |
|---|---|---|
| Student preflight and Start Quiz | Implemented | Timer starts only after `POST .../start`; preflight shows question count, duration and auto-submit notice. |
| Countdown and warnings | Implemented | Remaining time calculated from server expiry and measured offset; sticky display, warning at five minutes where duration allows, red at one minute. |
| Refresh/reopen persistence | Implemented | Current-attempt endpoint returns server-side attempt and saved answers; same expiry is reused. |
| Answer saving | Implemented | Each selection queues authenticated `PATCH .../answers`; server stores last accepted answer array. |
| Manual submission | Implemented | Flushes queued saves then submits through existing timed-attempt finalize endpoint. |
| Automatic submission | Implemented | Client sends automatic submit at zero, with retry behavior for race/network errors. Server also finalizes when an expired attempt is accessed. |
| Anti-tampering | Implemented | Client countdown is display-only; server timestamps and `expiresAt` filters govern writes/finalization. |
| Duplicate/race protection | Implemented | Partial unique active-attempt index plus version/expiry/status conditional update and bounded retry. |
| Browser closed/offline | Partially implemented | Saved answers/deadline persist; no browser action can reach server while offline. After connectivity/access returns, expired attempt can finalize from the last saved answer state. No periodic server worker exists. |
| Untimed compatibility | Implemented | Untimed duration remains null and existing submit endpoint/scoring validation remains unchanged. |

## Certificates

| Functionality | Status | Evidence / actual boundary |
|---|---|---|
| Eligibility | Implemented | Enrolled; course has at least one lesson/quiz; every lesson complete; every quiz has a submitted passing attempt against that quiz's configured threshold. |
| Automatic issuance | Implemented | Evaluated after lesson completion and quiz submission, and on `GET /api/certificates/me`. |
| Previously completed work | Implemented | Certificate list evaluates every current enrollment and can issue missing eligible awards. |
| No-quiz/empty/incomplete courses | Implemented | No quiz is acceptable if lessons are complete; quiz-only courses can qualify; empty courses and incomplete requirements cannot. |
| Unique ID/duplicate prevention | Implemented | Random 9-byte hex-derived `LW-...` identifier; unique certificate ID and student/course indexes; duplicate-key recovery returns existing record. |
| Certificate snapshots | Implemented | Student/course/instructor names plus completed/issued timestamps persist; subsequent reads reuse record. |
| My Certificates/requirements/badge | Implemented | Student dashboard section lists records, pending requirements, and earned badges on enrolled course cards. |
| Preview/PDF | Implemented | Preview modal and lazy-loaded jsPDF, landscape A4 download with meaningful filename. Download does not create record. |
| Ownership | Implemented | Student-only router; detail query filters by both certificate ID and authenticated student, returning 404 otherwise. |
| Certificate after content changes/deletion | Partially implemented | Issued snapshots are stable on retrieval. Deleting course explicitly deletes its certificates, matching current cascade/data-retention policy; changes to required content may affect future eligibility evaluation. |

## Other observed boundaries

- There is no payment, video hosting, assignments, email verification, password reset, refresh token, logout API, or instructor ownership scope.
- Course cascades and some multi-document learning operations are not wrapped in MongoDB transactions.
- The error middleware logs 5xx errors but responds with `error.message`, which can expose internal details.
- Current test suite is automated Node unit/model/controller/service/helper coverage, not live database, HTTP integration, or browser component automation.
