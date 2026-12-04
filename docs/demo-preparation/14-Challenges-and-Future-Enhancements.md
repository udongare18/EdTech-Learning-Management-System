# 14. Challenges and Future Enhancements

## Evidence-based implementation challenges and decisions

| Challenge/decision | Why it matters | Implemented approach | Verification/evidence |
|---|---|---|---|
| Consistent registration rules in client and server | Browser checks can be bypassed; mismatched rules confuse users. Unicode names and email edge cases also make simplistic regexes fail. | Shared conceptual policy implemented in frontend and backend; name/email/password/role/invitation checks run server-side; tests include Unicode names, punctuation, corporate domains, malformed formats, and frontend/backend parity. | Registration validation tests passed in the last recorded backend suite; frontend browser observation showed inline errors/checklist/role behavior. |
| Duplicate email race | An application existence check alone is not safe for simultaneous requests. | Normalize email, case-insensitive collation pre-check, database unique index, duplicate-key-to-409 mapping. | Controller tests stub the pre-check and duplicate-key race and verify mapped message; live DB behavior not integration-tested. |
| bcrypt input limit vs user experience | bcrypt input is limited to 72 bytes; silently truncating can make different submitted passwords equivalent. | Reject passwords longer than 72 UTF-8 bytes and show the limit; do not truncate. | Password-policy test covers byte limit. |
| Existing account compatibility | Enforcing a new password rule at login could lock out older accounts. | Strength is enforced for new registrations; login only performs bcrypt comparison. | Auth controller unit test verifies legacy weak password compatibility. |
| Correct-answer confidentiality and timed attempts | Returning quiz authoring data to learners would disclose answers; an in-browser-only timer can be reset. | Student quiz list omits the correct index; timed attempts snapshot questions/answer keys, save answers server-side, and enforce server-generated expiry. | Backend timed-controller/scoring/model tests; the existing untimed scoring path remains available. |
| Certificate correctness and uniqueness | A course-progress percentage alone does not establish that every requirement was passed, and concurrent eligibility checks can race. | Separate backend eligibility check plus unique student/course and certificate-ID indexes; immutable award snapshots are reused on download. | Eligibility/service/model/controller tests cover business rules and ownership; live MongoDB race behavior remains unverified. |
| Delete action UX | Browser `confirm()` is unstyled and gives little context about cascaded data. | Reusable alert dialog with focus management, explicit Cancel/Delete actions, busy state, and error/success feedback. | Modal has accessible dialog/keyboard code; browser rendering and pending state were observed. End-to-end delete cancel/success/failure remain unverified in a completed browser test. |
| Reduce backend development tooling | A separate file watcher is unnecessary for this small project and increases dependencies. | Backend dev script uses Node’s built-in `--watch`. | Script is in `backend/package.json`; no claim of vulnerability audit is made here. |

These are supported by the current code, tests, and recent implementation checks. No external incident, production deployment, or live user study is claimed.

## Current limitations

### Product/functionality

- One global `ADMIN` role; no distinct Instructor role or course ownership/tenant authorization.
- Video URLs are stored, not uploaded/streamed/validated against a provider.
- Recommendations are simple published-course suggestions, not personalized ranking.
- No email verification, password reset, notifications, assignment uploads, due dates, or payment workflow.
- Quiz result feedback reveals correct answers after submission; there is no attempt limit. Timed attempts are finalized when next accessed after expiry, not by a background scheduler.

### Engineering/testing

- Backend automated tests are unit/model/controller/service-level; several use model stubs.
- Frontend tests cover timer/PDF helpers, not mounted React UI or browser automation. No live MongoDB or full HTTP API integration was run.
- No generated API contract (OpenAPI/Swagger) or formal schema validator layer.
- Course cascades span collections without a transaction.
- Limited pagination and filtering behavior may be insufficient as the database grows.
- Central error handling can expose internal 5xx message text.
- No rate limiter, refresh/revocation flow, or formal audit/accessibility test is included.

### Production readiness

Before a public deployment, configure HTTPS, secure cookie-based tokens or a hardened access/refresh model, secret rotation, rate limits, email verification/recovery, safe error responses, logs/metrics, backups, restore drills, and deployment-specific CORS. Add database transactions where available and ensure indexes exist in production. Review personal-data retention and access controls.

## Future improvements (proposals, not implemented)

1. **Integration and end-to-end tests:** Supertest against a disposable MongoDB test database plus Playwright/React Testing Library coverage for cancel, failed deletion, success refresh, registration, enrollment, and quizzes.
2. **Transactional cascade deletion:** Use a MongoDB session transaction, or a staged deletion job with idempotent retries and audit records.
3. **Authorization scopes:** Add instructor ownership rules and optional organizations/tenants rather than giving every instructor global admin powers.
4. **Identity hardening:** Secure HttpOnly cookies, short access-token lifetime, refresh-token rotation/revocation, password reset, email verification, login throttling, and abuse monitoring.
5. **API quality:** OpenAPI contract, schema-based request validation, consistent response envelopes, pagination, sorting allowlists, and API versioning.
6. **Learning capabilities:** Lesson attachments/managed video, attempt limits, richer question types, prerequisites, accessibility settings, background expiry processing, and notifications.
7. **Scale and performance:** Paginated course/admin lists, indexes based on actual query plans, database aggregation for dashboards, caching where invalidation is well-defined, and query/performance monitoring.
8. **Operations:** Structured logs without credentials, metrics, health/readiness endpoints, error tracking, automated backups, and CI for tests/build/audit.

For verified test limits and results, see [testing](11-Testing-and-Test-Cases.md). For security issues and mitigations, see [authentication and security](08-Authentication-and-Security.md).
