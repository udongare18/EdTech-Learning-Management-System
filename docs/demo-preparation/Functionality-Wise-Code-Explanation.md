# Functionality-Wise Code Explanation

This is a source-grounded study guide for the ordinary LMS flows. The detailed timer and certificate paths have their own documents: [Advanced Quiz Timer Explanation](Advanced-Quiz-Timer-Explanation.md) and [Certificate Implementation Explanation](Certificate-Implementation-Explanation.md). File names below are relative to the project root.

## How to describe the architecture

> “I separated the system by responsibility. React pages render the user flow and call one shared Axios client. Express routes declare URL and middleware, middleware authenticates/authorizes, controllers validate and coordinate the domain, Mongoose models enforce data shapes and indexes, and MongoDB persists the records.”

For a Spring Boot comparison: an Express route plus middleware is similar to URL mapping plus filters/interceptors; a controller maps closely to `@RestController`; Mongoose model/schema combines persistence mapping and schema constraints rather than using a separate JPA entity/repository pair.

## Backend folders and files

| File/folder | Responsibility and connections |
|---|---|
| `backend/config/db.js` | Exports async `connectDB()`, which calls `mongoose.connect(process.env.MONGODB_URI)` and logs database host/name. Called by `server.js`; connection rejection prevents server listen. |
| `backend/controllers/` | HTTP handlers. `authController.js` registers/logs in; `courseController.js` lists/CRUDs courses and counts; `learningController.js` implements enrollment, lessons, quizzes, results/progress; `dashboardController.js` builds student/admin summaries; `certificateController.js` evaluates/list/detail certificates. Controllers receive Express `req,res`, and `express-async-handler` forwards rejected promises. |
| `backend/models/` | Mongoose schemas/models: `User`, `Course`, `Lesson`, `Enrollment`, `Progress`, `Quiz`, `QuizAttempt`, `Certificate`. Model exports are imported by controllers/services/tests. |
| `backend/middleware/auth.js` | `protect` verifies Bearer JWT, loads `User`, sets `req.user`; `optionalProtect` does the same only when a token is supplied; `allowRoles(...roles)` returns middleware checking the current user role. |
| `backend/middleware/courseAccess.js` | `requireCourseAccess` loads course, permits ADMIN or checks Enrollment, stores `req.course`, then calls `next()`. |
| `backend/middleware/errorHandler.js` | `notFound` creates a 404 `AppError`; `errorHandler` maps validation/duplicate/cast/JSON errors to status and `{ message }`, logs 5xx. Current behavior returns `error.message` for unexpected 5xx, a known production hardening issue. |
| `backend/routes/` | `authRoutes.js`, `courseRoutes.js`, `learningRoutes.js`, `certificateRoutes.js` bind HTTP methods to handlers/middleware. Route order is explicit and routes mount in `server.js`. |
| `backend/utils/AppError.js` | Small `Error` subclass carrying `statusCode`; controllers throw it for intentional client errors. |
| `backend/utils/registrationValidation.js` | Name/email/password/role/invitation validation, email normalization, and timing-safe invite comparison. Reused in controller and tests. |
| `backend/utils/quizScoring.js` | `scoreQuiz(questions, answers, options)` validates answer count/indexes, produces feedback, calculates score/percentage. Timed-only `allowUnanswered` permits sentinel `-1`. |
| `backend/utils/certificateEligibility.js` | Pure `evaluateCertificateEligibility(...)`: checks enrollment, empty content, completed lesson set, and quiz passing thresholds; returns `{eligible,requirements}`. |
| `backend/services/certificates.js` | `evaluateAndIssueCertificate(student,courseId)` loads evidence, calls eligibility utility, creates an immutable random-ID certificate or returns existing one. The service is shared by lesson/quiz/dashboard flows. |
| `backend/tests/` | Node built-in `node:test` suite for registration, models, scoring, controllers, timer, and certificate logic. Most controller/service tests mock Mongoose methods. |
| `backend/server.js` | Loads dotenv, checks `JWT_SECRET`, creates/configures Express, mounts routes and error middleware, connects DB, then listens. |
| `backend/package.json` | ES module metadata, `dev`/`start`/`test` scripts and backend dependency ranges. |
| `backend/package-lock.json` | Exact dependency resolution metadata; npm uses it for reproducible installs. |
| `backend/.env` | Local secrets/configuration. It was not read or reproduced here. Never include it in assessment screenshots or source control. |
| `backend/.env.example` | Safe variable names/placeholders, including `PORT`, `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `ADMIN_INVITE_CODE`, `CLIENT_ORIGIN`. |
| Root `.gitignore` | Excludes `node_modules`, frontend build output, `backend/.env`, root `.env`, npm debug logs. No separate backend `.gitignore` exists. |

### Backend controller/function index

The following index identifies the current exported HTTP functions and private helpers by their exact source file. Express handlers receive `(req,res,next)` through `express-async-handler`; they send JSON and generally return no explicit value to their caller.

| File | Function | Responsibility / inputs used |
|---|---|---|
| `controllers/authController.js` | `createToken(user)` | Private helper; signs user ID with environment secret/expiry and returns token string. |
|  | `userResponse(user)` | Private helper; returns only id/name/email/role. |
|  | `register(req,res)` | Reads body; validates, normalizes email, checks duplicate, creates User, returns 201 token/user. |
|  | `login(req,res)` | Reads email/password; validates, finds user with password selected, compares hash, returns token/user or 401. |
|  | `currentUser(req,res)` | Serializes `req.user` loaded by `protect`. |
| `controllers/courseController.js` | `attachCourseStats(courses)` | Private async helper; three aggregations; returns courses with lesson/quiz/enrollment counts. |
|  | `searchFilter(search)` | Validates and escapes search string; returns Mongo filter or null. |
|  | `addCategoryFilter(filter,category)` | Mutates the passed filter after category validation. |
|  | `listCourses(req,res)` | Public published catalog with optional search/category and categories array. |
|  | `listAdminCourses(req,res)` | Admin filtered list, including drafts. |
|  | `getCourse(req,res)` | Loads public course, checks unpublished access, populates instructor and counts. |
|  | `getAdminCourse(req,res)` | Admin course detail with counts. |
|  | `createCourse(req,res)` | Validates mandatory fields/publication flag; sets instructor from `req.user`; returns 201. |
|  | `updateCourse(req,res)` | Validates and updates course fields; 404 if missing. |
|  | `deleteCourse(req,res)` | Deletes dependent records then course; returns message. |
| `controllers/learningController.js` | `enroll(req,res)` | Published-course check; creates Enrollment and Progress; duplicate → 409. |
|  | `myCourses(req,res)` | Populates current student's enrollments and returns courses. |
|  | `listLessons(req,res)` | Lists course lessons sorted by order (route has course access middleware). |
|  | `createLesson(req,res)` | Validates title/content and creates lesson. |
|  | `updateLesson(req,res)` | Validates and updates lesson scoped to course. |
|  | `deleteLesson(req,res)` | Deletes lesson and pulls its ID from progress rows. |
|  | `completeLesson(req,res)` | Checks enrollment, `$addToSet`s lesson, evaluates certificate. |
|  | `listQuizzes(req,res)` | Shapes quiz response; excludes answer index except for Admin. |
|  | `validateQuizInput(body,updating)` | Private; validates quiz fields, questions, timer and pass threshold. |
|  | `createQuiz(req,res)` / `updateQuiz(req,res)` | Validates and persists quiz configuration/questions. |
|  | `deleteQuiz(req,res)` | Deletes quiz and its attempt documents. |
|  | `timedAttemptResponse(attempt)` | Private serializer; excludes private correct-answer snapshot. |
|  | `finalizeTimedAttempt(id,studentId,options)` | Private atomic/retrying timed finalization; returns submitted attempt. |
|  | `verifyQuizEnrollment(quizId,studentId)` | Private lookup/authorization helper; returns Quiz or throws 404/403. |
|  | `startTimedAttempt(req,res)` | Creates or reuses active timed attempt; returns expiry and server time. |
|  | `getCurrentTimedAttempt(req,res)` | Loads current attempt; finalizes it if expired. |
|  | `saveTimedAnswers(req,res)` | Validates/persists answer array only for active unexpired owner attempt. |
|  | `submitTimedAttempt(req,res)` | Finalizes timed attempt, evaluates certificate, returns score percentage and status. |
|  | `submitAttempt(req,res)` | Existing untimed flow; validates enrollment and calls `scoreQuiz`. |
|  | `courseProgress(req,res)` | Returns lesson completion totals/percentage after enrollment check. |
|  | `getQuizResult(req,res)` | Finalizes expired active attempt if needed; returns latest result and feedback. |
| `controllers/dashboardController.js` | `studentDashboard(req,res)` | Queries enrolled courses/progress/recent attempts/recommendations and returns aggregate response. |
|  | `adminDashboard(req,res)` | Queries platform counts and latest five courses. |
| `controllers/certificateController.js` | `myCertificates(req,res)` | Loads current student's enrollments and evaluates each course; returns certificates and requirements. |
|  | `getCertificate(req,res)` | Finds a certificate scoped by certificate ID and authenticated student. |
| `services/certificates.js` | `evaluateAndIssueCertificate(student,courseId)` | Loads evidence, calls eligibility utility, issues or returns existing Certificate. |
| `utils/certificateEligibility.js` | `evaluateCertificateEligibility(input)` | Pure rule evaluation; returns eligibility and requirements. |
| `utils/quizScoring.js` | `scoreQuiz(questions,answers,options)` | Validates answers, returns score/total/percentage/feedback. |
| `utils/registrationValidation.js` | `isValidName`, `isValidEmail`, `normalizeEmail`, `getRegistrationErrors`, `isPasswordValid`, `validateRegistration` | Shared validation primitives; `validateRegistration` throws status-bearing AppError for first issue. |
| `middleware/auth.js` | `protect`, `optionalProtect`, `allowRoles(...roles)` | Required/optional identity and reusable role authorization. |
| `middleware/courseAccess.js` | `requireCourseAccess` | Course existence and ADMIN/enrollment gate. |
| `middleware/errorHandler.js` | `notFound`, `errorHandler` | 404 forwarding and centralized error-to-JSON mapping. |
| `config/db.js` | `connectDB()` | Async Mongoose connection from environment URI. |

Each route imports the exported handlers it uses. Private helpers remain unexported because only the controller/service module calls them.

### Model quick schema and Spring comparison

| Model | Main fields/constraints | Hook/relationship |
|---|---|---|
| User | `name`, unique normalized `email`, hidden `password`, role enum `ADMIN|STUDENT`, timestamps | pre-save bcrypt hash; compare method |
| Course | title/description/category, required User instructor reference, published default true, timestamps | indexes on publication/category/date and update date |
| Lesson | Course reference, title/content, optional URL default empty, order min 1/default 1 | timestamps |
| Enrollment | User student and Course references, `enrolledAt` default now | unique student/course |
| Progress | User student and Course references, `completedLessons` Lesson IDs | unique student/course |
| Quiz | Course reference/title/questions; optional duration null or 1–180; passing 1–100/default 60 | embedded questions validate options/key index |
| QuizAttempt | student/quiz refs, answers/question/feedback, score/total, timed state and snapshots | partial unique active student/quiz |
| Certificate | student/course refs, unique certificate ID, immutable names/dates | unique student/course; student/issue-date index |

Compared with PostgreSQL + JPA, MongoDB stores flexible BSON documents rather than rows with enforced foreign keys. Mongoose references are ObjectIds and are populated by queries; they do not cascade automatically. Embedded quiz questions are stored in the same quiz document. A JPA design might use entity classes, repositories and join tables, while this app uses Mongoose model methods directly from controllers/services. Application cascades and database unique indexes therefore matter.

### Backend request path

```text
HTTP request → Express route → protect/role/course-access middleware
             → async controller → service/utility when needed
             → Mongoose model operation → JSON response
             → errorHandler if an error is forwarded
