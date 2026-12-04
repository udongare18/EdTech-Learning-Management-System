# 13. Technical Assessment Questions and Answers

The answers below are tied to the current Learnwell implementation. If a capability is not implemented, the answer says so instead of presenting it as completed.

## JavaScript fundamentals

1. **What is the difference between `let` and `const`?**  
   `let` permits reassignment; `const` does not permit rebinding. Both are block-scoped. Learnwell uses `const` for imports and stable references and `let` when a local value must change.

2. **Does this project use `var`?**  
   No `var` was identified in the inspected application source. The code uses modern block-scoped declarations.

3. **What is the difference between primitive and reference values?**  
   Strings, numbers, booleans, `null`, and `undefined` are primitive values. Objects and arrays are references. React state updates create a new object/array instead of mutating the old reference.

4. **What does strict equality do?**  
   `===` compares value and type without coercion. Role checks such as `role === 'ADMIN'` avoid surprising loose coercion.

5. **What is a callback?**  
   A function passed to another operation. Learnwell passes callbacks to `.map`, React event props, state setters, `useEffect`, and `setTimeout`.

## JavaScript ES6+

6. **What are arrow functions used for here?**  
   They provide concise callbacks and event handlers, such as `onChange={event => ...}` and list rendering callbacks. They also retain lexical `this`.

7. **What are ES modules?**  
   `import`/`export` divide functionality across files. The frontend imports reusable components/services; backend routes import controllers and models.

8. **How is destructuring used?**  
   `const { data } = await api.get(...)` extracts the response payload; `{ user, loading } = useAuth()` extracts context values.

9. **How is spread used?**  
   Object spread creates immutable state updates (`{ ...current, [field]: value }`) and array spread creates a new array. Rest syntax is not identified as a needed pattern in the application.

10. **Where are template literals useful?**  
    They create resource paths such as `/courses/${courseId}/learning` and messages with a dynamic course name in the confirmation UI.

## Asynchronous JavaScript

11. **What is a Promise?**  
    It represents a future result. Axios and Mongoose return Promises; they can fulfill with data or reject with an error.

12. **How does `async`/`await` work in the project?**  
    `async` makes a function return a Promise. `await` waits for that Promise inside the function and lets rejection be caught by `try/catch`.

13. **Does the frontend use Promise chains?**  
    Yes. Auth restoration uses `.then().catch().finally()`; some course loading paths also use Promise chains.

14. **How are rejected async backend requests handled?**  
    `express-async-handler` forwards controller rejections to Express’s error middleware so they become JSON error responses.

## React

15. **Why use React for Learnwell?**  
    The application has reusable, stateful views: catalog cards, course workspaces, dashboards, forms, and modals. React re-renders affected views when state changes.

16. **What is JSX?**  
    JavaScript syntax that describes React elements. Vite’s React plugin transforms JSX for the browser.

17. **What are props?**  
    Inputs passed from a parent component to a child. For example, a course card receives a course and callbacks; the modal receives title, busy state, and close behavior.

18. **What does `useState` do?**  
    It stores local component state and returns a setter. Learnwell uses it for form values, filters, loading flags, notices, and selected answers.

19. **What does `useEffect` do in this project?**  
    It synchronizes with external systems: fetches page data, restores auth from localStorage/API, subscribes to the course-data-changed window event, and cleans up listeners/timers.

20. **Why use Context API?**  
    Authentication identity and actions are needed across navigation/pages. `AuthProvider` avoids passing `user`, `login`, and `logout` through every intermediate component.

21. **What is conditional rendering?**  
    Rendering elements only when a condition is true. Examples include role-dependent navigation, the Admin invitation field, loading indicators, empty states, and course buttons.

## Node.js and Express

22. **What is Node.js?**  
    A JavaScript runtime used to run the API server and tests outside the browser.

23. **What does Express do?**  
    It creates the HTTP API, mounts route modules, executes middleware, and sends JSON/status responses.

