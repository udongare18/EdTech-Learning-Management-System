# Technical Assessment — 150 Questions and Answers

Answers are written in first-person speaking style and refer to current Learnwell source. Related deep dives: [timed quiz](Advanced-Quiz-Timer-Explanation.md), [certificates](Certificate-Implementation-Explanation.md), [quick code reference](Functionality-to-Code-Quick-Reference.md).

## Project and functionality (1–12)

1. **What problem does Learnwell solve?**  
   I bring course discovery, enrollment, lessons, quizzes, progress, and course completion certificates into one React/Express LMS.
2. **What roles exist?**  
   I store `STUDENT` and `ADMIN` in `User.role`; Admin is also labelled Instructor in the UI. I do not have a separate Instructor role.
3. **What is the main student journey?**  
   I browse `CourseListPage`, view details, enroll, complete lessons, take a quiz, and see dashboard progress/results.
4. **What can an Admin manage?**  
   I let ADMIN users create/update/delete courses, lessons, and quizzes and configure quiz duration/pass percentage.
5. **Is the app a separate landing page plus catalog?**  
   No separate marketing landing page exists. `/` redirects by identity, and `/courses` is the public catalog (`App.jsx`).
6. **Are recommendations personalized?**  
   No. `studentDashboard` selects up to three recent published courses that the student is not enrolled in.
7. **Does Admin see individual student progress?**  
   I show enrollment counts and aggregate dashboard stats, but there is no dedicated roster/student-by-student report page.
8. **Does the UI enforce security by itself?**  
   No. `ProtectedRoute` improves navigation; `protect`, `allowRoles`, `requireCourseAccess`, and controller enrollment checks enforce APIs.
9. **How is course progress calculated?**  
   I round completed lesson count divided by total lessons; with no lessons it is zero (`courseProgress`, `studentDashboard`).
10. **Does quiz pass status change course progress?**  
    No. I keep lesson progress separate from certificate eligibility and quiz passing.
11. **Is there a full attempt history screen?**  
    No. Attempts are stored, the result endpoint returns the latest for a quiz, and the dashboard displays up to five recent scores.
12. **What does course deletion remove?**  
    `deleteCourse` removes related lessons, quizzes, enrollments, progress, attempts for those quizzes, and certificates before deleting the course.

## JavaScript fundamentals (13–24)

13. **Why do I use `const` and `let`, not `var`?**  
    I use block-scoped declarations throughout; `var` is not used in app source. It makes reassignment scope clearer.
14. **Which data types are visible in my code?**  
    I use strings for names, numbers for indexes/scores, booleans for publication/loading, objects for API data, and arrays for questions/courses.
15. **What is a function in this project?**  
    `scoreQuiz` encapsulates answer validation and scoring; callers pass questions/answers and receive score/feedback.
16. **Where do I use arrow functions?**  
    I use them for callbacks such as `questions.map(...)`, React handlers, and `useEffect` callbacks.
17. **What is a callback example?**  
    In `LearningPage`, a callback passed to `setInterval` recalculates remaining time each second.
18. **What is a higher-order function example?**  
    Array `map` receives a transformation function, and `allowRoles(...roles)` returns middleware.
19. **What is destructuring?**  
    In `const { data } = await api.get(...)`, I extract the named `data` property from the Axios response.
20. **How is spread used?**  
    `setValues(current => ({...current,[field]:value}))` copies the prior object and updates one field without mutation.
21. **What is rest syntax in my code?**  
    `allowRoles(...roles)` collects passed role arguments into an array.
22. **Where do I use template literals?**  
    I construct API paths such as `` `/courses/${courseId}` `` and dynamic PDF text.
23. **What is a ternary example?**  
    `App.jsx` chooses the Admin or Student redirect based on `user.role`.
24. **Do I use classes and inheritance?**  
    I use one explicit class: `AppError extends Error`. Domain models are Mongoose schemas/models, not my own class hierarchy.

## Advanced JavaScript (25–38)

25. **How do Promises appear?**  
    Axios and Mongoose return Promises; I await them or chain `.then/.catch`.
26. **Why `async`/`await`?**  
    It makes sequential async controller operations readable while rejected operations still flow to `express-async-handler`.
