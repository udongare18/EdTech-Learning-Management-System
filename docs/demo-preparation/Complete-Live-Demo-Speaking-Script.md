# Complete Live Demo Speaking Script

Use synthetic accounts and a disposable course. Do not expose `.env`, invitation code, real tokens, passwords, or real learner information. A browser demo is manual evidence; do not describe it as an automated end-to-end test.

## Preparation checklist

- Start MongoDB using the already configured local service; do not recreate or reset the database.
- In the project root run `npm run dev`. Check API `GET /api/health`.
- Prepare an Admin account and a separate Student account.
- Create/publish a disposable course with two lessons and at least one MCQ quiz. Configure a short timed quiz only if you have time to complete it.
- If demonstrating auto-submit, choose a short duration and have an enrolled student already on the preflight page. A timer has a 1-minute minimum.
- Confirm each account is using safe test data, and open the code snippets/files below in advance.

## Short version — about five minutes

| Time / action | What I show and say | Source to open if asked |
|---|---|---|
| 0:00 Intro/catalog | “I built Learnwell, a React and Express LMS backed by MongoDB and Mongoose. Students browse and enroll, complete lessons, take quizzes, and track progress; Admin users manage course content.” Show catalog search and category. | `frontend/src/pages/CoursePages.jsx`: `CourseListPage`; `backend/controllers/courseController.js`: `listCourses`. |
| 0:40 Authentication | Show login or register validation. “The client gives quick feedback; the backend repeats validation, hashes passwords with bcryptjs, and issues a JWT. Admin signup also needs a server-side invite code.” | `AuthPages.jsx`, `AuthContext.jsx`, `authController.js`, `registrationValidation.js`. Never show the invite value. |
| 1:15 Admin flow | Show admin dashboard and course manager. “The counts come from MongoDB. Courses can be created, updated, published or kept as drafts, searched, filtered, and deleted after explicit confirmation.” | `AdminPage.jsx`, `AdminCoursesPage.jsx`, `courseController.js`. |
| 2:00 Student flow | Sign in as student, open course, enroll, complete one lesson. “Enrollment is protected and unique; lesson completion is stored with `$addToSet`, which makes a repeat click idempotent.” | `CourseDetailsPage`, `LearningPage.completeLesson`, `Enrollment.js`, `Progress.js`. |
| 2:50 Timed assessment | Show quiz configuration or preflight. “The timer starts only after Start Quiz. The API persists answers and expiry; refreshing resumes. The backend, not the displayed countdown, enforces expiry.” If possible show timer and result. | `LearningPage`, `quizTimer.js`, `QuizAttempt.js`, `finalizeTimedAttempt`. |
| 3:50 Certificate | Open My Certificates and preview/download. “The backend checks every lesson and quiz against its threshold. One certificate per student/course is stored; the PDF is rendered from that record.” | `certificateEligibility.js`, `certificates.js`, `Certificate.js`, `certificatePdf.js`. |
| 4:35 Close | “The current automated suite passes 43 backend and 5 frontend helper tests, and the production build passes. I have not run live MongoDB/HTTP integration or browser automation, so those are manual verification limits.” | `docs/demo-preparation/11-Testing-and-Test-Cases.md`. |

## Detailed version — about fifteen minutes

