# 9. Admin and Student Workflows

## Admin / Instructor workflows

### Sign in and dashboard

The admin registers with account type `ADMIN` and the server-configured invitation code, or signs in with existing credentials. Successful authentication routes the admin to `/admin`.

`AdminPage` calls `GET /api/dashboard/admin` and displays:

- Total courses.
- Total students.
- Total enrollments.
- Total lessons.
- Total quizzes.
- Up to five recent course updates.

These are calculated from collection queries, not constants. Creating/deleting course data sends a `learnwell:course-data-changed` browser event; the dashboard listener reloads statistics.

### Course create/list/search/filter/edit/delete

1. Navigate to **Course management**.
2. `AdminCoursesPage` loads `/api/admin/courses` with optional search, category, and published filters.
3. Click **Create course**; enter title, description, category, and publication status.
4. Submit sends `POST /api/courses`; edit sends `PUT /api/courses/:courseId`.
5. The server validates mandatory values and associates the admin as instructor.
6. The list reloads and displays actual lesson, quiz, and enrollment counts.
7. Delete opens a custom accessible confirmation modal with the real course name and cascade warning. The API call happens only after selecting **Delete course**. A pending state disables repeat actions; failure is shown in the dialog; success closes it, refreshes the list, updates the success notice, and signals dashboard refresh.

The modal can be canceled without calling the API. Use a disposable course in a live demo because delete removes dependent records.

### Lesson management

Open **Manage content** for a course. Admin can create, edit, delete, and order lessons. A lesson consists of title, text content, optional video URL, and numeric sequence. The API validates title/content and Mongoose constrains order. The student lesson list is sorted in sequence order.

The video URL is an external link stored as data; Learnwell does not upload or stream the video.

### Quiz management

In the course content workspace, create/edit a quiz title, question list, optional timer (1–180 minutes), and passing percentage (1–100; defaults to 60). Each MCQ includes prompt, options, and the correct option’s numeric index. The editor supports adding/removing questions/options and saving/deleting quizzes. Mongoose/controller validation requires nonempty questions/options and a valid correct index. Existing quizzes with no duration remain untimed.

For students, quiz listing omits `correctAnswer`; the server retains it and uses it only when calculating submitted answers. The course view also displays each quiz’s configured duration and passing threshold.

## Student workflows

### Registration/login and catalog

Student registration uses the public account type and no invitation code. After login the student lands on `/dashboard`. The catalog at `/courses` supports search/category filters and shows published courses. Course details show course facts; enrolled status changes the action to the learning flow.

### Enrollment

1. Student opens a published course and chooses Enroll.
2. Frontend sends `POST /api/enrollments/:courseId` with the student token.
3. The backend checks role, course existence, and publication.
4. It creates one Enrollment and one initial Progress record.
5. A repeated enrollment is rejected; a compound unique index also prevents race-condition duplicates.

### Lessons and progress

An enrolled student opens the course learning workspace. Backend course-access middleware allows admins or enrolled students and rejects other students. Lessons are listed by `order`. Student clicks **Mark complete**; backend confirms lesson/course enrollment and uses `$addToSet` so the same lesson is not duplicated. Course progress is reflected in the dashboard and course view.

### Quiz attempt and result

For an untimed quiz, the student selects answers and uses the existing submission workflow. For a timed quiz, the learner first sees question count, duration, and the auto-submit explanation; the timer starts only after **Start Quiz**. The client resumes a persisted attempt and uses the server expiry for its countdown. Every selection is saved to the backend; the server rejects changes after expiry and finalizes an expired attempt on access. Manual and automatic submission share the same idempotent finalization path. The result view displays score, percentage, feedback, and the automatic-submit message when applicable.

The result feedback includes correct-answer information after submission for review. Quiz listing hides answer indexes before submission.

### Certificates

The backend reevaluates certificate eligibility after lesson completion and quiz submission, and also when `/api/certificates/me` is requested. Eligibility requires enrollment, at least one lesson or quiz, completion of every lesson, and passing every quiz at its configured threshold. Certificate records are unique per student/course and preserve their original ID, issue date, and name snapshots. The dashboard lists earned certificates, shows remaining requirements for incomplete courses, and provides a certificate preview and PDF download. Downloading does not create another record.

### Student dashboard

The dashboard calls `GET /api/dashboard/student` and presents enrolled course progress, completed and in-progress course groups, overall progress, recent quiz scores, and published-course recommendations. “Continue learning” navigates to the course workspace.

## What data changes at each stage

| User action | Collections affected |
|---|---|
| Student/Admin registration | `users` |
| Admin creates/edits course | `courses` |
| Admin adds lesson/quiz | `lessons` / `quizzes` |
| Student enrolls | `enrollments`, `progresses` |
| Student completes lesson | `progresses` |
| Student starts/saves/submits timed quiz | `quizattempts`; successful completion may also create `certificates` |
| Student submits untimed quiz | `quizattempts`; successful completion may also create `certificates` |
| Student views certificate section | `certificates` may gain newly eligible records; eligibility is evaluated from current enrollment, content, and attempts |
| Admin deletes course | Course plus related `lessons`, `quizzes`, `enrollments`, `progresses`, certificates, and attempts for those quizzes |

For exact routes and payloads, see [API reference](07-API-Documentation.md). For calculations and edge cases, see [business logic](10-Business-Logic-and-Validations.md).
