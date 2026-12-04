# 2. Technology Stack and Architecture

## Technology inventory

Installed versions below were read from the current lockfiles/runtime in this workspace. The manifest ranges are what the project declares; lockfiles pin the resolved installs. MongoDB versions are from the supplied local setup information.

| Technology | What it is and why Learnwell uses it | Where/how it is used | Installed version / declared range |
|---|---|---|---|
| JavaScript ES modules | Main application language; one language for UI and server business rules. `import`/`export` split code by responsibility. | `.js` and `.jsx` files across both apps. | Node runtime in this workspace: `v24.11.0`; README requires Node 20+. |
| React | Component-based UI library. State-driven rendering avoids manually rebuilding the page after API results. | Pages, reusable components, and `AuthProvider`; bootstrapped in [main.jsx](../../frontend/src/main.jsx#L1-L14). | React and React DOM `18.3.1`. |
| React Router | Client-side navigation without a full page request for every view. | [App.jsx](../../frontend/src/App.jsx#L1-L38), `ProtectedRoute`, `useNavigate`, route params, and query params. | `react-router-dom 7.18.7`. |
| Node.js | JavaScript runtime on the server. | Executes Express and Mongoose code. Backend scripts use Node’s native watch mode in development. | Workspace runtime `v24.11.0`; README baseline Node 20+. |
| Express | HTTP server and routing middleware framework. | [server.js](../../backend/server.js#L1-L25), route files, centralized errors. | `4.22.3` installed (`^4.21.2` declared). |
| MongoDB | Document database; records can naturally hold course questions/options and attempt snapshots. | Local database `EdTech_LMS` at the configured MongoDB URI. | Server `9.0.8`, shell `2.10.0` (as supplied). |
| Mongoose | ODM: defines schemas, validation, references, indexes, and model operations. | Backend `models/` and controllers. | `8.24.11` installed (`^8.9.5` declared). |
| JSON Web Token (`jsonwebtoken`) | Signed token format used to prove an authenticated identity on API requests. | Token creation in auth controller and verification in auth middleware. | `9.0.3` installed (`^9.0.2` declared). |
| bcryptjs | Password hashing and comparison library; bcrypt is intentionally one-way, not encryption. | User model save hook hashes new/modified passwords; comparison is used at login. | `2.4.3`. |
| Vite | Frontend development server and production bundler with fast module replacement. | [vite.config.js](../../frontend/vite.config.js), `dev`/`build` scripts. `/api` is proxied to local Express in dev. | `6.4.6` installed (`^6.0.7` declared). |
| Axios | Promise-based HTTP client. | [api.js](../../frontend/src/services/api.js#L1-L14) holds the shared client, base URL, auth header, and error-message extraction. | `1.21.1` installed (`^1.7.9` declared). |
| jsPDF | Browser-side PDF generation library. | Dynamically imported by [certificatePdf.js](../../frontend/src/services/certificatePdf.js) to create A4 landscape completion certificates on download. | `4.2.1` installed. |
| dotenv | Reads backend `.env` values into `process.env`. | Loaded at server startup; `.env.example` documents variable names without secrets. | `16.6.1`. |
| cors | Express CORS middleware. | Restricts browser origins to the configured client origin (with localhost fallback). | `2.8.6`. |
| express-async-handler | Adapts async route handlers so rejected promises flow to Express error middleware. | Controllers wrap async handlers. | `1.2.0`. |
| concurrently | Starts multiple npm scripts together. | Root `npm run dev` starts backend and frontend. | `9.2.5`. |
| `node --watch` | Native Node process restart on source edits; avoids a separate watcher package. | Backend `dev` script. | Built into the Node runtime; no separate dependency. |
| `node:test` and `node:assert/strict` | Built-in Node test and assertion modules. | Backend model/controller/utility tests and frontend timer/PDF helper tests; no third-party test runner is required. | Included with Node. |
| `@vitejs/plugin-react` | Vite integration for React JSX transformation/refresh. | Vite config. | `4.7.0` installed (`^4.3.4` declared). |

No separate icon or CSS framework is installed: the app uses inline SVGs and project-owned CSS. Versions are current workspace observations, not promises about another machine.

### Why this stack fits the assignment

React, Express, and Node satisfy the requested JavaScript stack. MongoDB/Mongoose provide document persistence and schema-level constraints. JWT provides stateless request authentication. Vite supports quick frontend iteration and a production build. Alternatives could include Vue for UI, Fastify for the API, PostgreSQL/Prisma for relational persistence, or a hosted identity provider; they are not used in this implementation.

## Layered application architecture

```text
┌────────────────────────────── Browser ───────────────────────────────┐
│ React pages/components + React Router + AuthContext                  │
│ Forms, local view state, loading/notice states, protected UI routes  │
└───────────────────────────────┬─────────────────────────────────────┘
                                │ Axios / JSON / Authorization: Bearer
                                ▼
┌───────────────────────────────┐
│ Shared Axios API service      │  base URL: VITE_API_URL or /api
│ Token request interceptor     │
└───────────────────────────────┘
                                │ HTTP
                                ▼
┌─────────────────────────────── Express API ─────────────────────────┐
│ CORS → express.json → route match → JWT/role/course-access middleware│
│                              ↓                                      │
│                         Controllers                                 │
│        validation, policy, orchestration, response shaping           │
│                              ↓                                      │
│                         Mongoose Models                              │
└───────────────────────────────┬──────────────────────────────────────┘
                                │ MongoDB driver operations
                                ▼
                    MongoDB: EdTech_LMS
   Users | Courses | Lessons | Enrollments | Progress | Quizzes
                         | QuizAttempts
```

### Frontend structure

The frontend separates:

- **Pages** (`src/pages/`): route-level screens and workflows.
- **Components** (`src/components/`): shared shell, modal, notices, icons, loading and empty states.
- **Context** (`src/context/AuthContext.jsx`): current identity, loading state, and auth operations.
- **Services** (`src/services/`): Axios transport/error helper and registration rules.
- **Routing** (`src/App.jsx`): public pages and protected role-aware page groups.
- **Styling** (`src/styles.css`): shared tokens, component rules, breakpoints, and reduced-motion behavior.

### Backend structure and MVC-style separation

The backend follows a lightweight layered/MVC pattern:

1. **Routes** map an HTTP method/path to middleware and a controller.
2. **Middleware** establishes identity/role or course access before controller logic.
3. **Controllers** validate request data, implement business rules, call models, and send JSON/status responses.
4. **Models** define persisted data and Mongoose validation/index behavior.
5. **Utilities** hold reusable validation, scoring, and error types.

Controllers sometimes perform multi-model work because a workflow such as deleting a course or submitting a quiz spans more than one collection. There is no separate service layer.

### Request-to-response lifecycle: student enrollment example

1. Student clicks **Enroll** in a course card/detail page.
2. React calls the shared Axios client with `POST /api/enrollments/:courseId`.
3. Axios adds the stored token as `Authorization: Bearer …`.
4. Express JSON/CORS middleware has already run; the learning route requires a student JWT.
5. Auth middleware verifies the token, loads the current user, and checks role.
6. The controller checks course existence/publication and inserts an `Enrollment` plus a `Progress` record.
7. Mongoose validates and persists documents; the unique student/course index protects against concurrent duplicates.
8. The API returns JSON and a success status.
9. React updates its enrollment state and displays the newly enrolled state or a meaningful error.

### REST and data flow

Resources use conventional methods: `GET` reads; `POST` creates; `PUT` replaces/updates a resource; `PATCH` applies a partial action (lesson completion); `DELETE` removes. Path parameters identify resources, query parameters support catalog filters, JSON bodies carry submitted fields, and JWTs are sent in an HTTP header. See [API documentation](07-API-Documentation.md).

## Complete source tree and file responsibilities

```text
.
├── package.json                          # root dev/build/test/start scripts
├── package-lock.json                     # locked root dependency resolution
├── README.md                             # setup, requirements and route overview
├── .gitignore                             # excludes node_modules, build output, and environment files
├── backend/
│   ├── server.js                         # Express bootstrap, JSON/CORS, route mounts/errors
│   ├── package.json / package-lock.json  # backend scripts and exact dependency resolution
│   ├── .env.example                      # safe configuration template; private .env is not documented
│   ├── config/db.js                      # Mongoose connection from MONGODB_URI
│   ├── routes/
│   │   ├── authRoutes.js                 # register/login/current-user routes
│   │   ├── courseRoutes.js               # courses and nested lessons/quizzes
│   │   └── learningRoutes.js             # admin course views, enrollment, progress, dashboards
│   ├── controllers/
│   │   ├── authController.js             # registration, login, current identity
│   │   ├── courseController.js           # catalog, course CRUD, admin list/counts, cascade delete
│   │   ├── learningController.js         # enrollment, lessons, quizzes, completion, attempts, progress
│   │   └── dashboardController.js        # database-backed Student/Admin summaries
│   ├── middleware/
│   │   ├── auth.js                       # required/optional JWT auth and role checks
│   │   ├── courseAccess.js               # course existence and enrollment gate
│   │   └── errorHandler.js               # not-found and centralized API errors
│   ├── models/
│   │   ├── User.js                       # password hash, roles, identity fields
│   │   ├── Course.js                     # course metadata/publication/instructor
│   │   ├── Lesson.js                     # ordered lesson content and URL
│   │   ├── Quiz.js                       # MCQ question/options/correct indexes
│   │   ├── Enrollment.js                 # unique student-course enrollment
│   │   ├── Progress.js                   # completed lesson references per learner/course
│   │   └── QuizAttempt.js                # submitted answers and persisted result
│   ├── utils/
│   │   ├── AppError.js                   # status-aware expected API errors
│   │   ├── registrationValidation.js     # backend registration rules and invite comparison
│   │   └── quizScoring.js                # answer validation and score/feedback calculation
│   └── tests/
│       ├── authController.test.js        # controller-level registration/login tests with model stubs
│       ├── registrationValidation.test.js# registration rules and frontend/backend parity
│       ├── quizModel.test.js              # Quiz schema validation
│       └── quizScoring.test.js            # scoring and invalid answer cases
└── frontend/
    ├── package.json / package-lock.json  # frontend scripts and dependency resolution
    ├── index.html                        # document shell, title and React root
    ├── vite.config.js                    # React plugin and /api development proxy
    └── src/
        ├── main.jsx                      # React root, router and AuthProvider
        ├── App.jsx                       # public/role-protected routes and home redirect
        ├── styles.css                    # design tokens, responsive styles, reduced-motion rule
        ├── context/AuthContext.jsx       # auth restore/login/register/logout state
        ├── services/
        │   ├── api.js                    # shared Axios, bearer token, error text
        │   └── registrationValidation.js # frontend validation and password checklist
        ├── components/
        │   ├── Layout.jsx                # branded header/sidebar/profile/mobile navigation
        │   ├── ProtectedRoute.jsx        # auth/role-aware route redirect
        │   ├── Modal.jsx                 # keyboard-accessible dialog and focus management
        │   ├── Notice.jsx                # success/error status message
        │   ├── Loading.jsx               # reusable loading indicator
        │   ├── EmptyState.jsx            # reusable empty result message/action
        │   └── Icon.jsx                  # inline accessible SVG icon set
        └── pages/
            ├── AuthPages.jsx             # login and registration pages
            ├── CoursePages.jsx           # catalog, course details and enrollment
            ├── StudentPages.jsx          # student dashboard, learning, lesson/quiz workflows
            ├── AdminPage.jsx             # admin dashboard statistics/activity
            └── AdminCoursesPage.jsx      # course list/search/filter/create/edit/delete
```

The real local `backend/.env` must remain private and is intentionally not documented; use [`.env.example`](../../backend/.env.example) to understand required keys.

## Database relationship preview

```text
User (ADMIN) ──< Course ──< Lesson
                      └──< Quiz ──< QuizAttempt >── User (STUDENT)
User (STUDENT) ──< Enrollment >── Course
User (STUDENT) ──< Progress >──── Course
                         └──────── completed Lesson IDs
```

See [MongoDB design](06-MongoDB-Database-Design.md) for fields, constraints, and the relationship caveats.