| Time | Click/show | First-person speaking script | Code path |
|---|---|---|---|
| 0:00–0:45 | Catalog landing | “I’ll show the learner and administrator journeys in this LMS. The root route redirects by authentication state; the public course catalog is the starting point for a visitor.” | `App.jsx`, `CourseListPage`. |
| 0:45–1:45 | Search and category; open detail | “Search and category are query parameters. The API only returns published courses publicly, populates the instructor name, and computes lesson, quiz and enrollment counts from related collections.” | `courseController.listCourses`, `searchFilter`, `attachCourseStats`. |
| 1:45–2:45 | Registration checks | “I validate a 2–100 character Unicode-compatible name, normalized email, password complexity and confirmation. Student/Admin is the role choice; Admin requires a configured invitation. Passwords are hashed before persistence.” | `RegisterPage`, `getRegistrationErrors`, `validateRegistration`, User pre-save. |
| 2:45–3:30 | Login, show role route | “Login selects the password hash only for comparison. The API returns a signed token and public user. The context stores the token and restores the session with `/auth/me`; role routes improve navigation, while Express middleware enforces permissions.” | `LoginPage`, `AuthContext`, `protect`, `allowRoles`. |
| 3:30–4:20 | Admin dashboard | “These counts are database queries, and recent courses are real records. The dashboard reloads after the course page dispatches a custom event on a successful deletion.” | `adminDashboard`, `AdminPage`, `AdminCoursesPage.confirmDeleteCourse`. |
| 4:20–5:45 | Create or edit course | “I can define the required title, description and category, and choose published or draft. The public catalog filters drafts. The API validates the body and stores the current Admin as instructor.” | `saveCourse`, `createCourse`, `updateCourse`, Course model. |
| 5:45–6:45 | Content workspace; lesson form | “Lessons are ordered and belong to a course. Students need enrollment to read or complete them. Completion is idempotent and feeds the progress record.” | `LearningPage`, `createLesson`, `completeLesson`, `requireCourseAccess`. |
| 6:45–7:45 | Quiz builder | “I create MCQs with options and a correct option index. Student list responses omit the key. The server validates question structure and scores the answers itself.” | `saveQuiz`, `validateQuizInput`, `listQuizzes`, `scoreQuiz`. |
| 7:45–8:30 | Configure duration/pass threshold | “I can set a whole-minute duration between 1 and 180, or leave it disabled for an untimed quiz. Passing percentage is 1–100 with a default of 60; it informs certificate eligibility, not the scoring formula.” | `Quiz.js`, `createQuiz`, `updateQuiz`. |
| 8:30–9:15 | Student browse/enroll | “I sign in as a student, browse the published course and enroll. The server checks publication and a unique index prevents duplicate student/course rows.” | `CourseDetailsPage.enroll`, `learningController.enroll`, Enrollment model. |
| 9:15–10:00 | Lessons/progress | “I open the learning workspace, complete a lesson and see the percentage change. The progress calculation is completed lessons divided by total lessons; quiz pass state is separate.” | `LearningPage.completeLesson`, `courseProgress`, `studentDashboard`. |
| 10:00–11:45 | Timed quiz | “Before starting, the student sees duration and question count. Start creates or resumes an attempt with server timestamps and saves the question snapshot. The timer displays remaining time from expiry and a server offset. Each answer is persisted. Refresh restores the same expiry.” | `startTimedAttempt`, `LearningPage.load`, `quizTimer.js`, `chooseTimedAnswer`. |
| 11:45–12:30 | Submit/result | “I can submit manually; at zero the client requests automatic submission. The server independently checks time, scores the last saved answers, and uses an atomic status/version update to avoid a second result. Unanswered questions are incorrect.” | `finalizeTimedAttempt`, `submitTimedAttempt`, `scoreQuiz`, `QuizResultPage`. |
| 12:30–13:40 | Finish work and certificates | “A certificate requires enrollment, non-empty content, every lesson complete and every quiz passed. The service runs after relevant actions and when the certificate list loads, so older eligible work can qualify.” | `evaluateCertificateEligibility`, `evaluateAndIssueCertificate`. |
| 13:40–14:20 | Preview/PDF | “The preview displays the saved certificate snapshot. jsPDF is imported only for download and writes an A4 landscape PDF. Download doesn't create a certificate.” | `CertificateSection`, `CertificatePreview`, `certificatePdf.js`. |
| 14:20–15:00 | Testing and architecture | “Routes, middleware, controllers, models and utilities have separate responsibilities. Automated tests cover unit/model/controller/service/helper logic. A live database/browser integration run remains outside the recorded verification.” | `server.js`, `routes/`, `tests/`, test guide. |

## Complete technical demonstration version

### A. Introduction and objective

> “I developed Learnwell to demonstrate a complete learning cycle. A learner discovers a course, enrolls, completes lessons, attempts an assessment, checks progress, and earns a certificate when required criteria are met. An Admin manages courses, lessons and quizzes.”

### B. Technology stack and request path

