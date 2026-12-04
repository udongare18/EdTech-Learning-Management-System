# Advanced Quiz Timer Explanation

This explains the implemented timed-quiz lifecycle using the current source. Untimed quizzes keep the original `POST /api/quizzes/:quizId/attempts` path.

## What I can say in one sentence

> “I made the timer server-authoritative: starting creates a persisted attempt with server timestamps and a question/answer-key snapshot, answer selections are saved as the learner works, and the server accepts changes only while the attempt is still in progress and before its stored expiry.”

## Admin configuration

`backend/models/Quiz.js` adds:

```js
durationMinutes: {
  type: Number,
  default: null,
  min: 1,
  max: 180,
  validate: { validator: value => value === null || Number.isInteger(value) }
},
passingPercentage: {
  type: Number, default: 60, min: 1, max: 100, validate: Number.isInteger
}
```

- `null` means untimed and preserves old quiz records.
- `passingPercentage` supports certificate eligibility; it does not change ordinary quiz scoring.
- `validateQuizInput` in `backend/controllers/learningController.js` rejects a duration outside 1–180 or a non-integer; explicit `null` disables the timer. Passing percentage is 1–100.
- `createQuiz` defaults absent duration to null and passing percentage to 60.
- `updateQuiz` changes duration/threshold only if that property is present, preserving stored legacy values when omitted.
- The admin quiz editor in `frontend/src/pages/StudentPages.jsx` (`saveQuiz`, `editQuiz`) sends duration and threshold. The course workspace shows quiz details in its course context; no separate quiz-details route is added.

## Attempt lifecycle

```text
Admin saves Quiz(durationMinutes)
        ↓
Student sees timed quiz preflight → Start Quiz
        ↓ POST /quizzes/:id/attempts/start
Backend checks quiz + enrollment → creates/resumes QuizAttempt
        ↓
Client shows countdown from server expiresAt; PATCH saves answer array
        ↓
Manual submit or timer reaches zero → POST .../:attemptId/submit
        ↓
Backend computes from saved snapshot/answers → marks SUBMITTED once
        ↓
Result route fetches GET /quizzes/:id/attempts/me
```

### Persisted attempt model

`backend/models/QuizAttempt.js` timed fields:

- `attemptStatus`: `IN_PROGRESS` or `SUBMITTED`; defaults to `SUBMITTED`, so old attempt documents continue to behave as results.
- `startedAt`, `expiresAt`, `submittedAt`: timestamps.
- `durationMinutes`: duration snapshot at start, so later Admin edits do not change the active attempt's deadline.
- `answers`: option indexes; `-1` is unanswered in timed attempts.
- `questionSnapshot`: prompt and options captured at start.
- `correctAnswers`: private server-side answer-key snapshot. It is not included in `timedAttemptResponse`.
- `score`, `total`, `feedback`, `autoSubmitted`.
- timestamps from Mongoose.

Indexes include student/recent attempt lookups and a **partial unique index** on `{student,quiz}` for documents with `attemptStatus: 'IN_PROGRESS'`. This permits history but prevents two concurrent active attempts for the same pair when the index is installed in MongoDB.

### Start or resume (server time)

In `startTimedAttempt`:

```js
const startedAt = new Date();
activeAttempt = await QuizAttempt.create({
  student: req.user._id,
  quiz: quiz._id,
  answers: Array(quiz.questions.length).fill(-1),
  questionSnapshot: quiz.questions.map(({ prompt, options }) => ({ prompt, options })),
  correctAnswers: quiz.questions.map(question => question.correctAnswer),
  total: quiz.questions.length,
  attemptStatus: 'IN_PROGRESS',
  startedAt,
  expiresAt: new Date(startedAt.getTime() + quiz.durationMinutes * 60_000),
  durationMinutes: quiz.durationMinutes
});
```

1. The controller first calls `verifyQuizEnrollment`, which finds the quiz and checks Enrollment.
2. `new Date()` runs on the backend, not in the browser.
3. Initial answer values are unanswered `-1`.
4. The prompt/options and key are copied to the attempt; this avoids scoring against a later-edited quiz.
5. `expiresAt` is derived from the server start plus minutes.
6. If an active attempt already exists, it is returned without reset. If a race creates a duplicate, the unique-index error is caught and the active attempt is read back.
7. Response uses `timedAttemptResponse`, which deliberately omits private `correctAnswers`, and includes `serverNow`.