```

`server.js` order matters: JSON parsing and route mounts precede `notFound`, which precedes `errorHandler`. The health route is inline and public. MongoDB connect completes before `app.listen`.

### Imported dependency map

| File/group | Important imports and why |
|---|---|
| `server.js` | `dotenv/config` loads environment variables; `express` creates app/parser; `cors` applies origin policy; `connectDB` gates startup; route modules mount API groups; `notFound/errorHandler` terminate error flow. |
| `config/db.js` | `mongoose` provides the database connection function. |
| `authController.js` | `express-async-handler` forwards async errors; `jsonwebtoken` signs tokens; `User` persists/loads identity; `AppError` carries HTTP status; registration helpers normalize/validate. |
| `courseController.js` | Course/content/enrollment/progress/attempt/certificate models query or cascade course records; `AppError` represents validation/not-found. |
| `learningController.js` | Enrollment/Lesson/Progress/Quiz/QuizAttempt/Course models support learning; `scoreQuiz` centralizes scoring; certificate service is called after qualifying activity. |
| `dashboardController.js` | Mongoose models supply counts, enrollments, progress, attempts and recommendations. |
| `certificateController.js` | Enrollment loads current student's courses; Certificate does owner-scoped reads; shared service evaluates; AppError reports not-found. |
| `services/certificates.js` | Node `crypto.randomBytes` creates unpredictable IDs; Mongoose models read evidence/write awards; pure eligibility helper evaluates rules. |
| `utils/registrationValidation.js` | Node `crypto.timingSafeEqual` compares invite values; AppError converts validation to HTTP error. |
| `utils/quizScoring.js` | AppError reports invalid answer data; no database import keeps this utility deterministic. |
| `middleware/auth.js` | `jsonwebtoken` verifies; async wrapper forwards failures; User loads identity; AppError maps authentication errors. |
| `middleware/courseAccess.js` | Async wrapper plus Enrollment/Course models and AppError implement the access gate. |
| Models | `mongoose` creates schemas/models; User additionally imports bcryptjs and registration validation. |
| Frontend pages | React hooks manage lifecycle/state; React Router provides navigation; shared Axios instance sends HTTP; reusable components provide consistent feedback. |

Lockfiles record resolved package versions. `backend/.env` is ignored and was not read or reproduced in this guide.

### Auth implementation snippet

From `backend/controllers/authController.js`:

```js
function createToken(user) {
  return jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
  });
}
```

1. A named function receives the persisted User document.
2. `jwt.sign` creates a signed token containing only the identity ID, not password or role.
3. Secret and expiry come from environment config; `7d` is fallback expiry.
4. The caller returns it with the limited `userResponse`, not the complete Mongoose document.

`register` validates first, normalizes email, performs a collation-aware duplicate check, creates the user, catches duplicate-key races, then returns 201. `login` validates required strings, queries the password explicitly with `.select('+password')`, calls `comparePassword`, and returns 401 on a generic credential mismatch. `currentUser` only serializes `req.user` after `protect`.

### Course and learning implementation details

- `courseController.searchFilter` rejects non-string search values, trims/escapes regex syntax, then searches title/description/category with case-insensitive regular expressions.
- `attachCourseStats` uses three Mongo aggregation queries in `Promise.all`; a `Map` indexes counts and the function adds them to `course.toObject()` values.
- `listCourses` always filters `published: true`; `listAdminCourses` supports optional category/search/publication filters.
- `createCourse`/`updateCourse` require nonblank title/description/category and validate Boolean publication state. Creation sets instructor to `req.user._id`.
- `deleteCourse` concurrently deletes lessons, quizzes, enrollments, progress, quiz attempts for the deleted quizzes, and certificates, then deletes the course. These deletes are not transactional.
- `enroll` requires a published course, creates Enrollment and initial Progress, and maps duplicate key to 409.
- `completeLesson` verifies lesson existence and student enrollment, updates progress with `$addToSet`, then evaluates certificate eligibility.
- `courseProgress` requires enrollment and computes rounded lesson completion; it does not include quiz scores.
- `studentDashboard` populates enrollments, computes per-course progress and overall rounded average, fetches latest five submitted attempts, and takes three recent non-enrolled published course recommendations.
- `adminDashboard` returns actual counts and up to five recent courses.

## Frontend folders and files

| File/folder | Responsibility and interactions |
|---|---|
| `frontend/index.html` | Browser document/root `#root`, metadata/title, loads `/src/main.jsx`. |
| `frontend/src/main.jsx` | Creates React root; wraps app with `StrictMode`, `BrowserRouter`, `AuthProvider`; imports global CSS. |
| `frontend/src/App.jsx` | Route table. `HomeRedirect` waits for auth restore and redirects according to role; routes public, student, shared authenticated, and admin pages. |
| `frontend/src/context/AuthContext.jsx` | `AuthProvider` owns user/loading state; restores from localStorage through `/auth/me`; provides `login`, `register`, `logout`. `useAuth()` exposes it to pages/layout. |
| `frontend/src/components/ProtectedRoute.jsx` | Shows loading; redirects anonymous visitors; checks optional role; renders nested route with `<Outlet>`. UI guard only, not server authorization. |
| `frontend/src/components/Layout.jsx` | Shared header/footer, role-specific sidebar links, responsive menu, current page title, sign-out action, nested `<Outlet>`. |
| `frontend/src/components/Modal.jsx` | Accessible dialog; `useRef` for DOM and current close/busy callbacks, `useEffect` installs Escape/focus trap and restores focus. |
| `frontend/src/components/Notice.jsx` | Displays message with status role; no content when empty. |
| `frontend/src/components/Loading.jsx` | Reusable loading status/spinner. |
| `frontend/src/components/EmptyState.jsx` | Reusable no-data title/description/action. |
| `frontend/src/components/Icon.jsx` | Inline SVG lookup by icon name; decorative `aria-hidden`. |
| `frontend/src/pages/AuthPages.jsx` | Login/register forms; controlled registration form, validations, touched/submitted fields, password toggles, inline server errors; uses AuthContext and shared message helper. |
| `frontend/src/pages/CoursePages.jsx` | Public catalog, debounced search/filter, course detail, enrollment status/action, reusable `CourseCard`. |
| `frontend/src/pages/StudentPages.jsx` | Student dashboard/My Courses; shared course learning page with admin lesson/quiz builders or student lesson/quiz experience; quiz results; certificate components. |
| `frontend/src/pages/AdminPage.jsx` | Admin statistics and recent course activity; subscribes to custom `learnwell:course-data-changed` event. |
| `frontend/src/pages/AdminCoursesPage.jsx` | Admin course filters/cards/create/edit modal/delete confirmation and event dispatch on successful deletion. |
| `frontend/src/services/api.js` | One Axios client, base URL from `VITE_API_URL` or `/api`, request interceptor adds token, `getErrorMessage` extracts readable error. |
| `frontend/src/services/registrationValidation.js` | Client-side parity for name/email/password/confirm/role and password checklist; backend remains authoritative for invite code. |
| `frontend/src/services/quizTimer.js` | Pure clock offset, remaining seconds, and `MM:SS` formatting helpers. |
| `frontend/src/services/certificatePdf.js` | Safe filename, dynamic jsPDF import, layout/drawing, and download. |
| `frontend/src/styles.css` | Project-owned Learnwell design tokens, responsive layout, modal, timer states, certificates, and component styling. |
| `frontend/vite.config.js` | React plugin and local `/api` proxy to Express at port 5000. |
| `frontend/package.json` / `package-lock.json` | Scripts/dependencies and pinned resolution. |
| Root `package.json` / `package-lock.json` | Root scripts (`dev`, `build`, `start`, `test:backend`, `test:frontend`, `test`) and `concurrently` dependency resolution. |

