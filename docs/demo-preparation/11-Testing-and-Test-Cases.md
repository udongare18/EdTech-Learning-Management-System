# 11. Testing and Test Cases

## What is actually tested

Backend and frontend helper tests use Node’s built-in `node:test` runner and `node:assert/strict`. The feature implementation baseline was **21 backend tests passing**. I reran the current root test command while preparing this assessment pack on **2026-12-04**: **43 backend tests and 5 frontend tests passed, 0 failed**.

| Test file | Count | Coverage |
|---|---:|---|
| `backend/tests/registrationValidation.test.js` | 10 | Name/email/password/confirmation/role/invitation validation, legacy policy separation and frontend/backend validation parity. |
| `backend/tests/authController.test.js` | 5 | Registration response, duplicate email and duplicate-key race, invalid registration, and legacy-password login. |
| `backend/tests/quizModel.test.js` | 7 | Question validation, backward-compatible defaults, timed duration bounds and passing-percentage validation. |
| `backend/tests/quizScoring.test.js` | 4 | Correctness/percentage, answer-count/index validation, unanswered timed scoring. |
| `backend/tests/timedAttemptController.test.js` | 5 | Server start/resume, enrollment restriction, expiry/save handling and repeated submission. Uses Mongoose mocks. |
| `backend/tests/certificateEligibility.test.js` | 5 | Course emptiness, enrollment, lesson completion, thresholds, previously successful attempts/no-quiz course. |
| `backend/tests/certificateService.test.js` | 4 | Issuance snapshots, ineligible case, existing record reuse and duplicate-creation race. Uses model mocks. |
| `backend/tests/certificateModel.test.js` | 2 | Required certificate fields and unique student/course constraint declaration. |
| `backend/tests/certificateController.test.js` | 1 | Student-scoped certificate retrieval. |
| `frontend/tests/quizTimer.test.js` | 3 | Server-offset countdown, `MM:SS` formatting and invalid expiry. |
| `frontend/tests/certificatePdf.test.js` | 2 | Safe filename and generated landscape A4 PDF/certificate content. |
| **Total** | **48** | 43 backend and 5 frontend helper tests; model/controller/service tests are not full-stack integration. |

Command:

```powershell
npm test
```

The root `npm test` runs both test suites. `npm run test:backend` and `npm run test:frontend` run them separately. The latest observed frontend production build also passed:

```powershell
npm run build
```

The production build was rerun on **2026-12-04** and passed. The full application was not run against live MongoDB as part of this test record. Frontend tests exercise pure helpers, not mounted React components or a real browser. No lint script is configured.

## Test evidence matrix

“Actual result” below distinguishes automated tests from manual browser observations and unexecuted scenarios.