24. **What is middleware?**  
    A function in the request pipeline that can inspect/change the request/response, continue, or stop with an error. JWT auth, role checks, CORS, JSON parsing, and error handling are middleware examples.

25. **What is the controller’s responsibility?**  
    It implements the endpoint workflow: validate the request, apply business rules, call models, and return a response. It should not be confused with route declarations.

26. **Why is `express.json` used?**  
    It parses JSON request bodies into `req.body`; Learnwell limits the body size to 1 MB.

27. **What does `node --watch` do?**  
    It restarts the backend process when files change during development. This uses native Node functionality rather than a separate watcher dependency.

## MongoDB and Mongoose

28. **Why MongoDB rather than PostgreSQL?**  
    MongoDB was required by the assignment and fits document-shaped course questions/options and attempt snapshots. PostgreSQL would be a valid alternative for stronger relational constraints/reporting, but is not used.

29. **What is Mongoose?**  
    An ODM that defines schemas/models, validates documents, manages references/indexes, and provides query APIs.

30. **What is an ObjectId?**  
    A BSON identifier used as MongoDB’s `_id` and as references between users, courses, lessons, quizzes, and attempts.

31. **How does the app prevent duplicate enrollment?**  
    It checks in business logic and enforces a unique compound index on `{ student, course }`. The index protects against concurrent requests.

32. **Why embed quiz questions?**  
    Questions/options belong to a quiz and are read/edited together. Embedded subdocuments simplify that relationship; progress/enrollment are separate because they are learner-specific records.

33. **Does MongoDB automatically cascade deletes through references?**  
    No. `deleteCourse` explicitly deletes related lessons, quizzes, enrollments, progress, and attempts. It is not currently wrapped in a transaction.

## REST APIs

34. **What does REST mean here?**  
    Resource-oriented HTTP endpoints such as `/courses`, `/lessons`, `/quizzes`, and `/enrollments`, using HTTP methods for operations.

35. **What is the difference between path and query parameters?**  
    A path parameter identifies a resource (`/courses/:courseId`); a query parameter filters a collection (`?search=...&category=...`).

36. **Why does lesson completion use PATCH?**  
    It changes a specific completion state rather than replacing an entire resource.

37. **What statuses should a client expect?**  
    Success commonly uses 200/201; invalid input 400; authentication 401; forbidden 403; not found 404; duplicate 409; unexpected failures 500.

## JWT and security

38. **How does JWT authentication work in Learnwell?**  
    After credentials are validated, backend signs a token with the user ID. Axios sends it as a bearer token; middleware verifies it and loads the current user.

39. **Where is the token stored?**  
    Browser `localStorage` key `lms-token`. This persists across reloads but is accessible to JavaScript, so XSS protection and a safer cookie design are production considerations.

40. **What is the difference between authentication and authorization?**  
    Authentication identifies the user; authorization checks whether that user has the role/enrollment needed for an action.

41. **How are passwords protected?**  
    bcryptjs hashes them before storage and compares a supplied login password with the stored hash. Plaintext is not stored.

42. **How are admin endpoints protected?**  
    Route middleware verifies JWT and checks the current database user role is `ADMIN`. The frontend route guard is not the security boundary.

## Architecture

43. **How does the frontend communicate with the backend?**  
    Axios sends asynchronous JSON HTTP requests to `/api` (proxied by Vite in development) and includes the bearer token when available.

44. **Why separate routes, controllers, models, and middleware?**  
    Each layer has one responsibility: route mapping, business workflow, persistence rules, and reusable request checks. It is easier to trace and test.

45. **Is this strict MVC?**  
    It is MVC-like/layered. There are no server-rendered views; React is the client, Express routes/controllers handle HTTP, and Mongoose models represent data.

46. **What happens when an API call fails?**  
    Backend error middleware returns a message/status; Axios rejects; `getErrorMessage` extracts the message; page state renders it through Notice or inline field feedback.

## Business logic

47. **How is student progress calculated?**  
    `round(completed lesson count / total lesson count × 100)`, or 0 if no lessons. Two of five is 40%.