> “The browser UI is React with React Router. Axios calls a Node.js/Express REST API. Mongoose defines schemas, validation and indexes; MongoDB persists the records. The request travels through route middleware to a controller, then to a model or service. The browser never connects directly to MongoDB.”

Open `frontend/src/main.jsx`, `frontend/src/App.jsx`, `backend/server.js`, `backend/routes/learningRoutes.js`, and `backend/middleware/auth.js`.

### C. Public pages and identity

Show `/courses` and filters; show public course details and the instructor/counts. Explain that enrollment is only offered to authenticated Students. Demonstrate form validation with synthetic inputs. Avoid displaying a valid invite code or JWT.

> “The UI validates immediately, but the backend repeats the policy. New passwords require mixed character classes and are capped at 72 UTF-8 bytes because of bcrypt. Existing login does not impose a new registration policy on a legacy password.”

Open `AuthPages.jsx`, `registrationValidation.js`, `authController.js`, `User.js`, then `AuthContext.jsx`.

### D. Admin content

Show actual dashboard figures; create a disposable course as draft then publish it. Search and filter it. Add a lesson and quiz. Set duration and threshold. Demonstrate the delete confirmation on a separate disposable course only.

> “The UI asks for confirmation, but the API also checks the Admin role. Course deletion removes dependent lessons, quizzes, enrollments, progress, quiz attempts and certificates. Those deletions run in parallel and are not transactional, so I only demonstrate on disposable data.”

Open `AdminCoursesPage.jsx`, `courseRoutes.js`, `courseController.js`, and the schemas. Be clear no student roster/per-student Admin report exists.

### E. Student learning and progress

Use the student account to enroll, inspect content, complete a lesson, and open My Courses/dashboard.

> “The backend checks enrollment before lesson and quiz access. Progress is lesson-only: rounded completed lesson count divided by total lessons; it is not the certificate eligibility formula.”

Show a quiz result with answer review after submission. Explain attempt records persist; the UI presents the latest result and recent five scores, not a complete attempt-history page.

### F. Timed quiz

Show the preflight before starting, then timer and selections. Refresh once if adequate time remains. For automatic submission, use short test duration and allow it to expire.

> “The timer begins from server `startedAt` and `expiresAt`; server time is authoritative. The React interval only refreshes the display. A partial unique index allows one in-progress attempt per learner and quiz; compare-and-set conditions use status/version/expiry when saving or finalizing. An unanswered item is -1 and scores wrong.”

Open `QuizAttempt.js`, `startTimedAttempt`, `saveTimedAnswers`, `finalizeTimedAttempt`, `quizTimer.js`, and React timer effect. Mention that there is no cron/background finalizer; next relevant request finalizes an expired attempt.

### G. Certificate and PDF

Complete test requirements, open certificate section, preview and download.

> “The certificate service checks evidence in MongoDB rather than trusting a client claim. Unique indexes prevent duplicate awards. Its immutable snapshot is reused for repeat viewing or download. The PDF is generated client-side on demand; the certificate record is issued by the backend.”

Open `certificateEligibility.js`, `certificates.js`, `Certificate.js`, `certificateController.js`, `CertificatePreview`, and `certificatePdf.js`. Explain `completedAt` is the issuance/evaluation moment currently, not a separately captured exact last-activity time.

### H. Database and security

Show Compass only if using a safe synthetic database view. Explain ObjectId references, embedded quiz questions/attempt snapshots, bcrypt hash, and unique indexes. Do not reveal real values.

> “JWT proves identity; role middleware and enrollment checks authorize. Certificate lookups are scoped by the current student. The server computes quiz scores and certificate eligibility. JWT is stored in localStorage in this implementation, so XSS token theft is a production risk. There is also no rate limiting or token revocation endpoint.”

### I. Testing and conclusion

> “I ran the root test command: 43 backend and 5 frontend helper tests passed, with no failures. The Vite production build succeeded. These include stubs and schema checks; I did not run live MongoDB/Express integration or browser automation. I would prioritize those journeys before production.”

## If something fails during the demo

Do not hide it. State the actual UI/API error, distinguish expected design from a failed run, and use the test matrix to identify whether the workflow is unit-tested, manually observed, or not verified. Do not reset the database as a troubleshooting shortcut.