The start endpoint is protected by `protect` and `allowRoles('STUDENT')`; controller adds enrollment validation. Admins can manage the quiz but cannot start as a student through this route.

### Remaining-time calculation and React timer

The helper `frontend/src/services/quizTimer.js`:

```js
export function serverClockOffset(serverNow, localNow = Date.now()) {
  const serverTimestamp = Date.parse(serverNow);
  return Number.isFinite(serverTimestamp) ? serverTimestamp - localNow : 0;
}

export function remainingSeconds(expiresAt, serverOffsetMs = 0, localNow = Date.now()) {
  const expiration = Date.parse(expiresAt);
  if (!Number.isFinite(expiration)) return 0;
  return Math.max(0, Math.ceil((expiration - (localNow + serverOffsetMs)) / 1000));
}
```

The offset estimates server-minus-local time using the response's `serverNow`. Then every tick compares the saved expiry to local-now-adjusted-by-offset. It does **not** simply subtract one each interval, so throttled browser tabs/refreshes do not accumulate drift.

`LearningPage` in `frontend/src/pages/StudentPages.jsx` uses:

- `quizSessions`: active attempt ID, saved answer list, `expiresAt`, duration and offset.
- `answers`: current answer arrays by quiz ID.
- `remainingByQuiz`: UI countdown state.
- `submittingTimed`: render-time disable state.
- `answerSaveQueues` (`useRef(new Map())`): serializes overlapping answer saves per quiz.
- `timedSubmitLocks` (`useRef(new Set())`): prevents repeated/simultaneous client submissions without causing a render.
- `useEffect` with `window.setInterval(..., 1000)`: recalculates from absolute expiry, triggers automatic submission at zero, and returns `clearInterval` cleanup.

The render labels the timer as `role="timer"` and shows the five-minute warning where applicable and the red one-minute warning. The question fieldsets and submit control disable at zero/in-progress submission.

### Answer persistence and deadline enforcement

`chooseTimedAnswer` updates React state immutably, then chains the `PATCH /quizzes/:quizId/attempts/:attemptId/answers` request after the previous queued save. Server-side validation checks:

- request has exactly one integer per snapshotted question;
- each option index is in range, or is `-1`;
- the attempt belongs to the authenticated student and quiz;
- status is `IN_PROGRESS`;
- database filter requires `expiresAt > now`.

The update is conditional and increments `__v`. A failed conditional write after expiry finalizes using the previously saved server answers and returns HTTP 409, so a late client selection cannot replace the last timely selection.

### Manual and automatic finalization

`finalizeTimedAttempt(attemptId,studentId,{requireExpired})` retries up to five times:

1. Re-reads the attempt scoped to its student.
2. Returns if already submitted (idempotency).
3. Derives `automatic` from backend `submittedAt >= expiresAt`, not from a client countdown.
4. Rebuilds scoring questions from `questionSnapshot` and private `correctAnswers`.
5. Converts missing/non-integer slots to `-1`; `scoreQuiz(...,{allowUnanswered:true})` makes them incorrect.
6. Uses conditional `findOneAndUpdate` matching attempt ID, student, `IN_PROGRESS`, `__v`, and expiry side; sets score/feedback/status/submitted time/automatic flag and increments version.
7. If another request won, retries/returns the submitted record; after bounded retries, returns a clear 409.

The compare-and-set portion is:

```js
const updatedAttempt = await QuizAttempt.findOneAndUpdate(
  {
    _id: attempt._id,
    student: studentId,
    attemptStatus: 'IN_PROGRESS',
    __v: attempt.__v,
    expiresAt: expiresFilter
  },
  {
    $set: {
      answers,
      feedback: result.feedback,
      score: result.score,
      total: result.total,
      attemptStatus: 'SUBMITTED',
      submittedAt,
      autoSubmitted: automatic
    },
    $inc: { __v: 1 }
  },
  { new: true, runValidators: true }
);
```

