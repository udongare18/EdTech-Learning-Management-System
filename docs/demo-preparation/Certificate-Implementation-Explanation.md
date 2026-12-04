# Certificate Implementation Explanation

## What I can say

> “I calculate certificate eligibility separately from course progress. The server verifies enrollment, non-empty course content, every lesson, and a passing attempt for every quiz. If eligible, a service creates one certificate with a random ID and a snapshot of the names and dates. The student dashboard can preview it or generate a landscape A4 PDF from that saved record.”

## Eligibility rule

`backend/utils/certificateEligibility.js` exports a pure function:

```js
const completedIds = new Set(completedLessonIds.map(String));
const incompleteLessons = lessons.filter(
  lesson => !completedIds.has(String(lesson._id))
);
const unpassedQuizzes = quizzes.filter(quiz => !attempts.some(attempt =>
  String(attempt.quiz) === String(quiz._id) &&
  attempt.total > 0 &&
  Math.round(attempt.score / attempt.total * 100) >= quiz.passingPercentage
));
```

Line by line:

1. IDs are converted to strings so Mongoose ObjectIds and IDs in arrays compare consistently.
2. `Set` provides efficient membership checking for completed lessons.
3. Each lesson without a matching completed ID becomes a remaining requirement.
4. Each quiz must have an attempt with a positive total and rounded percentage at or above that quiz's passing percentage.
5. The function also adds requirements if not enrolled or if there are no lessons and no quizzes.
6. It returns `{ eligible, requirements }`; no database calls occur in this utility, which makes the rule testable independently.

Rules actually enforced:

- Must have an Enrollment record.
- A course with zero lessons **and** zero quizzes is ineligible.
- All course lessons must appear in student's Progress `completedLessons`.
- Every quiz must have at least one submitted (not `IN_PROGRESS`) attempt meeting that quiz's `passingPercentage`.
- Lesson-only course qualifies when all lessons are done; quiz-only course can qualify when all quizzes pass.
- Passing percentage defaults to 60 on Quiz documents created with the current schema.
- Existing progress calculation remains lesson-only and is not changed for certificate issuance.

## Service, issuance, and uniqueness

`backend/services/certificates.js` exports `evaluateAndIssueCertificate(student, courseId)`:

1. Find an existing certificate for student/course first. If found, return it unchanged.
2. In parallel load enrollment existence, course with instructor name, lessons, progress completion IDs, and quizzes with passing thresholds.
3. If course was deleted, return an ineligible response with a requirement.
4. Load submitted attempts for all quiz IDs, excluding in-progress attempts.
5. Call `evaluateCertificateEligibility`.
6. If not eligible, return its missing requirements and no certificate.
7. If eligible, take `issuedAt = new Date()` and create a Certificate record. `completedAt` is set to the same timestamp.
8. Certificate ID is generated as `LW-` plus 9 cryptographically random bytes in uppercase hex.
9. On duplicate-key race, read the existing student/course certificate and return it rather than creating duplicate records.

The creation block in the service is:

```js
const issuedAt = new Date();
const certificate = await Certificate.create({
  student: student._id,
  course: course._id,
  certificateId: `LW-${randomBytes(9).toString('hex').toUpperCase()}`,
  studentName: student.name,
  courseName: course.title,
  instructorName: course.instructor?.name || '',
  completedAt: issuedAt,
  issuedAt
});
```

The object uses server-loaded identity/course data. `issuedAt` is reused for `completedAt`; this is why the current implementation's date represents certificate issue/evaluation time, not a separately measured final learning event.

Why a service layer? Both lesson completion and quiz submissions can make a course eligible; `GET /certificates/me` must also evaluate older work. Putting shared eligibility/issuance orchestration in one service avoids three slightly different implementations. This is analogous to a Spring service coordinating repositories, with the difference that Mongoose models are called directly.

### Trigger points

- `learningController.completeLesson`: after `$addToSet` progress update, calls `evaluateAndIssueCertificate`.
- `learningController.submitAttempt`: after untimed result creation, evaluates eligibility.
- `learningController.submitTimedAttempt`: after timed result finalization, evaluates eligibility.
- `certificateController.myCertificates`: evaluates every currently enrolled course on page/list access, so previously completed work can qualify.
- Expired timed attempt paths (`current`, expired answer save/result) also evaluate after finalization where coded.

### Model and database constraint

`backend/models/Certificate.js` fields:

```js
student: { type: ObjectId, ref: 'User', required: true }
course: { type: ObjectId, ref: 'Course', required: true }
certificateId: { type: String, required: true, unique: true, trim: true }
studentName, courseName: required trimmed strings
instructorName: trimmed string, default ''
completedAt, issuedAt: required Date
```

Indexes:

- unique `certificateId`;
- unique compound `{ student: 1, course: 1 }`;
- `{ student: 1, issuedAt: -1 }` for listing a student's awards.

The snapshots mean subsequent course/student rename does not rewrite an already-issued certificate. `courseController.deleteCourse` explicitly deletes certificates for that course, so issued certificates do **not** survive course deletion in the current data-retention policy.

Illustrative shape (fictional values only):

```json
{
  "student": "<User ObjectId>",
  "course": "<Course ObjectId>",
  "certificateId": "LW-<random-hex>",
  "studentName": "Example Learner",
  "courseName": "Example Course",
  "instructorName": "Example Instructor",
  "completedAt": "<ISO date>",
  "issuedAt": "<ISO date>"
}
```

