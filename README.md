# EdTech Learning Management System — LearnWell

## Project Overview

LearnWell is a full-stack Learning Management System (LMS) developed using React.js, Node.js, Express.js, and MongoDB.

The application provides a centralized platform where administrators and instructors can create and manage educational courses, lessons, and assessments, while students can explore courses, enroll, access learning materials, attempt quizzes, track their progress, and earn course completion certificates.

The system implements JWT-based authentication, role-based authorization, server-side validations, RESTful APIs, persistent data storage, and a modular application architecture.

## Technology Stack

| Technology | Purpose |
|---|---|
| JavaScript (ES6+) | Core programming language |
| React.js | Frontend development |
| Vite | Frontend development and build tool |
| React Router | Client-side routing |
| Axios | REST API communication |
| HTML5 and CSS3 | User interface and styling |
| Node.js | Backend runtime environment |
| Express.js | REST API development |
| MongoDB | NoSQL database |
| Mongoose | Object Data Modeling (ODM) |
| JWT | Token-based authentication |
| bcryptjs | Password hashing |
| dotenv | Environment configuration |
| jsPDF | Certificate PDF generation |
| Concurrently | Running frontend and backend simultaneously |
| Node.js Test Runner | Automated unit testing |
| Git and GitHub | Version control |

## Application Features

### 1. Public Landing Page and Course Catalog

- Responsive application landing page.
- Browse all published courses without authentication.
- Search courses by title, description, and category.
- Filter courses by category.
- View course descriptions and instructor information.
- Display lesson and quiz counts.
- View individual course details.
- Redirect unauthenticated users to sign in before enrollment.
- Debounced course search to reduce unnecessary API requests.

### 2. User Registration

The application supports two user roles:

- Student (`STUDENT`)
- Admin/Instructor (`ADMIN`)

Registration functionality includes:

- Full name validation.
- Email format validation.
- Email normalization using trimming and lowercase conversion.
- Case-insensitive duplicate email detection.
- Password strength validation.
- Confirm password validation.
- Password visibility toggle.
- Account type selection.
- Instructor invitation code validation.
- Field-level validation messages.
- Frontend and backend validation.
- Automatic authentication after successful registration.

Password requirements:

- Minimum eight characters.
- At least one uppercase letter.
- At least one lowercase letter.
- At least one numeric character.
- At least one special character.
- Maximum 72 UTF-8 bytes to respect bcrypt's password limit.

Instructor registration requires a valid invitation code configured securely in the backend environment.

### 3. Authentication and Authorization

- JWT-based authentication.
- Secure password hashing using bcryptjs.
- User login with email and password.
- JWT generation after successful registration or login.
- Configurable token expiration.
- JWT verification through authentication middleware.
- Authentication state management using React Context API.
- Token persistence using localStorage.
- Automatic token attachment using Axios request interceptors.
- Authentication restoration after page refresh.
- Role-based dashboard navigation.
- Protected frontend routes.
- Backend role-based authorization.
- Logout functionality.
- Prevention of unauthorized API access.

## Admin/Instructor Module

### 4. Admin Dashboard

The admin dashboard provides an overview of platform activity using actual database records.

Dashboard information includes:

- Total courses.
- Total registered students.
- Total enrollments.
- Total lessons.
- Total quizzes.
- Recently updated courses.
- Course management navigation.

Dashboard information is refreshed when relevant course data changes.

### 5. Course Management

Administrators can perform complete CRUD operations on courses.

- Create new courses.
- View existing courses.
- Update course information.
- Delete courses.
- Search and filter courses.
- Manage published and draft courses.
- View course-level lesson, quiz, and enrollment counts.

Course information includes:

- Course title.
- Course description.
- Category.
- Instructor reference.
- Publication status.
- Creation and modification timestamps.

The instructor is assigned using the authenticated user's ID rather than trusting an instructor ID supplied by the frontend.

### 6. Course Publication Management

- Publish courses to make them available to students.
- Maintain unpublished courses as drafts.
- Display only published courses in the public catalog.
- Allow administrators to manage unpublished courses.
- Validate publication status as a Boolean value.

### 7. Course Deletion

- Custom confirmation modal before deleting a course.
- Backend authorization before deletion.
- Cleanup of associated course records, including lessons, quizzes, enrollments, progress, quiz attempts, and certificates.
- Automatic refresh of course listings and relevant dashboard information.

### 8. Lesson Management

Administrators can manage learning materials within courses.