27. **Where do I use `Promise.all`?**  
    `attachCourseStats`, dashboards, and course workspace loading run independent database/API reads concurrently.
28. **Which array methods do I use?**  
    I use `map`, `filter`, `some`, `reduce`, and `sort` in list rendering, eligibility, scoring, and ordering. I should only claim other methods after locating an exact use.
29. **How is `reduce` used?**  
    `scoreQuiz` reduces correctness flags into a numeric score; dashboard reduces course percentages into an average.
30. **How do I use a `Set`?**  
    I use it for completed lesson IDs and certificate eligibility membership checks.
31. **How do I use a `Map`?**  
    `attachCourseStats` and dashboard logic use Maps keyed by stringified ObjectIds for fast count/progress lookup.
32. **What is optional chaining doing?**  
    `user?.role` safely handles an unauthenticated/initial state; a missing user does not throw.
33. **What is `??` used for?**  
    I use it for nullish defaults such as a prior quiz with no `durationMinutes` mapping to untimed.
34. **How are regular expressions used?**  
    Registration validates name/email/password patterns; course search escapes regex metacharacters before creating a case-insensitive search.
35. **How are dates used in the timer?**  
    The server stores `startedAt`/`expiresAt`; helper parses server time and expiry into milliseconds and seconds.
36. **Why use `setInterval` and `clearInterval`?**  
    The interval refreshes display/expiry checks; cleanup clears it when the effect is replaced or component unmounts.
37. **Why dynamically import jsPDF?**  
    `certificatePdf.js` imports `jspdf` only when building a certificate, avoiding loading it in the initial app bundle.
38. **Where do closures matter?**  
    Effect and event callbacks close over component variables; timer submission protection uses refs and functional state updates to avoid stale/duplicate actions.

## React concepts (39–52)

39. **Why functional components?**  
    All pages/components are functions returning JSX, with hooks for state/effects rather than class lifecycle methods.
40. **What is JSX?**  
    I describe UI as markup-like JavaScript expressions, for example `<Notice message={error} />`.
41. **What is a prop?**  
    `CourseCard` receives `course` and `enrolled`; `Modal` receives title, close callback, and children.
42. **What is state?**  
    State holds render-relevant data such as loading, courses, errors, and selected answers.
43. **Why use `useState`?**  
    It updates component state and triggers a rerender when an async response arrives or the user changes a value.
44. **Why use `useEffect`?**  
    I use it for API loads, auth restoration, event listeners, and countdown intervals—effects that synchronize with external systems.
45. **Why use `useRef`?**  
    `LearningPage` stores queued saves and submit locks in refs because they need persistence across renders but should not directly trigger rendering.
46. **Where is `useContext` used?**  
    `useAuth` reads `AuthContext`, shared by pages, layout, and protected routes.
47. **Which other hooks are used?**  
    `useCallback` stabilizes loader dependencies; Router hooks include `useNavigate`, `useParams`, `useLocation`, and `useSearchParams`.
48. **What does `useEffect` cleanup do?**  
    It clears intervals/listeners/timeouts and can prevent stale requests from updating unmounted components.
49. **What is a controlled component?**  
    Registration inputs bind `value` to React state and update through `onChange`.
50. **How are lists rendered?**  
    I use `.map` and stable keys such as course or quiz IDs.
51. **How does protected routing work?**  
    `ProtectedRoute` waits for auth, redirects signed-out visitors, checks optional role, then returns `<Outlet />`.
52. **Why doesn't React route protection secure the API?**  
    A user can call HTTP endpoints directly; backend middleware performs real authorization.

## Node.js, Express, and architecture (53–66)

53. **Why Node.js?**  
    I use JavaScript on the server for the LMS API and async database/request operations.
54. **What does Express do?**  
    It creates the HTTP app, route stack, middleware chain, and JSON responses in `server.js`.
55. **Why separate routes from controllers?**  
    Route files declare paths/middleware; controllers handle request validation and domain operations.
56. **What does `express-async-handler` do?**  
    It forwards rejected async controller promises to centralized Express error handling.
57. **What is middleware?**  
    It runs between request and controller to authenticate, authorize, check course enrollment, or handle errors.
58. **What does `protect` do?**  
    It reads Bearer token, verifies JWT, reloads User, and assigns `req.user`.
