# Functionality-to-Code Quick Reference

Use the table as an index during a review. All endpoints are under `/api`; protected calls carry the Bearer JWT added by `frontend/src/services/api.js`. Access is enforced by backend middleware, not solely by the UI.

| Functionality | Frontend file | Frontend function/component | API endpoint | Backend controller | Service/utility | Model(s) | Main concepts |
|---|---|---|---|---|---|---|---|
| Public course catalog/search | `frontend/src/pages/CoursePages.jsx` | `CourseListPage` | `GET /courses?search=&category=` | `courseController.listCourses` | `searchFilter`, `attachCourseStats` | Course, Lesson, Quiz, Enrollment | effects, controlled inputs, debounce, `map`, `Set` |
| Course details | `CoursePages.jsx` | `CourseDetailsPage` | `GET /courses/:courseId` | `courseController.getCourse` | `attachCourseStats` | Course, Lesson, Quiz, Enrollment | route params, async requests, conditional render |
| Register | `AuthPages.jsx`, `AuthContext.jsx` | `RegisterPage`, `register` | `POST /auth/register` | `authController.register` | `validateRegistration`, `normalizeEmail` | User | controlled forms, regex, validation, async/await |
| Login/current identity | `AuthPages.jsx`, `AuthContext.jsx` | `LoginPage`, `login` | `POST /auth/login`, `GET /auth/me` | `login`, `currentUser` | `createToken`, `userResponse` | User | JWT, storage, interceptor, context |
| Logout/protected UI | `Layout.jsx`, `ProtectedRoute.jsx` | `signOut`, `ProtectedRoute` | No logout API; `/auth/me` restores session | `protect`, `allowRoles` | — | User | context, router, localStorage |
| Admin dashboard | `AdminPage.jsx` | `AdminPage` | `GET /dashboard/admin` | `dashboardController.adminDashboard` | — | Course, User, Enrollment, Quiz, Lesson | `Promise.all`, counts, effect cleanup |
| Admin course search/filter | `AdminCoursesPage.jsx` | `loadCourses` | `GET /admin/courses?search=&category=&published=` | `courseController.listAdminCourses` | `searchFilter`, `addCategoryFilter`, `attachCourseStats` | Course and content models | `useCallback`, debounce, query parameters |
| Create/edit/publish course | `AdminCoursesPage.jsx` | `saveCourse`, `startCreate`, `startEdit` | `POST /courses`, `PUT /courses/:courseId` | `createCourse`, `updateCourse` | — | Course | controlled form, conditional POST/PUT |
| Delete course/cascade | `AdminCoursesPage.jsx` | `requestDeleteCourse`, `confirmDeleteCourse` | `DELETE /courses/:courseId` | `courseController.deleteCourse` | — | Course, Lesson, Quiz, Enrollment, Progress, QuizAttempt, Certificate | confirmation modal, Promise concurrency |
| Admin course detail | `StudentPages.jsx` | `LearningPage` | `GET /admin/courses/:courseId` | `courseController.getAdminCourse` | `attachCourseStats` | Course | role branch |
| Lesson management | `StudentPages.jsx` | `saveLesson`, `removeLesson` | `POST/PUT/DELETE /courses/:courseId/lessons[/\:lessonId]` | `createLesson`, `updateLesson`, `deleteLesson` | — | Lesson, Progress | forms, route params, confirmation |
| Student lesson list/access | `StudentPages.jsx` | `LearningPage.load` | `GET /courses/:courseId/lessons` | `learningController.listLessons` | `requireCourseAccess` middleware | Lesson, Course, Enrollment | async data loading, `Promise.all` |
| Lesson completion | `StudentPages.jsx` | `completeLesson` | `PATCH /lessons/:lessonId/complete` | `learningController.completeLesson` | `evaluateAndIssueCertificate` | Lesson, Enrollment, Progress, Certificate | `$addToSet`, state `Set`, async |
| Course progress | `StudentPages.jsx` | `LearningPage.load` | `GET /progress/:courseId` | `learningController.courseProgress` | — | Enrollment, Progress, Lesson | derived calculation, rounding |
| Quiz list | `StudentPages.jsx` | `LearningPage.load` | `GET /courses/:courseId/quizzes` | `learningController.listQuizzes` | — | Quiz | response shaping, omit answer key for Student |
| Quiz create/edit | `StudentPages.jsx` | `saveQuiz`, `editQuiz` | `POST/PUT /courses/:courseId/quizzes[/\:quizId]` | `createQuiz`, `updateQuiz` | `validateQuizInput` | Quiz | nested arrays, coercion, validation |
| Quiz delete | `StudentPages.jsx` | `removeQuiz` | `DELETE /courses/:courseId/quizzes/:quizId` | `deleteQuiz` | — | Quiz, QuizAttempt | confirm, dependent cleanup |
| Untimed quiz attempt | `StudentPages.jsx` | `submitQuiz` | `POST /quizzes/:quizId/attempts` | `learningController.submitAttempt` | `scoreQuiz` | Quiz, Enrollment, QuizAttempt | array validation, mapping, reduction |
| Start/resume timed attempt | `StudentPages.jsx` | `startTimedQuiz`, `LearningPage.load` | `POST /quizzes/:quizId/attempts/start`, `GET .../current` | `startTimedAttempt`, `getCurrentTimedAttempt` | `verifyQuizEnrollment`, `timedAttemptResponse` | Quiz, Enrollment, QuizAttempt | state machine, server clock |
| Save timed answers | `StudentPages.jsx` | `chooseTimedAnswer` | `PATCH /quizzes/:quizId/attempts/:attemptId/answers` | `saveTimedAnswers` | `verifyQuizEnrollment` | QuizAttempt | queued Promises, immutable updates |
| Timed countdown/auto-submit | `StudentPages.jsx`, `quizTimer.js` | interval effect, `submitTimedQuiz` | `POST /quizzes/:quizId/attempts/:attemptId/submit` | `submitTimedAttempt`, `finalizeTimedAttempt` | `scoreQuiz` | QuizAttempt | interval cleanup, refs, CAS/version |
| Quiz result | `StudentPages.jsx` | `QuizResultPage` | `GET /quizzes/:quizId/attempts/me` | `getQuizResult` | may finalize expiration and evaluate certificate | Quiz, QuizAttempt | derived feedback, conditional render |
| Student dashboard/progress/recs | `StudentPages.jsx` | `StudentDashboardPage`, `MyCoursesPage` | `GET /dashboard/student` | `studentDashboard` | — | Enrollment, Progress, Lesson, QuizAttempt, Course | aggregation, `Map`, reduce/filter |
| Certificate eligibility/list | `StudentPages.jsx` | `StudentDashboardPage`, `MyCoursesPage` | `GET /certificates/me` | `certificateController.myCertificates` | `evaluateAndIssueCertificate`, `evaluateCertificateEligibility` | Enrollment, Course, Lesson, Progress, Quiz, QuizAttempt, Certificate | backend evaluation, immutable snapshot |
| Certificate detail | Dashboard preview data; backend endpoint is available | `CertificatePreview` uses returned record | `GET /certificates/:certificateId` | `certificateController.getCertificate` | ownership query | Certificate | authenticated ownership |
| Certificate PDF | `StudentPages.jsx`, `certificatePdf.js` | `downloadCertificate`, `downloadCertificatePdf` | No PDF API; uses returned certificate record | No controller | `createCertificatePdf`, `certificateFilename` | Certificate data snapshot | dynamic import, jsPDF, browser download |
| Health | No current page caller | — | `GET /health` | inline in `server.js` | — | — | Express route |

## Route security shortcut

- Public: `GET /api/health`, `GET /api/courses`, optional-auth `GET /api/courses/:courseId`, register/login.
- Admin: course/lesson/quiz mutation, admin course list/detail, admin dashboard.
- Student: enrollment, own courses, lesson completion/progress, quiz attempts/results, student dashboard, certificates.
- Protected learning routes additionally check `requireCourseAccess` or controller enrollment checks.

For code explanations, see [Functionality-Wise Code Explanation](Functionality-Wise-Code-Explanation.md), [timed quiz deep dive](Advanced-Quiz-Timer-Explanation.md), and [certificate deep dive](Certificate-Implementation-Explanation.md).
