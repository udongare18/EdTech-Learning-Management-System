# 7. REST API Documentation

All paths below include the `/api` prefix. Unless stated otherwise, request and response bodies use JSON. Protected requests send `Authorization: Bearer <JWT>`. Do not use real tokens in screenshots or shared Postman collections.

Protected endpoints require an `Authorization` header using the `Bearer` scheme and a locally issued JWT. The examples intentionally omit token values.

## Endpoint inventory

The route files were checked against the current source, including timed attempts and certificates. A concise full inventory with access requirements and request shapes follows; endpoints require `Content-Type: application/json` when sending JSON. Protected endpoints use the Bearer token provided by the frontend Axios interceptor.

| Method | Path (after `/api`) | Access | Request | Success |
|---|---|---|---|---|
| `GET` | `/health` | Public | — | `{status:"ok"}` |
| `POST` | `/auth/register` | Public | `{name,email,password,confirmPassword,role,adminInviteCode?}` | 201 `{token,user}` |
| `POST` | `/auth/login` | Public | `{email,password}` | 200 `{token,user}` |
| `GET` | `/auth/me` | Authenticated | — | 200 `{user}` |
| `GET` | `/courses` | Public | Query `search?`, `category?` | 200 `{courses,categories}` |
| `POST` | `/courses` | ADMIN | `{title,description,category,published?}` | 201 `{course}` |
| `GET` | `/courses/:courseId` | Optional auth; unpublished restricted | `courseId` | 200 `{course}` |
| `PUT` | `/courses/:courseId` | ADMIN | `{title,description,category,published?}` | 200 `{course}` |
| `DELETE` | `/courses/:courseId` | ADMIN | `courseId` | 200 `{message}` |
| `GET` | `/courses/:courseId/lessons` | ADMIN or enrolled Student | `courseId` | 200 `{lessons}` |
| `POST` | `/courses/:courseId/lessons` | ADMIN + course exists | `{title,content,videoUrl?,order?}` | 201 `{lesson}` |
| `PUT` | `/courses/:courseId/lessons/:lessonId` | ADMIN + course access | Lesson fields | 200 `{lesson}` |
| `DELETE` | `/courses/:courseId/lessons/:lessonId` | ADMIN + course access | IDs | 200 `{message}` |
| `GET` | `/courses/:courseId/quizzes` | ADMIN or enrolled Student | `courseId` | 200 `{quizzes}`; answer key only for Admin |
| `POST` | `/courses/:courseId/quizzes` | ADMIN + course exists | `{title,questions,durationMinutes?,passingPercentage?}` | 201 `{quiz}` |
| `PUT` | `/courses/:courseId/quizzes/:quizId` | ADMIN + course access | Quiz fields; optional timer/pass fields | 200 `{quiz}` |
| `DELETE` | `/courses/:courseId/quizzes/:quizId` | ADMIN + course access | IDs | 200 `{message}` |
| `GET` | `/admin/courses` | ADMIN | Query `search?`, `category?`, `published?` | 200 `{courses,categories}` |
| `GET` | `/admin/courses/:courseId` | ADMIN | `courseId` | 200 `{course}` |
| `POST` | `/enrollments/:courseId` | STUDENT | No body | 201 `{enrollment,message}` |
| `GET` | `/enrollments/me` | STUDENT | — | 200 `{courses}` |
| `PATCH` | `/lessons/:lessonId/complete` | STUDENT enrolled | `lessonId`; no body | 200 `{progress,certificate}` |
| `GET` | `/progress/:courseId` | STUDENT enrolled | `courseId` | 200 course/lesson count/percentage |
| `POST` | `/quizzes/:quizId/attempts` | STUDENT enrolled; untimed only | `{answers:[index,...]}` | 201 `{attempt,percentage,certificate}` |
| `POST` | `/quizzes/:quizId/attempts/start` | STUDENT enrolled; timed only | No body | 201 new or 200 resumed attempt; expiry and server time |
| `GET` | `/quizzes/:quizId/attempts/current` | STUDENT enrolled | `quizId` | 200 current attempt or null; may finalize expired |
| `PATCH` | `/quizzes/:quizId/attempts/:attemptId/answers` | STUDENT enrolled | `{answers:[index|-1,...]}` | 200 saved attempt/server time |
| `POST` | `/quizzes/:quizId/attempts/:attemptId/submit` | STUDENT enrolled | Optional `{automatic:true}` | 201 first submit/200 existing result |
| `GET` | `/quizzes/:quizId/attempts/me` | STUDENT | `quizId` | 200 latest own `{attempt}`; may finalize expired |
| `GET` | `/dashboard/student` | STUDENT | — | courses, progress, quizScores, recommendations |
| `GET` | `/dashboard/admin` | ADMIN | — | counts and recent courses |
| `GET` | `/certificates/me` | STUDENT | — | `{certificates,eligibility}`; evaluation may issue records |
| `GET` | `/certificates/:certificateId` | Certificate-owning STUDENT | ID | 200 `{certificate}`; not found/other owner returns 404 |