MongoDB only updates if every filter condition is still true. The attempt version ensures a concurrent write changes the expected value; status prevents a second finalization; `expiresAt` restricts the allowed side of the deadline. The caller either receives the updated document or rereads/retries the winner.

Manual submission flushes a queued answer save and then requests submission. Automatic submission uses the last answer array already persisted by the backend. `submitTimedAttempt` triggers certificate evaluation after finalization.

The student-facing result is loaded by `getQuizResult`; it returns score, total, percentage, feedback, prompt/options snapshot, pass state, and `autoSubmitted`. The page displays the required message: “Time is up! Your quiz has been submitted automatically.”

## API reference for this feature

All are under `/api`, use the Bearer token, and require Student role plus enrollment:

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/quizzes/:quizId/attempts/start` | Start or resume timed attempt. |
| `GET` | `/quizzes/:quizId/attempts/current` | Resume in-progress attempt; finalizes it if expired; returns `attempt:null` if none. |
| `PATCH` | `/quizzes/:quizId/attempts/:attemptId/answers` | Save selected indexes. |
| `POST` | `/quizzes/:quizId/attempts/:attemptId/submit` | Finalize a timed attempt; optional `{automatic:true}` asserts that caller expects expiry, but server decides expiry. |
| `GET` | `/quizzes/:quizId/attempts/me` | Read latest submitted result; may finalize an expired active attempt first. |
| `POST` | `/quizzes/:quizId/attempts` | Existing untimed flow; timed quiz is rejected here. |

Expected failures include 400 invalid answers/configuration or timed flow bypass, 401 missing/expired JWT, 403 non-student/not enrolled, 404 quiz/attempt absent, and 409 expired/no longer active/concurrent transition.

## Edge cases and exact limits

- **Refresh/reopen:** `LearningPage.load` queries current attempts; active attempt answers and the original expiry return from MongoDB. The browser does not need localStorage for answers or timing.
- **Browser closed:** server record and deadline remain. There is no scheduler; the attempt finalizes when start/current/save/result or another applicable endpoint next accesses it after expiry.
- **Lost network:** already-confirmed saved answers remain. A selection made locally but not accepted by server may be lost from the final score. The automatic submit retries network errors and HTTP 409 races with timers; if connectivity never returns, no immediate result can be displayed. Reopening/access later causes server finalization.
- **Manipulated browser clock/timer:** browser display can be changed, but server answer-write and finalization filters use database-loaded timestamps and server time.
- **Simultaneous submit/save:** status, version, expiry and unique active index narrow races. The conditional atomic update chooses one finalizer; retries observe the winning submission.
- **Admin edits duration mid-attempt:** duration is stored on the attempt and expiry remains fixed for that attempt. Future attempts use changed quiz configuration.
- **Untimed quiz:** `durationMinutes:null`; the existing route and strict scoring remain the same.
- **Index caveat:** schema declarations do not alone prove that a production MongoDB has built the indexes. No live DB index/race integration test was run.

## Test evidence

`backend/tests/timedAttemptController.test.js` tests server-generated timestamps/private answer key, resume without resetting, enrollment denial, expired-save finalization from saved answers, and repeated submit returning the result. `quizModel.test.js` covers defaults and validation; `quizScoring.test.js` covers correctness and unanswered timed answers. `frontend/tests/quizTimer.test.js` covers server-offset remaining time and display formatting. These are unit/model/controller/helper tests, not browser automation or live database integration.

## What to say in the demo

> “I configured this quiz for a duration and passing threshold. The learner sees the question count and warning before starting. On start, the API creates an attempt with server start and expiry timestamps. The browser recalculates the display from that expiry and saves each answer. On refresh the same attempt comes back. When the clock reaches zero, the client requests submission, but the backend independently checks expiry and scores the last saved answers. The timed result uses the same server scoring utility; untimed quizzes keep their previous endpoint.”

Possible follow-up:

- **Can the student send a fake expiry?** No, the API accepts no client expiry as authority; it uses the stored expiry.
- **Why use `useRef` for a lock?** It persists across renders without a rerender and prevents duplicate in-flight submissions.
- **Why still use `setInterval`?** To refresh visible time and react promptly at zero; correctness comes from absolute-expiry recalculation and server checks, not interval count.
- **Is there a background cron?** No. Expired records finalize on next relevant access.
