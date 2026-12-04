# 6. MongoDB Database Design

## Database and model conventions

Learnwell connects to the `EdTech_LMS` database. The URI is read from `MONGODB_URI`; the safe local example points at `mongodb://127.0.0.1:27017/EdTech_LMS`. This guide does not include values from the private `.env`.

Mongoose defines a **schema** (fields, types, defaults, validation, references, indexes) and a **model** (the API used for querying and writing a collection). Calling `mongoose.model('Course', schema)` normally maps to the pluralized collection `courses`. MongoDB creates a unique ObjectId `_id` for each record.

All models use timestamps unless noted; this adds `createdAt` and `updatedAt`.

## Collections

### `users` — User model

Fields: `name` (String, required, trimmed; 2–100 Unicode-compatible characters), `email` (String, required, lowercase, trimmed, valid email, unique), `password` (String, required, selected out of normal queries; bcrypt hash on save), `role` (String enum `ADMIN`/`STUDENT`, default `STUDENT`).

The email has a unique index. Password registration validation includes a minimum of eight characters and upper/lowercase, digit, and special character, with a bcrypt-compatible maximum of 72 UTF-8 bytes. Existing login does not reapply the new-registration password policy.

Example (the hash below is fictional and illustrative):

```json
{
  "_id": "665000000000000000000001",
  "name": "Riya Sharma",
  "email": "riya@example.org",
  "password": "$2a$12$fictionalHashOnly",
  "role": "STUDENT",
  "createdAt": "2026-01-10T09:00:00.000Z",
  "updatedAt": "2026-01-10T09:00:00.000Z"
}
```