### React component responsibilities

| Component/page | Inputs/props | State/effects and interactions |
|---|---|---|
| `App` / `HomeRedirect` | No props; reads `useAuth` | Declares nested routes; HomeRedirect waits for loading and redirects by role. |
| `AuthProvider` / `useAuth` | Provider receives `children` | Owns `user/loading`; effect restores JWT session; exposes async login/register/logout. |
| `ProtectedRoute` | Optional `role` | Reads auth; renders loading, redirects, or `<Outlet>`. |
| `Layout` | Router outlet | Sidebar open state, auth user, pathname; role-aware links; `signOut` clears context then navigates. |
| `LoginPage` | No props | Error/busy; submits `FormData`, calls context login and navigates; catches API error. |
| `RegisterPage` | No props | Controlled values, touched/submitted, field/server errors, visibility toggles; updateField clears role-dependent invite and stale errors. |
| `CourseListPage` | No props | Courses/categories/search/category/enrolled IDs/error/loading; effects debounce search and load current student's enrollments. |
| `CourseDetailsPage` | `courseId` route param | Loads course/enrollment status; enroll handler posts and reports success/error. |
| `CourseCard` | `course`, optional `enrolled` | Stateless card; links to detail or learning based on enrollment. |
| `StudentDashboardPage` | No props | Loads student dashboard and certificates; opens preview and downloads PDF; renders course progress, quiz scores and recs. |
| `MyCoursesPage` | No props | Loads dashboard/certificates, filters course records by progress, uses same PDF helper. |
| `LearningPage` | `courseId` route param, auth role | Loads course/lessons/quizzes/progress/current attempts; Admin gets lesson/quiz editing; Student gets completion/quiz flow. Timer refs and state are detailed in timer guide. |
| `QuizResultPage` | `quizId` route param | Loads own latest result and renders score, pass status and answer feedback; shows auto-submit notice. |
| `CertificateSection` | certificates, eligibility, callbacks | Renders earned cards and first four incomplete eligibility requirements; delegates preview/download actions. |
| `CertificatePreview` | certificate, close/download callbacks | Stateless branded certificate modal using saved snapshot. |
| `AdminPage` | No props | Loads admin stats; listens to custom course-data event and cleans up listener. |
| `AdminCoursesPage` | No props | Filter/form/modal/delete state; `useCallback` loader, debounce effect, URL `new=1` create modal, API CRUD. |
| `Modal` | title/description/close/children/wide/busy/tone | Focus trap and Escape/backdrop behavior; refs preserve latest callback/busy values. |
| `Notice`, `Loading`, `EmptyState`, `Icon` | Display props | Small reusable presentational components; no API ownership. |

