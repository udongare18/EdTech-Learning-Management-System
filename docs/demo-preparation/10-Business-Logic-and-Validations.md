# 10. Business Logic and Validations

## Core business rules

### Duplicate user registration

The registration validator normalizes email using `trim().toLowerCase()`. `authController.register` checks with case-insensitive collation before insert. The User schema has a unique email index; duplicate-key errors are mapped to `409` and “An account with this email address already exists.” The pre-check improves the common path; the unique index handles concurrent requests.

### Duplicate enrollment

The controller checks for an existing student/course enrollment and the `Enrollment` model has a unique compound index `{ student, course }`. Both layers matter: application logic gives a clear response, while MongoDB enforces uniqueness under concurrent traffic.

### Course publication and access

- Public catalog lists published courses.
- Only an admin can create, edit, publish/unpublish, or delete courses.
- Unpublished course details are visible only to an admin or a learner who already has enrollment.
- Lesson/quiz access requires an authenticated admin or an enrolled student.
- Admin is a global role, not limited to the course instructor field.

### Lesson order and completion

Lessons have integer-style `order` values (schema minimum 1/default 1) and are returned sorted by order. Completion is stored in `Progress.completedLessons`, a set-like array of Lesson references. `$addToSet` makes completion idempotent: clicking complete again does not add another copy.

### Course progress formula

For a course with at least one lesson:

```text
course progress (%) = round(completed lessons / total lessons × 100)
```

For zero lessons, progress is `0`. Example: complete 2 of 5 lessons:

```text
round(2 / 5 × 100) = 40%
```

