# 15. Quick Revision Cheat Sheet

## 30-second project introduction

Learnwell is a React + Express LMS using MongoDB. Students browse and enroll in published courses, complete lessons, attempt untimed or timed quizzes, track progress, and can earn a completion certificate. Admins create and manage courses, lessons, and quizzes. JWT protects private APIs; backend rules validate roles, enrollment, duplicate records, quiz scores, timer deadlines, and certificate eligibility.

## Stack and architecture

- React 18.3.1, React Router 7.18.7, Axios 1.21.1, Vite 6.4.6.
- jsPDF 4.2.1 is dynamically loaded to generate landscape A4 certificates in the browser.
- Node 24.11.0 in current workspace (README supports Node 20+), Express 4.22.3, Mongoose 8.24.11.
- MongoDB `EdTech_LMS`; supplied local server 9.0.8.
- `routes → middleware → controllers → Mongoose models → MongoDB`.
- React → Axios JSON HTTP → Express API → Mongoose → MongoDB.

## Important files

- Frontend root/routing/auth: `frontend/src/main.jsx`, `App.jsx`, `context/AuthContext.jsx`.
- Frontend client/UI: `services/api.js`, `services/registrationValidation.js`, `components/ProtectedRoute.jsx`, `components/Modal.jsx`.
- Frontend workflows: `pages/AuthPages.jsx`, `CoursePages.jsx`, `StudentPages.jsx`, `AdminPage.jsx`, `AdminCoursesPage.jsx`.
- Backend boot/config: `backend/server.js`, `config/db.js`, `.env.example`.
- Backend routes/controllers: `routes/*.js`, `controllers/authController.js`, `courseController.js`, `learningController.js`, `dashboardController.js`, `certificateController.js`.
- Backend security/domain: `middleware/auth.js`, `courseAccess.js`, `utils/registrationValidation.js`, `utils/quizScoring.js`, `utils/certificateEligibility.js`, `services/certificates.js`.
- Data: `backend/models/User.js`, `Course.js`, `Lesson.js`, `Quiz.js`, `Enrollment.js`, `Progress.js`, `QuizAttempt.js`, `Certificate.js`.

## Database collections

`users`, `courses`, `lessons`, `quizzes`, `enrollments`, `progresses`, `quizattempts`, `certificates`.

Relationships use ObjectId references; quiz questions and attempt snapshots/feedback are embedded. Unique indexes include `users.email`, `(student,course)` in enrollments, progress and certificates, and `certificateId`.

## Key endpoints

- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- `GET /api/courses`, admin `POST/PUT/DELETE /api/courses/:courseId`
- `POST /api/enrollments/:courseId`, `GET /api/enrollments/me`
- `GET /api/courses/:courseId/lessons`, `PATCH /api/lessons/:lessonId/complete`
- `GET /api/courses/:courseId/quizzes`, `POST /api/quizzes/:quizId/attempts` (untimed)
- Timed quiz: `POST /api/quizzes/:quizId/attempts/start`, `GET .../current`, `PATCH .../:attemptId/answers`, `POST .../:attemptId/submit`
- Certificates: `GET /api/certificates/me`, `GET /api/certificates/:certificateId`
- `GET /api/progress/:courseId`
- `GET /api/dashboard/student`, `GET /api/dashboard/admin`

Full endpoint table: [API documentation](07-API-Documentation.md).

## Business calculations

```text
course progress = round(completed lessons / total lessons × 100), or 0 if none
2 of 5 lessons = 40%
quiz percentage = round(correct answers / question count × 100)
4 of 5 correct = 80%
overall student progress = rounded average of enrolled-course percentages
```

Quiz answers and scores are verified/calculated on the backend. Student quiz-list responses hide the answer indexes; feedback can reveal them after submission.

Timed attempts persist answers and use server-generated start/expiry times; resuming does not reset the clock. Certificates require enrollment, non-empty content, every lesson completed, and each quiz passed at its configurable threshold (default 60%). Certificate eligibility is separate from course progress.

## Registration/security reminders

- Name: required, 2–100 Unicode-compatible characters, trimmed.
- Email: required, normalized lowercase/trim, case-insensitive duplicate check + unique index.
- New password: min 8, upper/lower/number/special, max 72 UTF-8 bytes; bcrypt hash.
- Confirmation exact match; not stored.
- Account role only `STUDENT` or `ADMIN`; Admin invite checked server-side.
- Login does not reapply new password complexity to older accounts.
- JWT in `localStorage` is a current limitation; backend checks signature/current role on every protected request.

## JavaScript/React topics to mention

`const`/`let`, modules, objects/arrays, destructuring, spread, template literals, conditional rendering, `map`, `filter`, `some`, `includes`, `reduce`, optional chaining, `??`, event callbacks, Promise chains, `async`/`await`, `try/catch`, React state/effects/context, browser `localStorage`, and DOM focus handling.

`var` and `sessionStorage` are not used in application code. `.find()` appears as Mongoose model queries (`Model.find(...)`), while array logic in the domain primarily uses `map`, `filter`, `some`, `every`, `reduce`, and `sort`. `AppError` is the project class extending JavaScript `Error`.

## Test status to state accurately

- Latest recorded run: **43 backend + 5 frontend helper tests passed, 0 failed**.
- Latest recorded frontend production build: **passed**.
- Manual browser observations: registration errors/checklist/password toggle/conditional invite field and modal display/pending state.
- Delete API cancel/failure/success flow: **not conclusively verified end-to-end**.
- Live MongoDB/Express integration, React DOM/browser automation, and current dependency audit: **not recorded as run**.

## Key answers

- **Duplicate enrollments?** Controller check plus MongoDB compound unique index.
- **Student reading lessons?** Backend enrollment middleware rejects unauthorized access.
- **Why server-side validation?** A caller can bypass the browser.
- **Course deletion?** Explicit cascade cleanup, but no transaction today.
- **Scores?** Calculated from stored answer indexes, not trusted from client.
- **Production priorities?** Integration/UI tests, secure token storage/revocation, rate limiting, generic 5xx messages, cascade transaction, ownership rules, pagination/monitoring.

## Demo reminders

1. Never show `.env`, invitation code, real token, password, or personal student data.
2. Use a disposable course before demonstrating deletion.
3. Explain that the UI hides controls for usability, while Express enforces authorization.
4. Say “the video URL is stored” rather than “the app hosts videos.”
5. Distinguish automated tests, browser observations, and unverified flows.
6. Be ready to calculate 2/5 = 40% and 4/5 = 80%.