59. **What does `allowRoles` do?**  
    It checks `req.user.role` against allowed role arguments and returns 403 through `AppError` otherwise.
60. **What does `requireCourseAccess` do?**  
    It loads the course and permits ADMIN or an enrolled student; missing course is 404 and non-enrollment is 403.
61. **Why central error middleware?**  
    It maps validation, duplicate-key, cast and JSON parse errors consistently to `{message}` responses.
62. **How does the server start?**  
    `server.js` loads dotenv, checks `JWT_SECRET`, mounts middleware/routes, connects MongoDB, and only then listens.
63. **Why check `JWT_SECRET` at startup?**  
    The server must not issue/verify JWTs with an absent secret; startup fails explicitly.
64. **What does `config/db.js` return?**  
    `connectDB` awaits Mongoose connection and logs host/database; it does not return a custom connection object.
65. **Is authentication controller service-based?**  
    No separate auth service exists; `authController` coordinates validation, User model and token helper.
66. **What is a current error-handling limitation?**  
    Unexpected 5xx message text may be returned to clients. I log 5xx, but production should return generic text and keep details server-side.

## MongoDB and Mongoose (67–80)

67. **Why MongoDB here?**  
    I store course content and embedded MCQ question structures naturally as documents while using references for entities shared across workflows.
68. **Why Mongoose?**  
    It gives schemas, validators, references, indexes, model APIs and hooks over MongoDB.
69. **What is a schema?**  
    A schema defines fields, types, defaults, required constraints, references, and indexes.
70. **What is a model?**  
    A model is the Mongoose interface used by controllers/services to query and persist a collection.
71. **What is a collection?**  
    A MongoDB collection stores documents of the model's kind, similar loosely to a table.
72. **What is a document?**  
    One stored JSON-like record, with `_id` and fields.
73. **How are relationships represented?**  
    ObjectId references connect User/Course/Lesson/Quiz/Attempt/Certificate; quiz questions and answer snapshots are embedded.
74. **How is password stored?**  
    `User` pre-save hook uses bcryptjs hash cost 12; `select:false` excludes it from default queries.
75. **How does User compare passwords?**  
    `comparePassword` calls `bcrypt.compare` and returns a Promise resolving to a boolean.
76. **Which unique constraints are important?**  
    User email, Enrollment `(student,course)`, Progress `(student,course)`, active QuizAttempt `(student,quiz)` partial unique, certificate ID, Certificate `(student,course)`.
77. **What does `$addToSet` do?**  
    It appends a lesson ID only if it is not already present, making repeated completion idempotent.
78. **Are Mongoose references foreign keys?**  
    No. MongoDB does not enforce referential integrity; controllers and cascade cleanup maintain consistency.
79. **What is embedded in Quiz?**  
    Questions/options/correct index are subdocuments inside Quiz; timed attempts also keep prompt/options/key snapshots.
80. **Does schema declaration prove the production index exists?**  
    No. Index creation must be ensured in the target MongoDB; this suite inspects declarations but did not test a live database.

## REST APIs (81–92)

81. **What makes the API REST-like?**  
    I use HTTP methods and resource paths for courses, lessons, quizzes, enrollment, progress, attempts and certificates.
82. **What is a path parameter example?**  
    `:courseId` identifies the course in `/api/courses/:courseId`.
83. **What is a query parameter example?**  
    `/api/courses?search=...&category=...` filters public courses.
84. **How does frontend call the API?**  
    Shared `api.js` Axios instance uses `/api` by default and adds a bearer token in an interceptor.
85. **How are API errors displayed?**  
    `getErrorMessage` prefers server `response.data.message`; pages store and render it via `Notice` or field errors.
86. **Which endpoints are public?**  
    Health, register, login, public course list, and course details with optional auth; unpublished details require privilege/enrollment.
87. **Which endpoints are Admin-only?**  
    Course/lesson/quiz mutation, admin course list/detail, and admin dashboard.
88. **Which endpoints are Student-only?**  
    Enrollments, own courses, lesson completion/progress, quiz attempts/results, dashboard, and certificate endpoints.
89. **What is the untimed submit request?**  
    `POST /api/quizzes/:quizId/attempts` body `{answers:[index,...]}`; backend verifies enrollment and computes score.