The student dashboard’s overall progress is the rounded average of the progress percentages for enrolled courses. The course-level calculation and overall average are implemented in [dashboardController.js](../../backend/controllers/dashboardController.js#L10-L46). Progress rows are unique for each student/course pair.

### Quiz score formula

`correctAnswer` is an index into a question’s `options` array. The student submits one option index per question. Backend scoring verifies the answer count and each integer index range, compares each answer to the corresponding stored correct index, and counts correct responses.

```text
score = number of selected indexes equal to correctAnswer
percentage = round(score / number of questions × 100)
```

Example: 4 correct of 5:

```text
score = 4/5
percentage = round(4 ÷ 5 × 100) = 80%
```

The scoring utility is [quizScoring.js](../../backend/utils/quizScoring.js#L1-L19). Submitted attempt answers, feedback, question snapshot, score, and total are saved in `quizattempts`.

For timed attempts, an unanswered answer is stored as `-1` and scores as incorrect. The attempt snapshots its question text/options and answer key at server-generated start time. Answers are persisted as they change; the server expiry is authoritative, writes after expiry are rejected, and an expired attempt is finalized on its next access. Manual and automatic submission use one idempotent finalization path. This lifecycle does not replace the existing untimed submission endpoint or change its scoring contract.

### Correct-answer protection

The student quiz-list response strips `correctAnswer`; admins receive it for editing. On submission, the server uses its stored key rather than trusting a client score. The result feedback exposes the correct answer after submission as review content. This means the key is not available before attempting, but users may inspect it after an attempt; no attempt limit is imposed by the reported implementation.

### Dashboard calculations

Admin dashboard counts course, student, enrollment, lesson, and quiz records and returns recently updated courses. Student dashboard combines their enrollments/progress and recent quiz attempts, computes progress percentages, and includes a small number of published recommendations. These counts derive from live model queries in [dashboardController.js](../../backend/controllers/dashboardController.js#L1-L57).

### Certificate eligibility and issuance

Certificate eligibility is evaluated separately from the existing lesson-only progress percentage. A learner must be enrolled; the course must contain at least one lesson or quiz; all lessons must be completed; and every quiz must have a passing attempt at that quiz’s configured `passingPercentage` (default 60). Courses without quizzes can qualify after all lessons are complete; quiz-only courses can qualify after all quizzes pass. The backend evaluates after lesson completion/quiz submission and on certificate-list access so previously completed work can qualify. A unique student/course index prevents duplicate certificates; existing certificate snapshots are returned unchanged. Downloading a PDF only renders the stored snapshot and does not issue another record.

### Course deletion cleanup

`DELETE /api/courses/:courseId` finds the course and its quiz IDs, removes its lessons/quizzes/enrollments/progress/certificates and quiz attempts for the deleted quizzes, then removes the course. The frontend requires explicit confirmation before invoking the endpoint.

**Consistency caveat:** the operations are parallel but not wrapped in a transaction. If one fails, related records may be only partly removed. A transaction or retryable deletion job is a production enhancement, not currently implemented.

## Validation matrix

### Registration field validation

| Field | Frontend | Backend / database | Error cases |
|---|---|---|---|
| Full name | Required, trim on submit, 2–100 Unicode letters/marks with spaces, hyphens, apostrophe, period. | Shared backend rule plus User schema validator. | Required, too short, invalid characters/numeric-only, >100. |
| Email | `type=email`, required, trimmed/lowercase, email pattern. | Normalize, validate format, collation duplicate check, unique index. | Required, invalid syntax, duplicate `409`. |
| Password | Required, checklist for length/upper/lower/number/symbol and bcrypt byte limit. | Same policy before create; Mongoose validator for new users. bcrypt save hook hashes. | Required or policy message; >72 UTF-8 bytes rejected, never truncated. |
| Confirm password | Required and exact match. | Registration controller validates; never persisted. | Required or mismatch. |
| Account type | Select Student/Admin only. | Validator allows only `STUDENT` or `ADMIN`; Mongoose role enum. | Unsupported/manipulated role rejected. |
| Invite code | Hidden/cleared for Student; required for Admin. | Required and compared securely with environment config; not returned/persisted. | Missing `400`, incorrect `403`. |

### Other validation and authorization

- **Course:** title, description, category required; field lengths/type checks and Mongoose constraints.
- **Lesson:** controller checks title/content; model validates order minimum; optional video URL is passed to Mongoose/schema behavior. Type/format checks for URL are not a comprehensive schema validation layer.
- **Quiz:** title and non-empty questions; each prompt and options; at least two non-empty options; correct answer index must exist. Optional timer must be an integer from 1–180; passing percentage must be an integer from 1–100.
- **Quiz attempt:** exactly one integer answer per question, each index in bounds (or `-1` for unanswered timed questions); must have authorized enrollment. Timed attempts must be active and not expired for answer changes.
- **Certificate:** eligibility is computed from enrollment, non-empty course content, every lesson completion, and a passing attempt for every quiz. Student identity and course data are loaded by the backend, never accepted from a student payload.
- **Enrollment:** published course exists; duplicate blocked by application check and unique index.
- **Lesson access/completion:** lesson/course membership and student enrollment are checked on server.
- **Authentication:** missing, malformed, invalid, or expired token is rejected; login uses generic invalid email/password response.
- **Authorization:** admin-only route uses `ADMIN`; student-only actions require `STUDENT`; course-access middleware additionally checks enrollment.
- **HTTP body:** JSON parser limits request body to 1 MB.

## Error path from API to screen

1. Controller or Mongoose throws an error.
2. `express-async-handler` forwards async errors.
3. `errorHandler.js` maps it to status and `{ message }`.
4. Axios rejects the request.
5. `getErrorMessage` prefers `response.data.message`; the page displays it in an inline Notice or field-level error.

Expected errors should remain specific (invalid credentials, duplicate email, duplicate enrollment, not found, forbidden). The current unexpected 5xx message may expose internal details; see [security limitations](08-Authentication-and-Security.md#genuine-limitations-before-production).

## Assignment validation traceability

| Mandatory LMS validation | Implementation |
|---|---|
| Prevent duplicate registration | `authController.register`, `registrationValidation.js`, unique User email index. |
| Validate login credentials | `authController.login`; bcrypt `comparePassword`. |
| Restrict admin functionality | `middleware/auth.js` role guard on admin route groups. |
| Prevent duplicate enrollment | `learningController.enroll`; unique compound Enrollment index. |
| Validate mandatory fields | registration utility, course/lesson/quiz controllers, Mongoose models. |
| Prevent unauthorized lesson access | `courseAccess.js` and lesson route middleware/controller checks. |
| Calculate quiz scores correctly | `quizScoring.js`; server-side answer comparison. |
| Handle/display API errors | `errorHandler.js`, `api.js`, page-level Notice/field feedback. |

For the test evidence per validation, see [testing and test cases](11-Testing-and-Test-Cases.md).
