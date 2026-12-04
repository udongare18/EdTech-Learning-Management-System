# 5. Backend Implementation

## Server startup and MongoDB connection

[server.js](../../backend/server.js#L1-L25) loads dotenv, refuses to start without `JWT_SECRET`, creates the Express application, configures CORS and a 1 MB JSON body limit, exposes `/api/health`, mounts route modules, installs not-found/error handlers, and only starts listening after the MongoDB connection succeeds.

[config/db.js](../../backend/config/db.js#L1-L5) calls `mongoose.connect(process.env.MONGODB_URI)`. The safe example file is [backend/.env.example](../../backend/.env.example); do not copy any real credentials into source or demonstration material.

## Middleware execution order

The main request path is:

```text
CORS → express.json → route match → auth/role/course-access middleware
     → async controller → Mongoose operation → JSON response
     → centralized error handler (when an error is forwarded)
```

- `cors` allows the configured `CLIENT_ORIGIN`, defaulting to local Vite origin.
- `express.json` parses incoming JSON and limits body size.
- `auth.js` extracts/verifies the JWT, loads the user, and optionally checks a role.
- `courseAccess.js` verifies a course exists and lets an admin or enrolled student access protected content.
- `express-async-handler` forwards async controller rejections to Express error handling.
- `errorHandler.js` maps known errors to status codes and a `{ message }` JSON response.

Middleware runs before the controller so authorization can stop a request early. A controller should not repeat token parsing.

## Routes → Controllers → Models

| Layer | Responsibility | Main files |
|---|---|---|
| Routes | Declare method/path and middleware chain. | [authRoutes.js](../../backend/routes/authRoutes.js), [courseRoutes.js](../../backend/routes/courseRoutes.js), [learningRoutes.js](../../backend/routes/learningRoutes.js), [certificateRoutes.js](../../backend/routes/certificateRoutes.js) |
| Middleware | Authentication, role authorization, course access, central errors. | [auth.js](../../backend/middleware/auth.js), [courseAccess.js](../../backend/middleware/courseAccess.js), [errorHandler.js](../../backend/middleware/errorHandler.js) |
| Controllers | Validate inputs, apply domain policy, call models, format responses. | [authController.js](../../backend/controllers/authController.js), [courseController.js](../../backend/controllers/courseController.js), [learningController.js](../../backend/controllers/learningController.js), [dashboardController.js](../../backend/controllers/dashboardController.js), [certificateController.js](../../backend/controllers/certificateController.js) |
| Models | Schema, field validation, references, indexes, save hooks. | `backend/models/*.js` (eight models including QuizAttempt and Certificate; see [database design](06-MongoDB-Database-Design.md)) |
| Utilities/services | Shared validation, scoring, certificate eligibility/issuance, status-bearing errors. | [registrationValidation.js](../../backend/utils/registrationValidation.js), [quizScoring.js](../../backend/utils/quizScoring.js), [certificates.js](../../backend/services/certificates.js), [AppError.js](../../backend/utils/AppError.js) |

This is MVC-like rather than a strict textbook MVC: there are no server-rendered views, and controllers directly coordinate multiple Mongoose models.

## Request data: params, query, body, and headers

- **Path params** identify a resource: `/courses/:courseId`.
- **Query params** filter a collection: `GET /courses?search=javascript&category=Technology`.
- **JSON body** carries submitted data: a registration payload or quiz answers.
- **HTTP headers** include `Authorization: Bearer <JWT>` for protected routes and content type for JSON.

Server input remains untrusted even when the React form validates it.

## Controllers and asynchronous persistence

Controllers use `async`/`await` with Mongoose. Registration validates fields, normalizes email, checks duplicates using case-insensitive collation, then creates the user and token. Course controllers search/list, create/update, and cascade-delete dependent records. Learning controllers enroll students, track lessons, expose authorized content, persist timed attempts, and fetch progress. `certificates.js` checks enrollment, lesson completion, and passing attempts before creating one unique student/course certificate. Dashboard controllers aggregate actual record counts and progress summaries.

The route/controller mappings and request/response shapes are in [API documentation](07-API-Documentation.md).

## Centralized errors

Controllers throw `AppError(message, statusCode)` for expected failures. The error middleware handles not-found paths and transforms known cases such as Mongoose validation/cast and duplicate key errors into JSON errors.

Typical status meanings:

| Status | Meaning in this API |
|---|---|
| `200` | Successful read/update/action. |
| `201` | Resource created (for example registration). |
| `400` | Invalid/missing input, malformed JSON, or validation failure. |
| `401` | Missing/invalid/expired authentication or invalid credentials. |
| `403` | Authenticated but not allowed, such as a wrong role or invite code. |
| `404` | Unknown resource/route. |
| `409` | Duplicate email/enrollment key. |
| `500` | Unexpected server failure. |

**Security caveat:** the current error handler’s 5xx response is based on `error.message`; unexpected internal exception details may be exposed. A production deployment should return a generic message to clients and log a correlation ID/server detail privately. No source changes are made as part of this documentation task.

## Important backend boundaries

- Role checks and enrollment checks happen on the server, not only in the browser.
- Quiz scores are computed from the quiz’s stored correct indexes, not a client-provided score.
- Timed quiz expiration and saved answer state are server-generated/stored; manual and automatic submission use an atomic status/version update to prevent duplicate results.
- Certificate routes require a Student JWT; each certificate lookup is scoped to the current student.
- Course deletion removes dependent records in multiple collections; see [business logic](10-Business-Logic-and-Validations.md).
- No separate service layer, request-schema library, rate limiter, pagination, or token revocation mechanism is present.

To inspect exact route definitions and test coverage, use [API documentation](07-API-Documentation.md) and [testing](11-Testing-and-Test-Cases.md).