- Create lessons.
- View lessons.
- Edit lesson details.
- Delete lessons.
- Add lesson titles and educational content.
- Add optional video or resource URLs.
- Configure lesson display order.
- Validate mandatory lesson information.

Lessons are associated with their respective courses through MongoDB document references.

### 9. Quiz Management

Administrators can create and manage multiple-choice assessments.

- Create quizzes.
- Add multiple questions.
- Configure answer options.
- Select correct answers.
- Edit existing quizzes.
- Delete quizzes.
- Configure passing percentages.
- Configure optional quiz duration.
- Validate question content, answer options, and correct answer indexes.

The application supports both timed and untimed quizzes.

## Student Module

### 10. Student Dashboard

The student dashboard provides a personalized overview of learning activities.

- View enrolled courses.
- Track individual course progress.
- View overall learning progress.
- View recent quiz results.
- Explore recommended courses.
- Access learning materials.
- View earned certificates.
- View pending certificate eligibility requirements.

### 11. Course Enrollment

- Browse available published courses.
- View course details before enrollment.
- Enroll in courses after authentication.
- Prevent duplicate course enrollment.
- Create an initial progress record upon enrollment.
- Access enrolled courses through the My Courses section.
- Restrict enrollment functionality to students.

### 12. My Courses

- Display enrolled courses.
- View course completion percentages.
- Filter courses based on learning progress.
- Continue learning from enrolled courses.
- Access course lessons and quizzes.
- View earned certificates and completion requirements.

### 13. Learning Workspace

- Access course-specific lessons.
- View educational content and available resources.
- Navigate between lessons and assessments.
- Mark lessons as completed.
- Track completed and pending lessons.
- Access available course quizzes.
- Restrict learning materials to authorized users.

### 14. Course Progress Tracking

Student progress is calculated dynamically using completed lessons and the total number of lessons in a course.

**Progress calculation:**

Course Progress (%) = (Completed Lessons / Total Lessons) × 100

Features include:

- Automatic progress updates after lesson completion.
- Course-level progress tracking.
- Overall learning progress.
- Persistent progress records in MongoDB.
- Prevention of duplicate lesson completion entries using MongoDB's `$addToSet` operator.

Course progress is based on lesson completion. Quiz passing requirements are evaluated separately for certificate eligibility.

### 15. MCQ Quiz Assessment

- Attempt multiple-choice quizzes.
- Select answers for individual questions.
- Submit quiz responses.
- Validate submitted answer indexes.
- Calculate scores automatically on the backend.
- Calculate percentage results.
- Display pass or fail status.
- Review correct and incorrect answers.
- Store quiz attempt history in MongoDB.
- Retrieve the latest quiz result.

**Score calculation:**

Quiz Percentage = (Correct Answers / Total Questions) × 100

Correct answers are protected from student-facing quiz responses before submission.

## Advanced Features

### 16. Timed Quiz Assessment

The application includes an advanced timed assessment mechanism with server-controlled expiration.

Admin capabilities:

- Configure an optional quiz duration between 1 and 180 minutes.
- Configure a passing percentage between 1% and 100%.
- Use a default passing percentage of 60%.
- Create timed or untimed assessments.

Student capabilities:

- View assessment information before starting.
- Explicitly start a timed assessment.
- View a live countdown timer.
- Select and save answers during the assessment.
- Resume an active assessment after refreshing the page.
- Submit the assessment manually before expiration.
- Automatically submit the assessment when the timer expires.
- View assessment results after submission.

Technical implementation:

- Server-generated start and expiration timestamps.
- Persistent quiz attempt records.
- Server-side answer storage.
- Server-authoritative expiration validation.
- Timer synchronization using server time.
- React `useEffect` and interval cleanup.
- Submission locking to reduce duplicate requests.
- Conditional database updates for active attempts.
- Prevention of answer modification after expiration.
- Prevention of simultaneous active attempts for the same student and quiz.
- Idempotent submission handling.
- Unanswered questions are treated as incorrect.
- Private question and answer-key snapshots for consistent scoring.

Expired attempts are also finalized on subsequent relevant API access.

### 17. Course Completion Certificates

The application automatically evaluates student eligibility and issues course completion certificates.

Certificate eligibility requirements:

- The student must be enrolled in the course.
- The course must contain learning or assessment content.
- All course lessons must be completed.
- Every course quiz must be passed according to its configured passing percentage.

Certificate functionality includes:

- Automatic eligibility evaluation after learning activities.
- Certificate generation when eligibility requirements are satisfied.
- Unique certificate ID generation.
- One certificate per student per course.
- Persistent certificate records in MongoDB.
- Certificate preview.
- Certificate download in PDF format.
- Display of incomplete eligibility requirements.
- Preservation of issued certificate details.

Certificate information includes:

- Student name.
- Course title.
- Instructor name.
- Unique certificate ID.
- Completion date.
- Issue date.

PDF certificates are generated on the frontend using jsPDF with a landscape A4 layout. The application dynamically imports the PDF library when required.

## Application Architecture

The project follows a modular architecture with separation of concerns.

**Request flow:**

React Frontend → Axios → Express Routes → Authentication and Authorization Middleware → Controllers → Services and Utilities → Mongoose Models → MongoDB

The backend returns JSON responses to the frontend, which updates the user interface accordingly.

### Frontend Architecture

- Reusable React components.
- Functional components.
- React Hooks.
- Context API for authentication.
- Client-side routing.
- Protected routes.
- Centralized Axios API configuration.
- Controlled form inputs.
- Form validation utilities.
- Reusable modal components.
- Loading indicators.
- Error and success notifications.
- Empty-state components.
- Responsive layouts.
- Timer and certificate utilities.

### Backend Architecture

- RESTful API routes.
- Controllers for request processing.
- Authentication middleware.
- Role-based authorization middleware.
- Course access middleware.
- Mongoose models and schemas.
- Reusable business logic utilities.
- Certificate generation service.
- Centralized exception handling.
- Environment-based configuration.
- Asynchronous database operations.

## Project Structure

- `backend/`
  - `config/` — MongoDB connection configuration
  - `controllers/` — Authentication, courses, learning, dashboards, and certificates
  - `middleware/` — Authentication, authorization, access control, and error handling
  - `models/` — Mongoose schemas and models
  - `routes/` — REST API endpoints
  - `services/` — Certificate generation business logic
  - `utils/` — Validation, scoring, eligibility, and custom errors
  - `tests/` — Backend automated tests
  - `.env.example` — Environment configuration template
  - `server.js` — Backend application entry point
  - `package.json` — Backend dependencies and scripts

- `frontend/`
  - `src/components/` — Reusable UI components
  - `src/context/` — Authentication context
  - `src/pages/` — Public, admin, authentication, and student pages
  - `src/services/` — API, validation, timer, and PDF utilities
  - `src/App.jsx` — Application routing
  - `src/main.jsx` — React application entry point
  - `src/styles.css` — Application styling
  - `tests/` — Frontend utility tests
  - `vite.config.js` — Vite configuration
  - `package.json` — Frontend dependencies and scripts

- `docs/` — Project documentation
- `.gitignore` — Excluded files and directories
- `package.json` — Root development and testing scripts
- `README.md` — Project documentation

## MongoDB Database Design

Database name: `EdTech_LMS`

| Model | Responsibility |
|---|---|
| User | Stores user details, hashed passwords, and roles |
| Course | Stores course information and instructor references |
| Lesson | Stores course learning materials |
| Enrollment | Maintains student-course enrollment relationships |
| Progress | Tracks completed lessons for each student and course |
| Quiz | Stores questions, answer options, duration, and passing criteria |
| QuizAttempt | Stores student responses, scores, assessment status, and timestamps |
| Certificate | Stores issued certificates and completion information |

### Database Relationships

- One instructor can manage multiple courses.
- One course can contain multiple lessons.
- One course can contain multiple quizzes.
- Students can enroll in multiple courses.
- Courses can have multiple enrolled students.
- Each student-course combination has a progress record.
- Students can have multiple quiz attempts.
- Each student-course combination can have one completion certificate.

MongoDB ObjectId references maintain relationships between documents.

Unique indexes are defined to prevent duplicate email accounts, enrollments, progress records, active timed attempts, and certificate issuance.

## REST API Endpoints

Base URL: `http://localhost:5000/api`

### Authentication APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register` | Register a new user |
| POST | `/auth/login` | Authenticate a user |
| GET | `/auth/me` | Retrieve authenticated user details |

### Course APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/courses` | Retrieve published courses |
| GET | `/courses/:courseId` | Retrieve course details |
| POST | `/courses` | Create a course |
| PUT | `/courses/:courseId` | Update a course |
| DELETE | `/courses/:courseId` | Delete a course |
| GET | `/admin/courses` | Retrieve admin course listings |
| GET | `/admin/courses/:courseId` | Retrieve admin course details |