`useMemo` in `AuthProvider` stabilizes its provided object until `user` or `loading` changes. `useCallback` in the Admin course page stabilizes `loadCourses` for the effect dependency. React Router hooks supply route params, location, query state and navigation.

### React explanation pattern

> “I use `useState` for state that changes what is rendered, `useEffect` for external side effects such as HTTP calls, event listeners, and timer intervals, and `useRef` for values like an in-flight submission lock that must persist between renders without causing a render. I clean up intervals/listeners in the effect return function.”

Examples:

```jsx
const [loading, setLoading] = useState(true);
useEffect(() => {
  let active = true;
  api.get('/courses').then(({ data }) => {
    if (active) setCourses(data.courses);
  });
  return () => { active = false; };
}, []);
```

`useState` initializes visible state. `useEffect` runs after render; the `active` flag prevents stale async completion from setting state after unmount. Returning cleanup is analogous to releasing a resource in a lifecycle hook.

React's state is not server persistence. `setState` rerenders; MongoDB-backed API calls are what persist enrollment, completion, quiz answers, results, and certificates.

## Important request/response walkthroughs

### Register and sign in

```text
RegisterPage/LoginPage → AuthContext register/login → Axios
→ authRoutes → register/login controller → registration utility/User model
→ bcrypt hook/JWT → response token+public user → localStorage/context → role redirect
```