90. **What is the current certificates API?**  
    `GET /api/certificates/me` evaluates/list; `GET /api/certificates/:certificateId` returns only the authenticated owner's record.
91. **What status does duplicate enrollment use?**  
    409 conflict, mapped from unique-index duplicate key.
92. **Where can I see all current routes?**  
    `backend/routes/authRoutes.js`, `courseRoutes.js`, `learningRoutes.js`, `certificateRoutes.js`, and [API documentation](07-API-Documentation.md).

## JWT and authorization (93–104)

93. **What data is in the token?**  
    `createToken` signs `{id:user._id}`; it does not embed a password or trust a client-supplied role.
94. **How long does a token last?**  
    `JWT_EXPIRES_IN`, with `7d` fallback in `createToken`.
95. **How is token validity checked?**  
    `jwt.verify` uses server `JWT_SECRET`; expired/invalid tokens become 401.
96. **Why reload the user for every protected request?**  
    `protect` reads current account/role state and rejects deleted accounts; authorization sees current DB role.
97. **How does optional authentication differ?**  
    `optionalProtect` allows no Authorization header but validates any supplied Bearer token.
98. **How is Admin signup protected?**  
    `validateRegistration` requires configured invitation and compares equal-length buffers with `timingSafeEqual`.
99. **Can frontend role be trusted?**  
    No. The backend reloads user and checks actual role before protected actions.
100. **How are lessons protected?**  
     Auth plus `requireCourseAccess` or controller enrollment checks; Admin can bypass enrollment.
101. **Can a Student read another student's certificate?**  
     The detail query filters on both certificate ID and `req.user._id`; it returns 404 if not owned.
102. **How does logout work?**  
     It removes `lms-token` and clears context; there is no server logout/revocation endpoint.
103. **What is the localStorage security tradeoff?**  
     XSS could read a bearer token. A production design should consider HttpOnly secure cookies/CSRF or hardened token rotation.
104. **What other security controls are missing?**  
     No rate limiting, email recovery/verification, refresh-token revocation or instructor ownership scope.

## Validation and errors (105–114)

105. **Why validate on frontend and backend?**  
     Client validation gives fast feedback; API validation protects direct or manipulated requests.
106. **How do you prevent duplicate email?**  
     Normalize, case-insensitive precheck, unique index, and duplicate-key error handling for races.
107. **Why cap password at 72 bytes?**  
     bcrypt input limit; I reject longer UTF-8 input instead of silently truncating.
108. **Why allow legacy weak password at login?**  
     New policy applies during registration; login only compares hash, preventing lockout of older accounts.
109. **How are quiz inputs validated?**  
     `validateQuizInput` checks nonblank title, non-empty questions, prompt, at least two nonempty options, valid answer index, duration and threshold.
110. **How are attempt answers validated?**  
     `scoreQuiz` requires matching count and integer index bounds; timed flow allows `-1` only via option.
111. **How is course search regex safe?**  
     `searchFilter` escapes regex metacharacters before building pattern.
112. **How does error handler treat Mongoose validation?**  
     It sends HTTP 400 with joined schema messages.
113. **How does it map duplicate key and cast errors?**  
     Duplicate key to 409; cast error to 404.
114. **Can unexpected errors be exposed?**  
     Yes, current code uses `error.message` in the response; I identify this as a production hardening task.

## Timed quiz and automatic submission (115–128)

115. **How does Admin set duration?**  
     `saveQuiz` sends `durationMinutes`; controller requires whole number 1–180 or null.
116. **When does the timer start?**  
     Only after Student presses Start and `startTimedAttempt` creates/resumes the attempt.
117. **Who generates `startedAt` and `expiresAt`?**  
     Backend `new Date()` and duration arithmetic; not browser timestamps.
118. **How is remaining time calculated?**  
     `remainingSeconds` compares absolute expiry with local time adjusted by server offset.
119. **Why not decrement a counter?**  
     Tab throttling/refresh could cause drift/reset; absolute expiry recalculation remains tied to server deadline.
120. **What saves answers?**  
     `chooseTimedAnswer` queues `PATCH /answers`; the server validates and conditionally updates active unexpired attempt.