Expected common errors: 400 invalid/missing body, 401 missing/expired JWT or bad credentials, 403 role/enrollment restriction, 404 missing resource, 409 duplicate unique record or timed state conflict, 500 unexpected server error. Exact endpoint-specific status depends on controller path and error middleware.

| Method | Endpoint | Purpose / access | Request parameters/body | Success status / response |
|---|---|---|---|---|
| `GET` | `/api/health` | Health check; public. | None. | `200 { status: "ok" }` |
| `POST` | `/api/auth/register` | Register Student or invited ADMIN; public. | Body: `name,email,password,confirmPassword,role,adminInviteCode?`. | `201 { token, user: { id,name,email,role } }` |
| `POST` | `/api/auth/login` | Authenticate; public. | Body: `email,password`. | `200 { token, user }` |
| `GET` | `/api/auth/me` | Current authenticated profile. | Bearer token. | `{ user }` |
| `GET` | `/api/courses` | Published catalog; public. | Optional query: `search`, `category`. | `200 { courses, categories }`; each course also has lesson, quiz, and enrollment counts. |
| `POST` | `/api/courses` | Create course; `ADMIN`. | Body: `title,description,category,published?`. | `201 { course }` |
| `GET` | `/api/courses/:courseId` | Course detail; optional auth. Unpublished course requires admin or enrollment. | Path: `courseId`. | `200 { course }` |
| `PUT` | `/api/courses/:courseId` | Update course; `ADMIN`. | Path: `courseId`; body requires `title,description,category`, optional `published`. | `200 { course }` |
| `DELETE` | `/api/courses/:courseId` | Delete course and dependents; `ADMIN`. | Path: `courseId`. | `200 { message: "Course deleted." }` |
| `GET` | `/api/admin/courses` | Admin course list and content counts; `ADMIN`. | Optional query: `search,category,published`. | `200 { courses, categories }`; course objects include lesson, quiz, and enrollment counts. |
| `GET` | `/api/admin/courses/:courseId` | Admin course detail; `ADMIN`. | Path: `courseId`. | `200 { course }` |
| `GET` | `/api/courses/:courseId/lessons` | List lessons; `ADMIN` or enrolled learner. | Path: `courseId`; Bearer token. | `200 { lessons }` |
| `POST` | `/api/courses/:courseId/lessons` | Create lesson; `ADMIN`. | Path: `courseId`; body: `title,content,videoUrl?,order?`. | `201 { lesson }` |
| `PUT` | `/api/courses/:courseId/lessons/:lessonId` | Update lesson; `ADMIN`. | Path IDs; lesson fields in body. | `200 { lesson }` |
| `DELETE` | `/api/courses/:courseId/lessons/:lessonId` | Delete lesson; `ADMIN`. | Path IDs. | `200 { message: "Lesson deleted." }` |
| `GET` | `/api/courses/:courseId/quizzes` | List quizzes; `ADMIN` or enrolled learner. Correct indexes withheld from students. | Path: `courseId`; Bearer token. | `200 { quizzes }` |
| `POST` | `/api/courses/:courseId/quizzes` | Create MCQ quiz; `ADMIN`. | Path: `courseId`; body: `title,questions:[{prompt,options,correctAnswer}],durationMinutes?,passingPercentage?`. | `201 { quiz }`; duration omitted/null is untimed, passing percentage defaults to 60. |
| `PUT` | `/api/courses/:courseId/quizzes/:quizId` | Update quiz; `ADMIN`. | Path IDs; quiz title/questions and optional `durationMinutes`/`passingPercentage` in body. | `200 { quiz }`; omitted new fields are preserved. |
| `DELETE` | `/api/courses/:courseId/quizzes/:quizId` | Delete quiz; `ADMIN`. | Path IDs. | `200 { message: "Quiz deleted." }` |
| `POST` | `/api/enrollments/:courseId` | Enroll current student in published course; `STUDENT`. | Path: `courseId`; no body. | `201 { enrollment, message: "Successfully enrolled." }` |
| `GET` | `/api/enrollments/me` | Current student’s enrolled courses; `STUDENT`. | Bearer token. | `{ courses }` |
| `PATCH` | `/api/lessons/:lessonId/complete` | Mark lesson complete; enrolled `STUDENT`. | Path: `lessonId`; no body. | `200 { progress }` |
| `GET` | `/api/progress/:courseId` | Current student’s progress; `STUDENT`. | Path: `courseId`; Bearer token. | `200` progress data including completed lesson identifiers. |
| `POST` | `/api/quizzes/:quizId/attempts` | Submit quiz; enrolled `STUDENT`. | Path: `quizId`; body: `{ answers: [optionIndex, ...] }`. | `201 { attempt, percentage }` |
| `POST` | `/api/quizzes/:quizId/attempts/start` | Start or resume a timed attempt; enrolled `STUDENT`. | Path: `quizId`; no body. | `201` for a new attempt or `200` for a resumed attempt; includes saved attempt, expiry, and server time. |
| `GET` | `/api/quizzes/:quizId/attempts/current` | Get/resume the current timed attempt; enrolled `STUDENT`. | Path: `quizId`. | `200 { attempt, autoSubmitted?, serverNow }`; an expired attempt is finalized on access. |
| `PATCH` | `/api/quizzes/:quizId/attempts/:attemptId/answers` | Persist answer selections; enrolled `STUDENT`. | Path IDs; body: `{ answers: [optionIndex|-1, ...] }`. | `200 { attempt, serverNow }`; writes after expiry are rejected. |
| `POST` | `/api/quizzes/:quizId/attempts/:attemptId/submit` | Manually or automatically submit a timed attempt; enrolled `STUDENT`. | Path IDs; optional body `{ automatic: true }`. | `201` on first submission or `200` for an already finalized result; includes attempt, percentage, and auto-submit status. |
| `GET` | `/api/certificates/me` | Evaluate current student’s enrolled courses and list issued certificates; `STUDENT`. | No body. | `{ certificates, eligibility }`; may issue a newly eligible certificate. |
| `GET` | `/api/certificates/:certificateId` | Get one of the current student’s certificates; `STUDENT`. | Path: `certificateId`. | `200 { certificate }`; other students’ certificates return `404`. |
| `GET` | `/api/quizzes/:quizId/attempts/me` | Latest own quiz result; `STUDENT`. | Path: `quizId`; Bearer token. | `200 { attempt }` |
| `GET` | `/api/dashboard/student` | Student learning summary; `STUDENT`. | Bearer token. | Courses, progress, quiz scores, recommendations. |
| `GET` | `/api/dashboard/admin` | Actual admin statistics and recent courses; `ADMIN`. | Bearer token. | Counts and `recentCourses`. |