Java/Spring analogy: controller+service validation, repository lookup, entity persistence, password encoder, and signed-token utility. There is no separate backend service class for authentication.

### Create and delete a course

```text
AdminCoursesPage → Axios POST/PUT/DELETE → courseRoutes
→ protect → allowRoles('ADMIN') → courseController
→ Course and dependent models → JSON response → refresh list/dashboard event
```

Create accepts `{title,description,category,published?}`; edit accepts the same required details and optional `published`. Delete requires a UI confirmation but authorization/data cleanup are enforced server-side.

### Enroll, learn, progress

```text
CourseDetailsPage → POST /enrollments/:courseId
→ protect → allowRoles('STUDENT') → enroll → Course check
→ Enrollment.create + Progress.create → response
```

Lesson list route requires authentication and `requireCourseAccess`. Completion route validates enrollment in the controller, uses `$addToSet`, and separately invokes the certificate service. Progress endpoint uses the same Progress/Lesson records but calculates lesson percentage only.

### Quiz scoring

```text
LearningPage submitQuiz → POST /quizzes/:quizId/attempts
→ protect → STUDENT role → submitAttempt → quiz + Enrollment lookup
→ scoreQuiz → QuizAttempt.create → evaluateAndIssueCertificate → response/result route
```

The client sends answer indexes, not a score. `scoreQuiz` validates count and indexes, maps each question to feedback, then reduces correctness booleans to a numeric score. Result view requests the latest attempt and renders feedback.