121. **What does refresh do?**  
     `LearningPage.load` calls `/attempts/current`, recovers answers and expiry from stored attempt and resumes it.
122. **Can the student change the timer in DevTools?**  
     They can alter display locally, but server answer writes and finalization check stored expiry/status.
123. **How is duplicate submission prevented?**  
     UI `useRef` Set lock plus backend idempotent status check, versioned atomic update, and unique active-attempt index.
124. **How are unanswered answers scored?**  
     Timed attempt stores `-1`; `scoreQuiz` allows it only for timed and marks it incorrect.
125. **What if two submits arrive together?**  
     Compare-and-set update checks `__v`/status/expiry; one wins, the other rereads/retries and returns existing result.
126. **What happens if the browser closes?**  
     MongoDB attempt and last saved answers persist; no browser action occurs while closed; next relevant access finalizes if expired.
127. **Is there background expiry processing?**  
     No. Expired attempts finalize on next start/current/save/result or related access.
128. **What if offline answer selection never reached server?**  
     It may not be in final score; server can only use last accepted saved answers. Client retries automatic submission when possible.

## Certificate and PDF (129–139)

129. **What is required for a certificate?**  
     Enrollment, nonempty content, all lessons complete, and at least one passing submitted attempt for every quiz.
130. **How is a quiz pass computed for eligibility?**  
     Rounded score/total percentage compared to each Quiz's configured `passingPercentage`.
131. **Why separate eligibility from course progress?**  
     Progress is lesson-only; certification also depends on quiz passes and enrollment.
132. **Where is the rule implemented?**  
     Pure `evaluateCertificateEligibility` in `backend/utils/certificateEligibility.js`.
133. **Why is there a certificate service?**  
     `evaluateAndIssueCertificate` is shared by lesson completion, quiz submissions, and certificate-list access.
134. **How does previously completed course qualify?**  
     `GET /api/certificates/me` reevaluates each current enrollment and issues if existing records meet requirements.
135. **How is certificate ID generated?**  
     `randomBytes(9).toString('hex').toUpperCase()` with `LW-` prefix.
136. **How are duplicates prevented?**  
     Unique `(student,course)` and certificate-ID indexes plus duplicate-key recovery.
137. **How is ownership validated?**  
     Student-only route and query filters by authenticated student; unauthorized record appears as 404.
138. **How does PDF download work?**  
     `certificatePdf.js` dynamically imports jsPDF, builds A4 landscape layout and calls `.save()` with safe filename.
139. **Is `completedAt` exact final lesson time?**  
     Not currently. It is set at first certificate issuance/evaluation moment, alongside `issuedAt`.

## Testing, design, performance and edge cases (140–150)

140. **What tests did I run now?**  
     `npm test`: 43 backend and 5 frontend tests passed; `npm run build` succeeded.
141. **Do tests run against live MongoDB?**  
     No. Several tests mock model functions; model tests inspect schema validation/index definitions.
142. **Are React pages tested in a browser?**  
     No automated DOM/browser suite is configured; frontend tests cover timer/PDF helper functions.
143. **What does `quizTimer.test.js` verify?**  
     Server-offset countdown, formatting and invalid expiry behavior.
144. **What does certificate PDF test verify?**  
     Filename sanitization, A4 landscape document dimensions and expected certificate identity/content.
145. **Why use indexes?**  
     They support lookup patterns and enforce uniqueness even if concurrent requests pass an application precheck.
146. **Is course deletion atomic?**  
     No; multiple `deleteMany` operations run in `Promise.all`, without a transaction.
147. **How did I preserve untimed behavior?**  
     Existing duration defaults to null, ordinary submit route stays, and timed-only `-1` acceptance is opt-in in scoring.
148. **Why use `Promise.all`?**  
     Independent reads/deletes can run concurrently; I use it for dashboard/count queries and workspace loads. It is not a transaction.
149. **What would I improve first?**  
     I would add isolated MongoDB/HTTP integration and Playwright journeys, generic 5xx responses, rate limiting, and transactional cascade cleanup.
150. **How do I explain the whole design confidently?**  
     “I separate presentation, API routing, authorization, domain logic and persistence. The browser requests actions; the server validates identity, enrollment and data, calculates outcomes, and persists them. The timer and certificate rules are server verified, with UI state used for feedback.”