The protected GET endpoints return HTTP `200` on success: `/api/auth/me` returns `{ user }`, `/api/enrollments/me` returns `{ courses }`, `/api/progress/:courseId` returns the learner’s progress, and `/api/quizzes/:quizId/attempts/me` returns `{ attempt }`. The Student dashboard returns `{ courses, completedCourses, inProgressCourses, overallProgress, recommendations, quizScores }`; the Admin dashboard returns `{ courseCount, studentCount, enrollmentCount, quizCount, lessonCount, recentCourses }`. For protected routes, “no body” means the caller sends authentication in the request header, not a JSON body.

Primary route maps: [authRoutes.js](../../backend/routes/authRoutes.js#L1-L9), [courseRoutes.js](../../backend/routes/courseRoutes.js#L1-L21), [learningRoutes.js](../../backend/routes/learningRoutes.js#L1-L19). Controller mapping is also linked from [backend implementation](05-Backend-Implementation.md).

## Endpoint-to-route/controller map

| Method and path | Route definition | Controller |
|---|---|---|
| `GET /api/health` | Inline in [server.js](../../backend/server.js#L14) | Inline health response |
| `POST /api/auth/register` | [authRoutes.js](../../backend/routes/authRoutes.js#L6) | [`register`](../../backend/controllers/authController.js#L15) |
| `POST /api/auth/login` | [authRoutes.js](../../backend/routes/authRoutes.js#L7) | [`login`](../../backend/controllers/authController.js#L34) |
| `GET /api/auth/me` | [authRoutes.js](../../backend/routes/authRoutes.js#L8) | [`currentUser`](../../backend/controllers/authController.js#L45) |
| `GET /api/courses` | [courseRoutes.js](../../backend/routes/courseRoutes.js#L8) | [`listCourses`](../../backend/controllers/courseController.js#L44) |
| `POST /api/courses` | [courseRoutes.js](../../backend/routes/courseRoutes.js#L9) | [`createCourse`](../../backend/controllers/courseController.js#L90) |
| `GET /api/courses/:courseId` | [courseRoutes.js](../../backend/routes/courseRoutes.js#L10) | [`getCourse`](../../backend/controllers/courseController.js#L74) |
| `PUT /api/courses/:courseId` | [courseRoutes.js](../../backend/routes/courseRoutes.js#L11) | [`updateCourse`](../../backend/controllers/courseController.js#L102) |
| `DELETE /api/courses/:courseId` | [courseRoutes.js](../../backend/routes/courseRoutes.js#L12) | [`deleteCourse`](../../backend/controllers/courseController.js#L113) |
| `GET /api/courses/:courseId/lessons` | [courseRoutes.js](../../backend/routes/courseRoutes.js#L13) | [`listLessons`](../../backend/controllers/learningController.js#L29) |
| `POST /api/courses/:courseId/lessons` | [courseRoutes.js](../../backend/routes/courseRoutes.js#L14) | [`createLesson`](../../backend/controllers/learningController.js#L34) |
| `PUT /api/courses/:courseId/lessons/:lessonId` | [courseRoutes.js](../../backend/routes/courseRoutes.js#L15) | [`updateLesson`](../../backend/controllers/learningController.js#L43) |
| `DELETE /api/courses/:courseId/lessons/:lessonId` | [courseRoutes.js](../../backend/routes/courseRoutes.js#L16) | [`deleteLesson`](../../backend/controllers/learningController.js#L57) |
| `GET /api/courses/:courseId/quizzes` | [courseRoutes.js](../../backend/routes/courseRoutes.js#L17) | [`listQuizzes`](../../backend/controllers/learningController.js#L78) |
| `POST /api/courses/:courseId/quizzes` | [courseRoutes.js](../../backend/routes/courseRoutes.js#L18) | [`createQuiz`](../../backend/controllers/learningController.js#L93) |
| `PUT /api/courses/:courseId/quizzes/:quizId` | [courseRoutes.js](../../backend/routes/courseRoutes.js#L19) | [`updateQuiz`](../../backend/controllers/learningController.js#L107) |
| `DELETE /api/courses/:courseId/quizzes/:quizId` | [courseRoutes.js](../../backend/routes/courseRoutes.js#L20) | [`deleteQuiz`](../../backend/controllers/learningController.js#L124) |
| `GET /api/admin/courses` | [learningRoutes.js](../../backend/routes/learningRoutes.js#L9) | [`listAdminCourses`](../../backend/controllers/courseController.js#L57) |
| `GET /api/admin/courses/:courseId` | [learningRoutes.js](../../backend/routes/learningRoutes.js#L10) | [`getAdminCourse`](../../backend/controllers/courseController.js#L84) |
| `POST /api/enrollments/:courseId` | [learningRoutes.js](../../backend/routes/learningRoutes.js#L11) | [`enroll`](../../backend/controllers/learningController.js#L11) |
| `GET /api/enrollments/me` | [learningRoutes.js](../../backend/routes/learningRoutes.js#L12) | [`myCourses`](../../backend/controllers/learningController.js#L24) |
| `PATCH /api/lessons/:lessonId/complete` | [learningRoutes.js](../../backend/routes/learningRoutes.js#L13) | [`completeLesson`](../../backend/controllers/learningController.js#L64) |
| `GET /api/quizzes/:quizId/attempts/me` | [learningRoutes.js](../../backend/routes/learningRoutes.js#L14) | [`getQuizResult`](../../backend/controllers/learningController.js#L167) |
| `POST /api/quizzes/:quizId/attempts` | [learningRoutes.js](../../backend/routes/learningRoutes.js#L15) | [`submitAttempt`](../../backend/controllers/learningController.js#L131) |
| `GET /api/quizzes/:quizId/attempts/current` | [learningRoutes.js](../../backend/routes/learningRoutes.js) | [`getCurrentTimedAttempt`](../../backend/controllers/learningController.js) |
| `POST /api/quizzes/:quizId/attempts/start` | [learningRoutes.js](../../backend/routes/learningRoutes.js) | [`startTimedAttempt`](../../backend/controllers/learningController.js) |
| `PATCH /api/quizzes/:quizId/attempts/:attemptId/answers` | [learningRoutes.js](../../backend/routes/learningRoutes.js) | [`saveTimedAnswers`](../../backend/controllers/learningController.js) |
| `POST /api/quizzes/:quizId/attempts/:attemptId/submit` | [learningRoutes.js](../../backend/routes/learningRoutes.js) | [`submitTimedAttempt`](../../backend/controllers/learningController.js) |
| `GET /api/progress/:courseId` | [learningRoutes.js](../../backend/routes/learningRoutes.js#L16) | [`courseProgress`](../../backend/controllers/learningController.js#L151) |
| `GET /api/dashboard/student` | [learningRoutes.js](../../backend/routes/learningRoutes.js#L17) | [`studentDashboard`](../../backend/controllers/dashboardController.js#L10) |
| `GET /api/dashboard/admin` | [learningRoutes.js](../../backend/routes/learningRoutes.js#L18) | [`adminDashboard`](../../backend/controllers/dashboardController.js#L47) |
| `GET /api/certificates/me` | [certificateRoutes.js](../../backend/routes/certificateRoutes.js) | [`myCertificates`](../../backend/controllers/certificateController.js) |
| `GET /api/certificates/:certificateId` | [certificateRoutes.js](../../backend/routes/certificateRoutes.js) | [`getCertificate`](../../backend/controllers/certificateController.js) |

## Example registration request

```http
POST /api/auth/register
Content-Type: application/json
```

```json
{
  "name": "Asha Iyer",
  "email": "asha@example.org",
  "password": "StrongPass9!",
  "confirmPassword": "StrongPass9!",
  "role": "STUDENT"
}
```

Example response (token shortened/fictional):

```json
{
  "token": "<signed-token>",
  "user": {
    "id": "665000000000000000000001",
    "name": "Asha Iyer",
    "email": "asha@example.org",
    "role": "STUDENT"
  }
}
```

For an `ADMIN`, the body must also include `adminInviteCode` matching the server-only environment configuration. Never include a real code in the documentation, screenshots, source, or shared Postman environments.

## Example course and quiz requests

Create a course:

```http
POST /api/courses
Authorization: Bearer <admin-token>
Content-Type: application/json
```

```json
{
  "title": "JavaScript Foundations",
  "description": "Core language fundamentals.",
  "category": "Programming",
  "published": true
}
```

Submit an attempt:

```http
POST /api/quizzes/665000000000000000000030/attempts
Authorization: Bearer <student-token>
Content-Type: application/json
```

```json
{ "answers": [1, 0, 2] }
```

The client submits chosen indexes only. The backend loads the quiz answer key, validates indexes/count, calculates the result, and persists the attempt.

## Common error responses

Errors use a JSON shape such as:

```json
{ "message": "An account with this email address already exists." }
```

Expected status categories: `400` invalid input, `401` missing/invalid identity or credentials, `403` forbidden role/access, `404` resource missing, `409` duplicate record, and `500` unexpected server failure. Exact status/message depends on endpoint and validation path. See [error handling](05-Backend-Implementation.md#centralized-errors).

## Testing with Postman

For every protected request, open Postman’s Authorization tab, choose Bearer Token, and paste a token returned by the local login endpoint. No actual token is included in this guide.

1. Create a local Postman environment with base URL `http://localhost:5000/api`; keep secrets out of shared exports.
2. Call `GET {{baseUrl}}/health`.
3. Register a student and save the returned token to a local environment variable manually or with a private test script.
4. Register an admin only with the locally configured invitation code.
5. Use `Authorization: Bearer {{adminToken}}` for course, lesson, and quiz management.
6. Use a student token for enrollment, lesson completion, quiz attempts, and dashboard calls.
7. Test a student token against an admin endpoint and verify a forbidden response.
8. Test duplicate enrollment/registration and malformed inputs.
9. Do not send correct answer keys from the student client; inspect the quiz list response to verify answer keys are withheld.
10. Use a disposable course for DELETE testing because deleting a course deletes associated records.

## API contract notes

The frontend consumes response objects directly; the repository does not have a generated OpenAPI/Swagger contract. Use the controllers and UI request handlers as the authoritative implementation. Some endpoint responses above are summarized; review the linked controller for exact detail before making an external integration.
