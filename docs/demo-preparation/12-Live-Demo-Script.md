# 12. Live Demo Script (approximately 18–20 minutes)

## Before the session

- Start MongoDB if it is not already running.
- Ensure `backend/.env` is configured locally; never show its contents.
- Run `npm run dev` from the root and confirm the API/frontend are ready.
- Prepare an existing test admin account and a separate student account.
- Use a **disposable** published course for deletion; never demonstrate destructive behavior on real student/course data.
- Prepare Postman with a local base URL, but avoid saving any real token or invitation value in a shared collection.
- Optionally open Compass at `EdTech_LMS`, but keep it on a fictional/test record and hide secrets/hashes.

## Timed walkthrough

| Time | Show | Suggested speaking script |
|---|---|---|
| 0:00–0:45 | Learnwell landing/catalog. | “Learnwell is a mini EdTech LMS. It connects teaching content, course enrollment, assessments, and learner progress in one workflow.” |
| 0:45–1:30 | Explain the user roles. | “There are two stored roles: STUDENT and ADMIN. The screen calls ADMIN Instructor/Admin. Students learn and track progress; admins manage all course content.” |
| 1:30–2:30 | Mention React, Express, MongoDB, and JWT; show architecture diagram in docs. | “React is the client, Axios calls an Express REST API, and Mongoose persists records in MongoDB. JWT middleware identifies the caller, then role and enrollment checks authorize protected operations.” |
| 2:30–4:00 | Registration form. Submit blank, type a weak password, then a valid one; toggle password visibility. | “The client provides immediate inline feedback, but the backend repeats security-relevant validations. The checklist is dynamic, and the password is rejected above bcrypt’s byte limit instead of being truncated.” |
| 4:00–4:30 | Switch Student to Instructor/Admin and back. | “The invitation field appears only for Admin. The configured code stays on the server and is checked there; selecting Student clears the input.” |
| 4:30–5:00 | Sign in as prepared admin. | “The API verifies the password hash and returns a JWT plus a limited public user object. The client stores the token and sends it as a bearer token on protected API calls.” |
| 5:00–6:00 | Admin dashboard. | “These counts come from MongoDB collections: courses, students, enrollments, lessons, and quizzes. Recent course activity is based on actual updated course records.” |
| 6:00–7:00 | Create a temporary course. | “I’ll create a short-lived demo course. The form requires a title, category, and description; publication determines whether students see it in the public catalog.” |
| 7:00–8:15 | Manage content; add two lessons with distinct order values and a video URL. | “Lessons belong to a course and have an order number. The video field stores a URL; this app links to external video and does not upload media.” |
| 8:15–9:15 | Add a quiz with multiple questions/options and select correct indexes. | “Each MCQ stores its answer as an option index. Admins can see that index while authoring; student quiz responses omit it.” |
| 9:15–10:00 | Search/filter course list by text/category/publication. | “The list query passes search and filter parameters to the API, which computes lesson, quiz, and enrollment counts for display.” |
| 10:00–10:45 | Edit course text and switch draft/published state. | “Course updates go through the admin-only PUT route. An unpublished course disappears from public discovery, but remains manageable by an admin.” |
| 10:45–11:30 | Open delete dialog for disposable course; cancel once. | “Delete is intentionally a separate confirmation step. It names the course and warns that related content and learner records will be removed. Cancel should not send a DELETE request.” |
| 11:30–12:00 | Reopen and confirm delete only if using disposable records. | “After explicit confirmation the button enters a pending state. On success the UI refreshes the list and dashboard; on API failure the dialog should remain open and show the error. This destructive flow should be rehearsed on test data.” |
| 12:00–12:30 | Sign out admin. | “Logout clears the browser token and in-memory identity. There is no server-side token revocation endpoint in this mini project.” |
| 12:30–13:00 | Sign in as student. | “The same login flow recognizes the Student role and sends this user to the student dashboard.” |
| 13:00–14:00 | Browse catalog and course detail; search for demo course. | “Students only see published courses. Course details show course information and whether this student is already enrolled.” |
| 14:00–14:30 | Enroll. Optionally click again or demonstrate an already enrolled state. | “Enrollment creates both an enrollment record and initial progress record. Duplicate enrollment is blocked by backend logic and a database unique compound index.” |
| 14:30–15:30 | Open lessons, open video link if safe, mark first lesson complete. | “Lesson access is checked by the server, not just by hiding a button. Completion is stored in the student’s progress record and is idempotent.” |
| 15:30–16:30 | Attempt the quiz with known answer pattern. | “The client submits chosen option indexes, not a score. The backend compares them with its stored answer key and validates count and bounds.” |
| 16:30–17:00 | Show quiz result/progress. | “The score and attempt feedback are persisted. For example, four correct answers out of five gives 80 percent. Progress for two of five completed lessons is 40 percent.” |
| 17:00–17:45 | Show student dashboard and Continue Learning. | “The dashboard summarizes enrolled courses, completed/in-progress work, quiz scores, overall progress, and published recommendations from actual records.” |
| 17:45–18:30 | Open MongoDB Compass database/collections. | “The collections separate users, courses, lessons, enrollments, progress, quizzes, and attempts. References use ObjectIds; quiz questions and attempt snapshots are embedded.” |
| 18:30–19:15 | Show key source files/tests. | “The UI entry and route table are in the frontend. On the backend, routes select middleware/controllers, models define constraints, and tests cover validation and scoring.” |
| 19:15–20:00 | Explain limitations and conclude. | “The project demonstrates the core LMS workflows. Before production, I would add integration/browser tests, stronger token storage, rate limiting, safer generic server errors, transactions for cascades, and instructor ownership rules.” |

## If a live workflow fails

Do not hide the failure or invent a result. Show the meaningful API error, describe the expected behavior, and use the test matrix in [11-Testing-and-Test-Cases.md](11-Testing-and-Test-Cases.md) to distinguish verified tests from unverified interactions.

## Timed quiz and certificate feature extension

These features need a course that remains available after the deletion demo above. Prepare a separate test course with at least one lesson and one quiz, a student enrolled in it, and enough time to complete the flow. Do not use real student records.

1. As Admin, edit the quiz and set a duration from 1–180 minutes and a passing percentage. Explain that duration can be left blank for the existing untimed workflow.
2. As Student, open the quiz and point out the question count, duration, and auto-submit notice. Select **Start Quiz**; show the `MM:SS` timer, sticky display, and five-minute/one-minute warnings where the configured duration permits.
3. Select an answer, refresh, and resume. Show that the saved choice and server expiry persist. If practical, use a short test duration to demonstrate automatic submission; manual submission before expiry remains available.
4. Complete all required lessons and pass every quiz. Open **My Certificates**, preview the Learnwell certificate, and download the landscape A4 PDF.
5. Reopen/download the same certificate and explain that the stored ID, issue date, and details are reused rather than issuing another record. An incomplete lesson or failed required quiz should leave the course ineligible.

The timer and certificate controller/helper tests pass, but the live MongoDB/HTTP/browser workflow has not been automated. Distinguish this scripted manual demonstration from automated coverage.