### Learning APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | `/enrollments/:courseId` | Enroll in a course |
| GET | `/courses/:courseId/lessons` | Retrieve course lessons |
| POST | `/courses/:courseId/lessons` | Create a lesson |
| PATCH | `/lessons/:lessonId/complete` | Mark a lesson as completed |
| GET | `/progress/:courseId` | Retrieve course progress |
| GET | `/courses/:courseId/quizzes` | Retrieve course quizzes |
| POST | `/courses/:courseId/quizzes` | Create a quiz |
| POST | `/quizzes/:quizId/attempts` | Submit an untimed quiz |
| GET | `/quizzes/:quizId/attempts/me` | Retrieve latest quiz result |

Lesson and quiz management also support update and delete operations.

### Timed Assessment APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | `/quizzes/:quizId/attempts/start` | Start a timed attempt |
| GET | `/quizzes/:quizId/attempts/current` | Retrieve the current attempt |
| PATCH | `/quizzes/:quizId/attempts/:attemptId/answers` | Save selected answers |
| POST | `/quizzes/:quizId/attempts/:attemptId/submit` | Finalize a timed attempt |

### Dashboard and Certificate APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/dashboard/student` | Retrieve student dashboard |
| GET | `/dashboard/admin` | Retrieve admin dashboard |
| GET | `/certificates/me` | Retrieve student certificates and eligibility |
| GET | `/certificates/:certificateId` | Retrieve an owned certificate |

## Security and Validations

The application implements multiple levels of security and validation.

### Authentication Security

- Password hashing using bcryptjs.
- Signed JWT authentication tokens.
- Configurable JWT expiration.
- Environment-based secret management.
- Restricted instructor registration.
- Timing-safe invitation code comparison.
- Password exclusion from standard user responses.
- Backend authentication middleware.

### Authorization

- Admin-only course management operations.
- Student-only enrollment and assessment operations.
- Enrollment-based access to course learning materials.
- Certificate ownership verification.
- Role-based frontend navigation.
- Backend authorization independent of frontend route protection.

### Data Validation

- Mandatory field validation.
- Email format validation.
- Duplicate user validation.
- Password strength validation.
- Confirm password validation.
- Valid role verification.
- Publication status validation.
- Duplicate enrollment prevention.
- Quiz question and answer validation.
- Quiz duration and passing percentage validation.
- Timed assessment expiration validation.
- Certificate eligibility validation.

### Error Handling

A custom `AppError` class and centralized Express error-handling middleware provide consistent JSON error responses.

| HTTP Status | Description |
|---|---|
| 200 | Successful request |
| 201 | Resource created successfully |
| 400 | Invalid request or validation failure |
| 401 | Authentication required or invalid credentials |
| 403 | Access forbidden |
| 404 | Resource not found |
| 409 | Duplicate resource or conflicting operation |
| 500 | Internal server error |

Asynchronous controller errors are forwarded using `express-async-handler`.

## JavaScript Concepts Implemented

The project demonstrates practical implementation of modern JavaScript concepts.

- ES6+ syntax.
- `const` and `let` declarations.
- Primitive and reference data types.
- Objects and arrays.
- Function declarations.
- Arrow functions.
- Callback functions.
- Higher-order functions.
- Object and array destructuring.
- Spread and rest operators.
- Template literals.
- Object property shorthand.
- Conditional statements and logical operators.
- Ternary operators.
- Optional chaining.
- Nullish coalescing.
- Array methods: `map()`, `filter()`, `reduce()`, `every()`, `some()`, and `sort()`.
- String manipulation methods.
- Regular expressions.
- Promises.
- Async/await.
- `Promise.all()`.
- Exception handling using try/catch.
- Custom error classes.
- ES module imports and exports.
- JSON processing.
- Map and Set collections.
- Date and time calculations.
- `setInterval()` and `clearInterval()`.
- Closures.
- Dynamic imports.
- Browser localStorage.
- Browser events.

## React Concepts Implemented

- Functional components.
- Component reusability.
- Props.
- State management.
- Event handling.
- Controlled components.
- Conditional rendering.
- List rendering.
- `useState`.
- `useEffect`.
- `useContext`.
- `useRef`.
- `useMemo`.
- `useCallback`.
- React Context API.
- React Router.
- Protected routes.
- Nested layouts.
- Route parameters.
- Programmatic navigation.
- Component lifecycle management through Hooks.
- Effect cleanup.
- Asynchronous API integration.
- Form validation.
- Authentication state persistence.

## Installation and Setup

### Prerequisites