Never copy a real password/hash, JWT, or invitation code into demo notes. See [User.js](../../backend/models/User.js#L1-L45).

### `courses` — Course model

Fields: `title`, `description`, `category` (required strings), `instructor` (ObjectId reference to User), and `published` (Boolean, default true). Indexes support published/category/creation ordering and update recency.

```json
{
  "_id": "665000000000000000000010",
  "title": "JavaScript Foundations",
  "description": "A beginner course.",
  "category": "Programming",
  "instructor": "665000000000000000000001",
  "published": true
}
```

See [Course.js](../../backend/models/Course.js#L1-L14). The course’s lesson, quiz, and enrollment counts are computed from related collections for list/dashboard responses, not stored as fixed dummy counters.

### `lessons` — Lesson model

Fields: `course` (Course reference, indexed), `title`, `content`, optional `videoUrl` (default empty string), and `order` (Number, minimum 1, default 1).

```json
{
  "_id": "665000000000000000000020",
  "course": "665000000000000000000010",
  "title": "Variables and Values",
  "content": "Lesson text...",
  "videoUrl": "https://example.org/video",
  "order": 1
}
```

See [Lesson.js](../../backend/models/Lesson.js#L1-L12). Lessons are returned in their order field.

### `quizzes` — Quiz model

Fields: `course` (Course reference, indexed), `title`, `durationMinutes` (optional positive integer from 1–180; `null` means untimed), `passingPercentage` (integer from 1–100, default 60), and a non-empty `questions` array of embedded subdocuments. A question contains `prompt`, at least two non-empty `options`, and `correctAnswer`, a numeric index within the options array.

```json
{
  "_id": "665000000000000000000030",
  "course": "665000000000000000000010",
  "title": "JavaScript Checkpoint",
  "durationMinutes": 20,
  "passingPercentage": 60,
  "questions": [
    {
      "prompt": "Which keyword declares a block-scoped binding?",
      "options": ["var", "let", "goto"],
      "correctAnswer": 1
    }
  ]
}
```

Question objects are embedded because their structure belongs to their quiz and is generally read/edited together. See [Quiz.js](../../backend/models/Quiz.js#L1-L30).

### `enrollments` — Enrollment model

Fields: `student` (User reference), `course` (Course reference), `enrolledAt`, timestamps. A unique compound `{ student, course }` index prevents more than one enrollment record for the same pair.

```json
{
  "_id": "665000000000000000000040",
  "student": "665000000000000000000001",
  "course": "665000000000000000000010",
  "enrolledAt": "2026-01-11T09:00:00.000Z"
}
```

See [Enrollment.js](../../backend/models/Enrollment.js#L1-L11).

### `progresses` — Progress model

Fields: `student` (User reference), `course` (Course reference), `completedLessons` (array of Lesson references), timestamps. The `{ student, course }` pair is unique.

```json
{
  "_id": "665000000000000000000050",
  "student": "665000000000000000000001",
  "course": "665000000000000000000010",
  "completedLessons": ["665000000000000000000020"]
}
```

See [Progress.js](../../backend/models/Progress.js#L1-L11).

### `quizattempts` — QuizAttempt model

Fields include student and quiz references, answer indexes, question snapshot, correctness feedback, score and total. Timed attempts additionally store `attemptStatus`, server-generated `startedAt`/`expiresAt`, `submittedAt`, the duration snapshot, `autoSubmitted`, and a private answer-key snapshot used to finalize the attempt without rereading a changed quiz. A partial unique index allows at most one `IN_PROGRESS` attempt per student/quiz; existing records default to submitted behavior.

```json
{
  "_id": "665000000000000000000060",
  "student": "665000000000000000000001",
  "quiz": "665000000000000000000030",
  "answers": [1],
  "attemptStatus": "SUBMITTED",
  "startedAt": "2026-01-11T09:00:00.000Z",
  "expiresAt": "2026-01-11T09:20:00.000Z",
  "submittedAt": "2026-01-11T09:12:00.000Z",
  "durationMinutes": 20,
  "autoSubmitted": false,
  "score": 1,
  "total": 1,
  "feedback": [{ "selectedAnswer": 1, "correctAnswer": 1, "isCorrect": true }],
  "questionSnapshot": [
    { "prompt": "Which keyword declares a block-scoped binding?", "options": ["var", "let", "goto"] }
  ]
}
```

This fictional document illustrates a submitted timed attempt. An in-progress attempt does not yet have a score; saved answers and its private answer key are retained for server-side finalization. The schema also adds timestamps. See [QuizAttempt.js](../../backend/models/QuizAttempt.js).

### `certificates` — Certificate model

Fields: `student` and `course` references, unique `certificateId`, immutable student/course/instructor name snapshots, `completedAt`, and `issuedAt`. A unique `{ student, course }` index prevents duplicate awards; a student/issue-date index supports the certificate list.

```json
{
  "_id": "665000000000000000000070",
  "student": "665000000000000000000001",
  "course": "665000000000000000000010",
  "certificateId": "LW-EXAMPLE-ONLY",
  "studentName": "Riya Sharma",
  "courseName": "JavaScript Foundations",
  "instructorName": "Example Instructor",
  "completedAt": "2026-01-12T09:00:00.000Z",
  "issuedAt": "2026-01-12T09:00:00.000Z"
}
```

The sample identifier is fictional. Eligibility is checked by the backend from enrollment, lesson completion, and passing attempts; clients cannot submit certificate details. See [Certificate.js](../../backend/models/Certificate.js).

## Relationship diagram

```text
users (ADMIN) 1 ─────── * courses
                           │ 1
                     ┌─────┴─────────┐
                     *               *
                  lessons          quizzes 1 ───── * quizattempts
                     ▲               ▲                 *
                     │               │                 │
                     │               └─────────────────┘
                     │                                  │
users (STUDENT) 1 ───┼──── * enrollments * ─── 1 courses
                     └──── * progresses  * ─── 1 courses
                              │
                              └──── completedLessons: [Lesson ObjectId]

users (STUDENT) 1 ───── * certificates * ───── 1 courses
```

`Quiz.questions`, attempt feedback, and attempt question snapshots are embedded values rather than separate collections. The other relationships use ObjectId references. A reference does not automatically enforce relational foreign keys; controllers and cleanup logic maintain consistency.

## Querying, population, CRUD, and consistency

- **Create:** `Model.create(...)` runs schema validation and save hooks.
- **Read:** `find`, `findOne`, `exists`, and count operations retrieve records.
- **Update:** `findOneAndUpdate`/update operations apply targeted mutations; lesson completion uses `$addToSet` so retrying the same completion is idempotent.
- **Delete:** `deleteMany` and `deleteOne` remove records. Course deletion manually removes dependent content and learning records.
- **Population:** references can be populated to retrieve related fields; in other responses, controllers explicitly query and compute counts. A populated reference is still stored as an ObjectId in MongoDB.

**Duplicate prevention:** email has a unique database index and registration also checks a case-insensitive collation before insert. Enrollment and progress have unique compound indexes. Database unique indexes are important because two simultaneous requests can both pass a preceding application-level check.

**Cascade limitation:** course deletion performs multiple collection operations with `Promise.all`, not a MongoDB transaction. If an operation fails partway, some related data may already have been deleted. This is documented as a production hardening item.

## Inspecting data with MongoDB Compass

1. Connect Compass to the locally configured MongoDB host; do not paste a secret into a screenshot.
2. Select database **EdTech_LMS**.
3. Open `users`, `courses`, `lessons`, `quizzes`, `enrollments`, `progresses`, `quizattempts`, or `certificates`.
4. Inspect `_id` and reference values to trace a course/student flow.
5. To verify password handling, observe that `password` is a bcrypt hash, not plaintext. Avoid sharing it.
6. To verify enrollment/progress, compare the same student/course ObjectIds in `enrollments` and `progresses`.

## Related documentation

See [business logic](10-Business-Logic-and-Validations.md), [API reference](07-API-Documentation.md), and [testing](11-Testing-and-Test-Cases.md).