## End-to-end workflow index

1. **Student registration:** `RegisterPage → AuthContext.register → POST /auth/register → authRoutes → register → validateRegistration/normalizeEmail → User.create → bcrypt pre-save → createToken → token/public user → context/localStorage → dashboard`.
2. **Admin registration:** Same path with role `ADMIN`; `validateRegistration` requires server `ADMIN_INVITE_CODE` and timing-safe comparison. There is no separate Instructor account model.
3. **Login/session restore:** `LoginPage → AuthContext.login → POST /auth/login → login → User.findOne + comparePassword → JWT`. On reload, context reads localStorage then calls `GET /auth/me → protect → currentUser`.
4. **Course creation:** Admin form → `POST /courses → protect → allowRoles(ADMIN) → createCourse → Course.create(instructor=req.user._id)`.
5. **Course publishing:** Admin form submits `published` in create/update → controller validates Boolean → Course saved; public `listCourses` filters `published:true`.
6. **Course deletion:** Confirm modal → `DELETE /courses/:courseId → protect → ADMIN → deleteCourse → query quiz IDs → parallel related deletes → Course.deleteOne → refresh/event`. No transaction.
7. **Enrollment:** Detail page → `POST /enrollments/:courseId → protect → STUDENT → enroll → published Course lookup → Enrollment.create + Progress.create`; unique index prevents duplicate.
8. **Lesson completion:** Workspace → `PATCH /lessons/:lessonId/complete → protect → STUDENT → completeLesson → Lesson + Enrollment checks → Progress.$addToSet → certificate service → response`.
9. **Course progress:** Workspace → `GET /progress/:courseId → protect → STUDENT → courseProgress → Enrollment check → Progress lookup + Lesson count → rounded response`. Quiz score is not included.
10. **Untimed quiz submission:** `submitQuiz → POST /quizzes/:quizId/attempts → protect → STUDENT → submitAttempt → Quiz/Enrollment reads → scoreQuiz → QuizAttempt.create → certificate service → 201`.
11. **Timed quiz start:** preflight Start → `POST /quizzes/:quizId/attempts/start → protect → STUDENT → enrollment helper → create/reuse attempt with server timestamps and snapshots`.
12. **Timed answer save:** answer event → queued Axios `PATCH .../:attemptId/answers → role/enrollment checks → validate indexes → conditional update for active and unexpired attempt`.
13. **Automatic submit:** interval calculates expiry → locked client POST → server `finalizeTimedAttempt` checks actual time and status/version, scores saved answer snapshot, marks submitted once; later API access also finalizes expired attempts.
14. **Quiz score/result:** shared `scoreQuiz` validates and compares stored keys; result page calls `GET .../attempts/me`, controller returns own latest result and feedback.
15. **Certificate eligibility:** eligibility utility evaluates enrollment, course content, completed lessons, and every quiz threshold; separate from progress percentage.
16. **Certificate generation:** lesson/quiz completion or `GET /certificates/me → myCertificates → evaluateAndIssueCertificate → query evidence → eligibility utility → Certificate.create or existing record`.
17. **Certificate PDF download:** dashboard uses certificate snapshot → dynamic `import('jspdf')` → landscape A4 layout → `.save(filename)`. No HTTP PDF request and no new certificate record.