- Node.js 20 or higher, compatible with the installed dependencies.
- npm.
- MongoDB installed and running locally.
- Git.

### Step 1: Clone the repository

Run:

    git clone https://github.com/udongare18/EdTech-Learning-Management-System.git

Navigate to the project directory:

    cd EdTech-Learning-Management-System

### Step 2: Configure environment variables

Copy `backend/.env.example` to `backend/.env`.

Configure the following environment variables:

    PORT=5000
    MONGODB_URI=mongodb://127.0.0.1:27017/EdTech_LMS
    JWT_SECRET=replace_with_a_secure_random_secret
    JWT_EXPIRES_IN=7d
    ADMIN_INVITE_CODE=replace_with_a_secure_invitation_code
    CLIENT_ORIGIN=http://localhost:5173

Replace the placeholder secrets with secure values before starting the application.

Never commit the actual `.env` file to version control.

### Step 3: Install dependencies

Install root dependencies:

    npm install

Install backend dependencies:

    cd backend
    npm install
    cd ..

Install frontend dependencies:

    cd frontend
    npm install
    cd ..

### Step 4: Start the application

From the project root, run:

    npm run dev

This starts both the frontend and backend using Concurrently.

### Application URLs

| Service | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:5000/api |
| MongoDB | mongodb://127.0.0.1:27017/EdTech_LMS |

### Run services separately

Backend:

    cd backend
    npm run dev

Frontend:

    cd frontend
    npm run dev

## Application Workflow

### Admin Workflow

1. Register using the Admin/Instructor account type and invitation code.
2. Log in to the admin dashboard.
3. Create a course.
4. Add learning lessons.
5. Create MCQ quizzes.
6. Configure optional quiz timers and passing criteria.
7. Publish the course.
8. Manage course content and monitor dashboard statistics.

### Student Workflow

1. Register as a student.
2. Log in to the student dashboard.
3. Explore published courses.
4. Enroll in a course.
5. Access course learning materials.
6. Complete lessons.
7. Attempt timed or untimed quizzes.
8. Review assessment results.
9. Track learning progress.
10. Fulfill certificate eligibility requirements.
11. Preview and download the completion certificate.

## Testing

The project includes automated backend unit tests and frontend utility tests.

### Backend Test Coverage

- Authentication controller.
- Registration validation.
- Quiz model validation.
- Quiz scoring.
- Timed assessment handling.
- Certificate model.
- Certificate eligibility.
- Certificate generation service.
- Certificate controller.

### Frontend Test Coverage

- Quiz timer calculations.
- Certificate PDF utilities.

### Run all tests

    npm test

### Run backend tests

    npm run test:backend

### Run frontend tests

    npm run test:frontend

### Generate production build

    npm run build

### Reported Validation Results

| Validation | Result |
|---|---|
| Backend unit tests | 43 passed |
| Frontend utility tests | 5 passed |
| Total automated tests | 48 passed |
| Frontend production build | Passed |

These results represent the latest documented development test run. Automated browser tests and live database integration tests are not included in this verification.

## Key Technical Highlights

- Full-stack MERN application development.
- Modular frontend and backend architecture.
- RESTful API implementation.
- JWT authentication and role-based authorization.
- Secure password hashing.
- Reusable validation and error-handling mechanisms.
- MongoDB document relationships and unique indexes.
- Dynamic course and dashboard statistics.
- Server-side quiz scoring.
- Persistent learning progress.
- Server-controlled timed assessments.
- Automatic assessment submission.
- Certificate eligibility evaluation.
- Unique certificate generation.
- Dynamic PDF generation.
- Automated unit testing.
- Environment-based application configuration.

## Current Limitations and Future Enhancements

The application provides the core LMS functionality and advanced assessment and certificate features. Potential improvements include:

- Refresh-token-based authentication.
- Password reset and email verification.
- Background processing for expired quiz attempts.
- Transactional multi-document operations.
- Course ratings and student reviews.
- Email notifications.
- Advanced reporting and analytics.
- Cloud deployment.
- Media upload and cloud storage integration.
- Expanded integration and end-to-end browser testing.
- Additional production security hardening.

## Conclusion

LearnWell demonstrates the end-to-end implementation of a modern Learning Management System using the MERN stack.

The project integrates frontend development, backend API design, database modeling, authentication, authorization, business validations, learning progress tracking, timed assessments, and certificate generation into a single application.

It demonstrates the practical application of JavaScript ES6+, React.js, Node.js, Express.js, MongoDB, and modern full-stack development principles.
