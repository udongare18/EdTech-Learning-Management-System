# 1. Project Overview

## What Learnwell is

**Learnwell** is a JavaScript-based mini Learning Management System (LMS) for delivering and tracking structured online courses. It connects a React browser application to an Express REST API and a MongoDB database named `EdTech_LMS`.

The project’s purpose is to let instructors/admins publish and manage learning material while students discover courses, enroll, complete lessons, attempt multiple-choice quizzes, and review their progress.

## Problem statement and EdTech context

Education Technology (EdTech) uses software to support teaching and learning. A common challenge is that course material, attendance/progress, and assessments can otherwise live in disconnected places. An LMS brings course content and learner progress into one application.

Learnwell models a simple learning lifecycle:

1. An instructor creates and publishes a course.
2. A student browses the catalog and enrolls.
3. The student accesses lessons and marks them complete.
4. The student attempts untimed or server-timed quiz assessments.
5. The system calculates/stores results, tracks progress, and automatically awards a certificate when every required lesson and quiz is complete.

## Users and responsibilities

| Role | Stored role | Responsibilities |
|---|---|---|
| Student / learner | `STUDENT` | Register, browse published courses, enroll, access course lessons and quizzes, mark lessons complete, and view dashboard/progress/results. |
| Instructor / administrator | `ADMIN` | Register with the server-configured invitation code, create/edit/publish/delete courses, manage lessons and quizzes, and view actual platform statistics. |

The UI labels the `ADMIN` role “Instructor / Admin.” The role is enforced on the server; hiding a link in React is not the security boundary.

## Business and functional requirements implemented

| Assignment requirement | Implementation evidence |
|---|---|
| Registration and login | Registration and login forms; JWT responses; user context/session restore. See [authentication](08-Authentication-and-Security.md). |
| `ADMIN` and `STUDENT` roles | User schema enum and backend role middleware; role-aware frontend routes/navigation. |
| Course create/read/update/delete | Admin course management UI and course REST endpoints. |
| Search and filters | Public catalog search/category filters; admin search/category/publication filters. |
| Enrollment and duplicate prevention | Enrollment API; compound unique index on student and course. |
| Lesson access and completion | Enrollment/admin access check; lesson completion stored as progress. |
| MCQ quizzes and attempts | Admin question builder; student attempt submission; score calculation on the server; persisted attempt snapshot and feedback. |
| Timed quizzes | Optional 1–180 minute duration, server-authoritative expiry, persisted answers, resume, and idempotent auto-submission; quizzes without a duration remain untimed. |
| Completion certificates | Backend eligibility checks, one immutable certificate per student/course, dashboard listing/preview, and downloadable landscape A4 PDF. |
| Dashboards | Student progress/quiz/recommendation summary and admin statistics use database records rather than hardcoded counters. |
| Validation and error handling | Registration rules, course/quiz checks, Mongoose constraints, and centralized JSON errors. |
| Professional UX | Responsive Learnwell layout, loading/error/empty states, and a keyboard-aware course deletion modal. |

## Feature boundaries and caveats

- “Instructor” and “Admin” share one `ADMIN` role. There is no separate per-course ownership authorization; an admin can manage all courses.
- Lessons store text content and an optional video URL. This is not a video hosting or streaming service; the app stores a URL.
- Course recommendation is a small data-backed list of published courses, not a personalized machine-learning recommender.
- Automated tests focus on backend utility/model/controller behavior. They do not form a full browser-to-MongoDB end-to-end suite.
- See [limitations and future work](14-Challenges-and-Future-Enhancements.md) for what would be needed before production use.

## 1–2 minute project introduction

> “Hello, I’m presenting Learnwell, a mini Learning Management System built for an EdTech use case. The goal is to bring course discovery, teaching content, assessments, and learning progress into one application.
>
> Learnwell has two roles. Students can browse and search published courses, enroll, access lessons, mark lessons complete, attempt multiple-choice quizzes, and review their scores and progress. Instructors, represented by the ADMIN role, can create and publish courses, organize lessons, create quizzes, and see dashboard statistics calculated from the database.
>
> The frontend uses React and React Router, with Axios for API calls. The backend is a Node.js and Express REST API organized into routes, controllers, middleware, and Mongoose models. MongoDB stores users, courses, lessons, enrollments, progress, quizzes, and quiz attempts. Passwords are hashed with bcryptjs, and protected API requests use JWT bearer tokens.
>
> A key design point is that important rules are enforced on the backend, not just in the UI. Examples include role authorization, preventing duplicate enrollment, checking lesson access, hiding quiz answer keys from students before submission, and calculating quiz scores on the server. I’ll demonstrate the admin content workflow and the student learning workflow, then show how the data and validations support them.”

## Recommended study path

The original introduction above predates the advanced features. For a current assessment opener, add: “I also implemented optional server-timed quizzes with persisted attempts and automatic submission, plus backend-verified completion certificates with preview and PDF download. The timer and certificate rules are validated on the server; course progress remains its original lesson-only calculation.”

Start with [architecture](02-Technology-Stack-and-Architecture.md), then read [frontend](04-Frontend-Implementation.md), [backend](05-Backend-Implementation.md), [database](06-MongoDB-Database-Design.md), and [API reference](07-API-Documentation.md). Use the [live demo script](12-Live-Demo-Script.md), [technical Q&A](13-Technical-Assessment-QA.md), and [quick revision sheet](15-Quick-Revision-Cheat-Sheet.md) to practice.