## JavaScript and React concepts actually in the code

| Concept | Actual evidence |
|---|---|
| `const` / `let` | Used throughout; `var` not used in application source. |
| Primitive/reference values | Strings, number scores, booleans, object API payloads, arrays of questions/courses, Sets for completed IDs. |
| Functions / arrow callbacks | Named controllers/components, callbacks to `map`, `Promise.then`, event handlers and hooks. |
| Higher-order functions | `map`, `filter`, `some`, `reduce`, `sort`, `Promise.all`, `setState` functional updater. |
| Async/await and Promises | Axios, Mongoose, controller handlers; `express-async-handler` forwards rejection. |
| ES modules | `import`/`export`; default model/client exports and named handlers/helpers. |
| Destructuring | Request body, Axios `{data}`, model/document fields. |
| Spread | Immutable React updates and response composition. Rest parameters appear in `allowRoles(...roles)`. |
| Template literals | API paths, messages, filenames, PDF text, CSS classes. |
| Ternary/logical operators | Role branches, conditional UI, optional field rendering. |
| Optional chaining / `??` | Optional user/course fields and defaults for previous quizzes. |
| Arrays/objects | Forms, API JSON, question banks, model results. |
| `every` | Validates mandatory course fields and quiz option arrays. |
| `find` | Mongoose `Model.find(...)` is widely used; the core domain logic does not need JavaScript `Array.prototype.find`. |
| Classes/inheritance | `AppError extends Error`; Mongoose internal models are library classes, not project-defined domain class hierarchy. |
| Regex | Email/name/password validation and escaped search. |
| Dates | `Date`, ISO timestamps, expiry comparisons, display date formatting. |
| Interval | Timed workspace uses `setInterval` and clears with `clearInterval`. |
| Dynamic import | `await import('jspdf')` on certificate PDF request. |
| Closure | Callbacks capture component scope; event/effect callbacks use current values or refs as implemented. |
| Browser storage/events | `localStorage` JWT, `window` timers/custom course refresh event, DOM focus in Modal. |
| JSON/HTTP | Axios serializes/parses request/response; Express `express.json` parses inbound bodies. |

Not implemented as distinct application features: user-defined class hierarchies beyond `AppError`, sessionStorage, server-rendered React, refresh tokens, or a REST-generated client.

## Assessment speaking summary

> “The browser does not talk to MongoDB directly. React calls an Express API using Axios. Express middleware verifies identity and role/enrollment, then controllers call Mongoose models. I keep scoring and certificate rules on the server so a browser cannot submit its own score or certificate eligibility. For the new timer I persist the attempt and let the server expiry control writes and submission; the browser timer is only the display.”
