# EdTech Learning Management System

A React and Express LMS with student enrollment, lessons, progress tracking, MCQ quizzes, timed assessments, and completion certificates.

## Requirements

- Node.js 20+
- MongoDB already running locally

## Setup

1. Copy `backend/.env.example` to `backend/.env` and set a unique `JWT_SECRET`. The default MongoDB URL targets the existing `EdTech_LMS` database.
2. Install the root development runner:

   ```powershell
   npm install
   ```

3. Install and start the backend:

   ```powershell
   cd backend
   npm install
   npm run dev
   ```

4. In a second terminal, install and start the frontend:

   ```powershell
   cd frontend
   npm install
   npm run dev
   ```

Open the Vite URL (normally `http://localhost:5173`). The API is served on `http://localhost:5000/api`.

After installing the backend and frontend dependencies, `npm run dev` from the project root starts both services. Run `npm test` from the root for backend and frontend unit tests; `npm run test:backend` and `npm run test:frontend` run either suite separately.

To register an instructor, set `ADMIN_INVITE_CODE` in `backend/.env` and submit that code while registering with the `ADMIN` role. Without a matching code, registrations are students only.

## Main API routes

- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- `/api/courses` (public search/filter/details; admin create/update/delete)
- `GET /api/admin/courses`, `GET /api/admin/courses/:courseId` (admin course management and record-backed counts)
- `/api/courses/:courseId/lessons` (enrolled students or admins)
- `/api/courses/:courseId/quizzes` (enrolled students or admins)
- `POST /api/enrollments/:courseId`
- `PATCH /api/lessons/:lessonId/complete`
- `POST /api/quizzes/:quizId/attempts`
- `POST /api/quizzes/:quizId/attempts/start` and `PATCH /api/quizzes/:quizId/attempts/:attemptId/answers` (timed quiz lifecycle)
- `POST /api/quizzes/:quizId/attempts/:attemptId/submit` and `GET /api/quizzes/:quizId/attempts/current` (manual/automatic timed submission and resume)
- `GET /api/quizzes/:quizId/attempts/me` (latest saved attempt and answer review)
- `GET /api/progress/:courseId`
- `GET /api/dashboard/student`
- `GET /api/certificates/me` and `GET /api/certificates/:certificateId` (eligible student certificates)
- `GET /api/dashboard/admin` (course, student, enrollment, lesson, and quiz totals plus recent course updates)

The backend validates inputs, protects private routes with JWT and role middleware, and returns centralized JSON errors.
Admins can configure an optional 1–180 minute timer and a passing percentage on each quiz. Timed attempts keep their expiry and answer snapshot on the server. Certificates are issued when an enrolled student completes all lessons and passes every course quiz; students can view them on the dashboard and download landscape A4 PDFs.