| ID | Module | Test scenario / steps | Expected result | Actual result | Status |
|---|---|---|---|---|---|
| BE-01 | Registration | Valid Unicode Student registration payload. | No validation errors; normalized email. | Covered by registration utility/controller tests. | **Passed** |
| BE-02 | Name validation | Whitespace-only and one-character name. | Required/minimum length messages. | Exact messages asserted. | **Passed** |
| BE-03 | Name validation | Hyphens, apostrophe, period, Unicode; numeric-only/unsupported punctuation. | Accept supported names; reject unsupported. | Cases asserted. | **Passed** |
| BE-04 | Email validation | `user`, `user@`, `@gmail.com`, `user@gmail`, `user@@gmail.com`, whitespace and double-dot cases. | Reject invalid formats. | Cases asserted. | **Passed** |
| BE-05 | Email validation | Plus tag, corporate domain, multi-label domain. | Accept valid addresses and normalize casing/space. | Cases asserted. | **Passed** |
| BE-06 | Registration | Existing email found with case-insensitive collation. | Return duplicate message/status without creating user. | Controller stub test passed. | **Passed** |
| BE-07 | Registration | Database duplicate-key race on create. | Map duplicate key to friendly conflict. | Controller stub test passed. | **Passed** |
| BE-08 | Password | Weak complexity and >72 UTF-8 bytes. | Reject without truncation. | Utility tests passed. | **Passed** |
| BE-09 | Confirmation | Missing or mismatched confirmation. | Required/mismatch validation error. | Utility tests passed. | **Passed** |
| BE-10 | Role/invitation | Unsupported role; missing/wrong/right admin invitation. | Reject invalid role/code; accept configured code. | Utility/controller tests passed. | **Passed** |
| BE-11 | Existing login | Login with legacy password that fails new registration rules. | Authenticate if hash matches. | Controller test with user stub passed. | **Passed** |
| BE-12 | Quiz model | Empty options / correct index outside options. | Mongoose validation rejects. | Model validation tests passed. | **Passed** |
| BE-13 | Quiz scoring | Correct/incorrect answers, incomplete count, out-of-range index. | Correct score; invalid submissions rejected. | Scoring tests passed. | **Passed** |
| BE-14 | Quiz timer | Valid, missing, and out-of-range durations; passing percentage limits. | Valid timer accepted; invalid duration/threshold rejected; missing duration remains untimed. | Quiz model tests passed. | **Passed** |
| BE-15 | Timed attempt | Start, resume, save answers, submit, and request after expiry. | Server expiry remains authoritative; saved answers score; late edits are rejected; duplicate finalization is prevented. | Controller tests passed with model stubs. | **Passed** |
| BE-16 | Timed attempt | Untimed submit route and timed unanswered questions. | Untimed scoring remains unchanged; `-1` unanswered timed entries count incorrect. | Scoring/controller tests passed. | **Passed** |
| BE-17 | Certificate eligibility | Complete/incomplete lessons, quiz thresholds, no quiz, and empty course. | Award only when enrolled and all required content passes; empty courses do not qualify. | Eligibility tests passed. | **Passed** |
| BE-18 | Certificate issuance | Re-evaluate existing student and issue repeatedly. | Previously eligible course is issued on evaluation; student/course uniqueness preserves one record and its original ID/date. | Service/model tests passed with mocks/schema checks. | **Passed** |
| BE-19 | Certificate access | Request another student's certificate. | No record is returned; the controller scopes queries to authenticated student. | Controller test passed with model stub. | **Passed** |
| FE-09 | Timer/PDF helpers | Countdown/server offset, time formatting, safe filename and PDF content/page size. | Helpers calculate remaining time correctly and produce intended certificate document metadata. | Five frontend tests passed across timer/PDF helper suites. | **Passed** |
| FE-01 | Registration UI | Submit blank registration form. | Show inline required errors and prevent API call. | Browser showed inline errors for name, email, password, confirmation. | **Observed** |
| FE-02 | Password UI | Type a valid password and toggle visibility. | Checklist indicators update; eye control toggles. | Browser showed all requirements satisfied and text/hide control. | **Observed** |
| FE-03 | Role UI | Switch Student → Instructor/Admin → Student. | Invite field appears then disappears/clears. | Browser observed conditional field and return to Student state. | **Observed** |
| FE-04 | Delete modal | Open deletion confirmation. | Correct title, dynamic course name, warning, actions, accessible alert dialog. | Modal rendered with expected warning and role in browser. | **Observed** |
| FE-05 | Delete loading | Trigger delete with a pending mocked request. | Show “Deleting…” and disable repeat/close actions. | Pending state and disabled controls observed. | **Observed** |
| FE-06 | Delete cancel | Cancel modal and prove the DELETE API was not called. | Modal closes; no deletion request. | Not conclusively captured in a completed browser test. | **Not verified** |
| FE-07 | Delete failure | Return API error and inspect retained modal message. | Modal remains open with meaningful error. | End-to-end mocked failure did not complete successfully. | **Not verified** |
| FE-08 | Delete success | Return successful DELETE; verify toast, refreshed course list and admin stats. | Modal closes; exact success notice; data refresh. | End-to-end mocked success not completed. | **Not verified** |
| INT-01 | Authentication/API | Exercise actual Express routes with MongoDB and JWT. | Persist user and authenticate protected APIs. | Current test suite uses stubs; no full integration result recorded. | **Not run** |
| INT-02 | Enrollment | Live duplicate enrollment and database unique-index race. | Single enrollment/progress record. | No live DB integration test recorded. | **Not run** |
| INT-03 | Course deletion | Delete disposable course and verify dependent collections. | All intended dependent records removed. | No live DB cascade test recorded. | **Not run** |
| BUILD-01 | Frontend build | Run Vite production build. | Build completes. | Vite build succeeded. | **Passed** |
| AUDIT-01 | Dependencies | Run dependency vulnerability audit. | Audit report available. | Not run as part of this documentation task. | **Not run** |

Do not present “Observed” UI checks as automated test coverage. Do not claim DELETE success/failure or MongoDB integration without repeating those tests.

## Positive and negative manual test checklist

1. Register a Student with whitespace around name/email; verify displayed identity is trimmed/normalized.
2. Try empty fields, invalid email, unsupported name, weak password, and mismatched confirmation.
3. Check each password requirement turns green as you type; verify 72-byte maximum behavior without input truncation.
4. Choose Instructor/Admin and verify invitation is required; switch back to Student and ensure it clears.
5. Login with a pre-existing account whose password predates the new password policy.
6. Attempt an admin API call using a Student token; expect forbidden.
7. Enroll twice in the same course; expect duplicate prevention.
8. Use a second student who is not enrolled and directly request lessons; expect forbidden.
9. Submit a quiz with one wrong index/count and then a valid one; compare server score to expected.
10. Use a disposable course to verify cancel, failed deletion, successful deletion, and dependent record cleanup.
11. As Admin, save a timed quiz with a valid duration and passing threshold; verify invalid values are rejected and older quizzes remain untimed.
12. As an enrolled Student, start the timed quiz, select answers, refresh, and verify both saved answers and the original server expiry remain.
13. Verify manual submission before expiry, automatic submission at expiry, and that no further answers are accepted after the deadline.
14. Complete all lessons and pass every quiz; verify one certificate appears with the correct student/course snapshot and stable ID on repeat access/download.
15. Leave one lesson incomplete or one quiz below threshold; verify no certificate is issued and the dashboard lists requirements.
16. Use a second student to request the first student's certificate ID; expect `404`. Inspect the PDF in landscape A4 and verify its name, course, ID, and issue/completion details.

## Coverage limits

The tests do not spin up Express, use a real MongoDB, render React components in a DOM, or automate the browser. The controller and service tests stub model interfaces, and model tests inspect schema validation/index declarations; they do not prove live database index creation/race behavior. The frontend build passed, but certificate rendering and timer interactions still require the manual browser checks above. Future tests could add an isolated test database, Supertest/API tests, React Testing Library, and Playwright journeys.