48. **How is overall progress calculated?**  
    Rounded average of that student’s enrolled-course progress percentages.

49. **How does quiz scoring work?**  
    Server compares each submitted option index to the stored correct index; score is count correct; percent is `round(score / question count × 100)`.

50. **How does the app prevent a student from reading lessons without enrollment?**  
    Course-access middleware checks enrollment on the backend; a React page/link is not enough.

51. **Does the student see quiz correct answers before attempting?**  
    Quiz listing removes correct-answer indexes for students; backend scores against the stored quiz. Result feedback includes correct-answer review after submission.

52. **What happens when a course is deleted?**  
    Backend explicitly removes lessons, quizzes, enrollments, progress, certificates, and attempts associated with those quizzes, then deletes the course. The UI asks for confirmation first.

## Validation and tests

53. **Why validate on both frontend and backend?**  
    Frontend validation gives fast feedback; backend validation protects direct API calls and manipulated requests. Database indexes/schema constraints add a final persistence boundary.

54. **What prevents duplicate emails with case differences?**  
    Email is normalized to lowercase, queried with case-insensitive collation, and protected by a unique email index; duplicate-key races map to a friendly error.

55. **Why cap password size at 72 bytes?**  
    bcrypt has a 72-byte input limit. Rejecting larger input avoids silently hashing only a prefix and avoids two distinct long passwords becoming equivalent.

56. **How is an instructor invitation protected?**  
    It is compared server-side with the environment value using a timing-safe comparison; the configured value is not sent to React.

57. **What do the current backend tests prove?**  
    The latest recorded root run passed 43 backend and 5 frontend helper tests. Coverage includes validation, legacy scoring, timed-attempt state transitions, certificate eligibility/issuance/access, timer helpers, and PDF helper output. Model/controller/service tests use mocks or schema checks; they do not prove live MongoDB indexes or full route integration.

58. **Is there a frontend automated test suite?**  
    Node’s built-in test runner covers timer and PDF helpers; it does not mount React components or automate a browser. The frontend production build also passed.

## Project and scenario questions

59. **Why does a learner’s old password still work if it is weak by the new policy?**  
    Complexity applies at registration; login only checks the submitted value against the existing bcrypt hash.

60. **What if two users register the same email simultaneously?**  
    Both might pass the first existence check, but the unique database index allows only one insert. Duplicate-key error handling maps the loser to HTTP 409.

61. **What if two enrollment requests race?**  
    The unique `{student, course}` compound index prevents a second record even if both requests pass an application check.

62. **What if a quiz request submits too few answers?**  
    Scoring rejects a mismatch between question count and submitted answer count; no score is accepted from the client.

63. **What if a Student calls an admin API manually?**  
    The bearer token is verified, role middleware sees `STUDENT`, and the request is forbidden even if the user bypasses React navigation.

64. **What if the MongoDB operation fails during course cascade deletion?**  
    Because it is not transactional, some related deletes may already have succeeded. The error should be surfaced; transaction/job-based cleanup is a recommended improvement.

65. **What would you improve first for production?**  
    Add integration/browser tests, safe generic 5xx responses, rate limiting, secure token storage/revocation, transactional cascades, instructor ownership rules, and pagination/observability.

66. **When does a quiz timer begin, and what is authoritative?**  
    It begins only when the student starts the quiz. The server stores `startedAt` and `expiresAt`; the browser displays time from the server-provided expiry and clock offset.

67. **What happens if the student refreshes or closes the timed quiz?**  
    The active attempt and selected answers persist on the backend. Reopening resumes the same attempt and expiry; if it has expired, the backend finalizes it from the last saved answers when accessed.

68. **How is a completion certificate earned?**  
    The student must be enrolled, the course must not be empty, every lesson must be complete, and every quiz must have a passing attempt. Eligibility is backend-verified and separate from the existing progress percentage.

69. **Can a certificate be generated repeatedly or viewed by another student?**  
    No. A unique student/course index preserves one certificate, and retrieval filters by the authenticated student's ID. PDF download uses the stored snapshot and does not issue another record.