Important accuracy note: the current service sets `completedAt` to the moment eligibility is first evaluated and certificate is issued, not to an independently recorded exact lesson/quiz completion timestamp. If later access is what first discovers eligibility, this date can be later than the learner's actual final action.

## Certificate APIs and ownership

Mounted at `/api/certificates`; router applies `protect` and `allowRoles('STUDENT')` to all paths.

| Method/path | Controller | Behavior |
|---|---|---|
| `GET /api/certificates/me` | `certificateController.myCertificates` | Loads this student's enrollments, evaluates each linked course, returns `{certificates, eligibility}`; may create newly eligible records. |
| `GET /api/certificates/:certificateId` | `certificateController.getCertificate` | Finds record by both `certificateId` and `student: req.user._id`; returns 404 if missing/not owned. |

The frontend dashboard currently uses `/certificates/me` for its list/eligibility and opens the returned snapshot in a local preview modal. A dedicated detail endpoint exists and is protected, but the current preview does not fetch it separately.

The ownership predicate is intentionally compound:

```js
const certificate = await Certificate.findOne({
  certificateId: req.params.certificateId,
  student: req.user._id
});
if (!certificate) throw new AppError('Certificate not found.', 404);
```

The router already requires an authenticated `STUDENT`; the additional student predicate prevents an authenticated learner from retrieving a different learner's record by guessing its ID. Returning 404 does not reveal whether someone else's certificate ID exists.

## Frontend dashboard and PDF

`StudentDashboardPage` in `frontend/src/pages/StudentPages.jsx` makes parallel dashboard/certificate-list reads in its mount effect. It stores `certificateData`, renders `CertificateSection`, adds “Certificate earned” badges on enrolled-course cards, and opens `CertificatePreview`. `MyCoursesPage` also requests certificate data and supplies download behavior.

PDF source: `frontend/src/services/certificatePdf.js`.

```js
export async function createCertificatePdf(certificate) {
  const { jsPDF } = await import('jspdf');
  const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  // Draw border, title, recipient/course text, dates, badge, and ID.
  return pdf;
}

export async function downloadCertificatePdf(certificate) {
  const pdf = await createCertificatePdf(certificate);
  pdf.save(certificateFilename(certificate.courseName));
}
```

- Dynamic import downloads jsPDF only when the PDF feature is requested, reducing the initial application chunk.
- Layout uses A4 landscape dimensions, two green border rectangles, Learnwell wordmark and an “L” decorative seal. It does not embed an external logo image.
- It renders the actual stored student/course/instructor, completion date and certificate ID.
- `certificateFilename` strips filesystem-unfriendly punctuation and creates `Learnwell-Certificate-Course-Name.pdf`.
- `pdf.save` triggers browser download. There is no PDF-generation backend endpoint and downloading does not call certificate creation.
- `downloadCertificate` in the dashboard catches generation errors and displays a message.

## Error, security, and edge cases

- Students cannot submit a student ID, eligibility flag, or certificate details to issuance; service loads identity/content from `req.user` and MongoDB.
- `/certificates` router enforces JWT and Student role; detail lookup is owner-scoped.
- Unique indexes plus duplicate-key recovery address concurrent issue requests, assuming the indexes exist in MongoDB.
- Missing course returns ineligible; empty courses, incomplete lessons, and unpassed quizzes do not issue.
- Existing issued certificate is returned before re-evaluation and retains its details.
- Existing eligibility is checked when listing, allowing past completion to be issued on next dashboard access.
- Course deletion removes certificate record by design.
- No transaction combines eligibility reads with creation; uniqueness prevents duplicates but does not make the entire eligibility snapshot a transactional course lock.

## Tests and demonstration

Tests:

- `backend/tests/certificateEligibility.test.js`: enrollment, empty course, lesson completion, quiz pass thresholds, no-quiz and quiz-only cases.
- `backend/tests/certificateService.test.js`: eligible creation, ineligible conditions, existing snapshot reuse, duplicate race behavior.
- `backend/tests/certificateModel.test.js`: required fields/unique constraints.
- `backend/tests/certificateController.test.js`: owner-scoped retrieval.
- `frontend/tests/certificatePdf.test.js`: filename safety, landscape A4 and certificate document content.

All are automated unit/model/controller/helper checks; they do not prove live Mongo indexes or browser rendering. Test outcome at the last run: certificate tests passed within **43 backend + 5 frontend tests**; production build succeeded.

> “After I finish the required work, I can open My Certificates. The browser asks the backend to re-evaluate all of my enrolled courses. The server checks actual progress and saved quiz attempts, then creates or returns a single certificate. The preview and PDF use the persisted names, date and ID. This is separate from the progress percentage, because a progress bar alone cannot prove that every quiz passed.”

Reviewer questions:

- **Why separate eligibility from progress?** Progress represents lesson completion only; certificate criteria also require quizzes and enrollment.
- **Can a student award themselves a certificate?** No; the only issuance flow derives eligibility and identity on the server.
- **Will downloading create another record?** No; it only renders the existing snapshot.
- **Does an already completed course get considered?** Yes, when `/certificates/me` is requested.
- **Is exact completion time recorded?** The current implementation sets `completedAt` at first eligibility issuance time. It does not store a separate final-activity timestamp.
