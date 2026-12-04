# 8. Authentication and Security

## Authentication versus authorization

- **Authentication** answers: “Who is making this request?” Learnwell validates a user’s credentials and verifies a JWT.
- **Authorization** answers: “May this identity perform this action?” Learnwell checks the user’s role and, for protected course learning content, the enrollment relationship.

The frontend can improve navigation and prevent accidental clicks, but a user can directly call an API. Therefore authorization is enforced in Express middleware and controllers.

## Student registration

1. `RegisterPage` collects name, email, password, confirmation, and role.
2. If role is Student, the invitation field is hidden and cleared.
3. Client validation checks required fields, Unicode-compatible name length/characters, normalized email format, password rules, and exact confirmation match.
4. The frontend submits only after local validation passes. The backend repeats relevant checks; frontend validation is not trusted.
5. The backend normalizes email, checks case-insensitive duplicates with a database collation, then creates a User.
6. The model hashes the password using bcryptjs before storage.
7. The API returns a signed JWT and a public user object that excludes password.
8. Auth context stores the token, sets the current user, and navigates to the role-appropriate dashboard.

## Instructor/Admin registration

The account type is still only `ADMIN`; there is not a separate Instructor role. The form reveals the invitation code field only for this account type. The backend requires a configured invitation value and compares it with `timingSafeEqual` after checking equal byte length. The environment value is never returned to the frontend. A missing code is a validation failure; an incorrect code is forbidden.

The invitation code is a bootstrap gate, not a granular invitation workflow. `ADMIN` remains a global role with access to all courses.

## Email and password rules

Email is trimmed and lowercased consistently for registration/login. Format validation rejects missing local/domain parts and invalid forms; the User model declares email unique. Registration also does a case-insensitive lookup and maps duplicate key errors to a friendly `409` message, covering a race between check and insert.

New registration password policy:

- Minimum 8 characters.
- Uppercase, lowercase, number, and special character.
- No more than 72 UTF-8 bytes, because bcrypt has an input limit.
- Password is rejected; it is never silently truncated.
- Confirmation must exactly equal the password, but is not persisted.

Login does not run registration complexity rules. That preserves compatibility for existing accounts. Password verification uses `bcrypt.compare`, not plaintext comparison.

## JWT lifecycle

1. After successful registration/login, backend `createToken` signs a token containing the user ID.
2. The token expiration uses `JWT_EXPIRES_IN`, with `7d` fallback.
3. Auth context stores it in browser `localStorage` under `lms-token`.
4. Axios interceptor adds `Authorization: Bearer <token>` to API calls.
5. Backend middleware verifies the signature against the server-only `JWT_SECRET`, loads the user from MongoDB, and sets `req.user`.
6. Role middleware compares the current database role; this means changing a role in the database affects later requests even if the existing token payload is unchanged.
7. Logout removes the token from local storage and clears React auth state. There is no logout API/token revocation endpoint.

The token carries identity, not a password. Do not display or paste real tokens into documentation or screenshots.

## Backend protection

- `auth.js`: required and optional JWT authentication; checks roles.
- `courseAccess.js`: course existence and enrollment gate; admin bypass.
- Course/content mutation routes require `ADMIN`.
- Enrollment, progress, attempt, and student dashboard routes require `STUDENT`.
- Lesson and quiz listing require authenticated admin or enrolled student.
- Quiz listing excludes answer-key indexes for student users; server computes scores after submission.
- Timed quiz APIs require an enrolled Student, persist answers server-side, enforce the server expiry on writes, and use idempotent finalization.
- Certificate routes require a Student role and filter each certificate lookup by both certificate ID and the authenticated student's ID.

## Other controls observed

- Secrets and Mongo URI are read from `.env`; `.env.example` contains placeholders.
- Server requires `JWT_SECRET` before startup.
- CORS allows the configured client origin (local fallback).
- Express JSON body size is capped at 1 MB.
- Registration invite comparison uses a timing-safe byte comparison.
- Mongoose validates schema values and enforces unique indexes.
- Certificate records have unique certificate IDs and a unique student/course pair; eligibility and certificate details are generated on the backend, not accepted from student input.
- Search terms are escaped before regex construction to avoid treating search text as regex syntax.
- Dependency manifests/lockfiles are present; no claim of a current automated audit is made in this guide.

## Genuine limitations before production

1. **Token in localStorage:** an XSS issue could steal a bearer token. Consider secure, HttpOnly, SameSite cookies plus CSRF controls or a short-lived access-token/refresh-token design.
2. **No rate limiting:** login and invitation attempts could be brute-forced. Add per-IP/user throttling and monitoring.
3. **No verification/recovery flow:** there is no email verification or password reset workflow.
4. **No token revocation:** a signed token remains valid until expiry unless the signing key changes or the account becomes unavailable.
5. **Error leakage:** current 5xx middleware may expose internal exception text; return a generic server message and log details privately.
6. **Global admin authorization:** all admins can manage all content. Add ownership/tenant policies if instructors should be scoped.
7. **No transaction for cascades:** partial course deletion can leave orphan records if a deletion operation fails.
8. **Operational controls:** production deployment still needs TLS, secure secret rotation, backups, audit logging, monitoring, pagination, and request-schema validation.

For implementation references see [auth controller](../../backend/controllers/authController.js#L1-L48), [auth middleware](../../backend/middleware/auth.js#L1-L47), [course access](../../backend/middleware/courseAccess.js#L1-L18), [registration validation](../../backend/utils/registrationValidation.js#L1-L87), and [AuthContext](../../frontend/src/context/AuthContext.jsx#L1-L43).
