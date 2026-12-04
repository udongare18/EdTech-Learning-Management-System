# 3. JavaScript Concepts Used

This guide uses examples from the actual application. The same concept appears in both browser JavaScript and Node.js, but browser-only APIs such as `localStorage` are not available in Node.

## Variables, types, and operators

### `const`, `let`, and `var`

- `const` declares a binding that cannot be reassigned. It is used for imports, constants, and references that are not reassigned.
- `let` is appropriate for local values that need reassignment; React state values themselves are updated through their setter functions.
- `var` is not used in the application source. Modern block-scoped declarations avoid its function-scoping and hoisting surprises.

Example from `RegisterPage` in [AuthPages.jsx](../../frontend/src/pages/AuthPages.jsx):

```js
const [busy, setBusy] = useState(false);
const validationErrors = getRegistrationErrors(values);
```

`const` binds the state pair and computed errors. React returns a setter for the value; the variable binding itself is not reassigned.

### Primitive and reference values

- Primitives include strings (`email`), numbers (`score`, `order`), booleans (`published`, `busy`), `undefined`, and `null`.
- Reference values include objects (`values`, API responses), arrays (`courses`, quiz options), functions, and React elements.

The distinction matters because object/array values are references. A React update should create a new state object/array rather than mutate the existing one.

### Operators and conditions

Actual patterns include:

- `===` and `!==` for strict comparisons, such as role and validation checks.
- `&&` for conditional UI rendering.
- `||` for fallback values, such as a default API base URL or error text.
- `!` for negation (`!busy`).
- `? :` for conditional choices, such as choosing the next route based on role.
- `...` spread for immutable updates.
- `??` distinguishes a missing (`null`/`undefined`) value from other falsy values when choosing a fallback.

Example from the route redirect in [App.jsx](../../frontend/src/App.jsx#L10-L15):

```jsx
if (loading) return <Loading label="Preparing your learning space…" />;
return <Navigate to={user ? (user.role === 'ADMIN' ? '/admin' : '/dashboard') : '/courses'} replace />;
```

The first condition handles pending session restoration. The nested conditional selects the role-appropriate destination; a signed-out visitor goes to the catalog.

## Functions, callbacks, and modules

### Function declarations and arrow functions

The project uses named functions for page/controller operations and arrow functions for short callbacks and handlers. A function packages behavior; an arrow function also captures lexical `this`, though React handlers generally do not rely on `this`.

Example from [AuthContext.jsx](../../frontend/src/context/AuthContext.jsx#L7-L43):

```js
async function login(credentials) {
  const { data } = await api.post('/auth/login', credentials);
  localStorage.setItem('lms-token', data.token);
  setUser(data.user);
  return data.user;
}
```

The named async function communicates its purpose. It waits for the response, persists the token, updates shared identity state, and returns the user.

Line by line:

1. `async function login(credentials)` defines a named asynchronous operation with a credentials object parameter.
2. `const { data } = await api.post(...)` sends HTTP JSON and waits for the Promise, then extracts `data`.
3. `localStorage.setItem(...)` stores the returned token in the browser.
4. `setUser(...)` updates React context; consumers re-render with the new identity.
5. `return data.user` gives the caller the identity so it can route to the correct dashboard.

Callbacks are functions passed to another API: `useEffect(() => { ... })`, `.map(...)`, event handlers such as `onClick={...}`, and Promise `.then(...)` in session restoration.

### ES modules

`import` shares code between files and `export` makes selected functions/components available. For example, `AuthPages.jsx` imports `getRegistrationErrors`, while the service exports it. This keeps validation rules reusable and separates UI from policy.

## Objects, arrays, destructuring, and spread

Objects model request bodies, records, and form state; arrays model course lists, questions, options, and requirements.

Destructuring reads named values:

```js
const { data } = await api.get('/dashboard/admin');
```

Spread builds a new value:

```js
setValues(current => ({ ...current, [field]: value }));
```

The spread copies existing fields and the computed property overwrites one field. Returning a new object allows React to detect state change. Backend handlers similarly destructure request fields but only persist allowed properties.

Line by line:

1. `current => ...` is a callback passed to React’s state setter; it receives the latest value, avoiding a stale-state update.
2. `{ ...current, ... }` copies existing object properties.
3. `[field]: value` is a computed property name, updating the selected field without mutating the old object.

Actual array method use:

| Method | Actual use |
|---|---|
| `map` | Render course cards/options/results and build quiz answer arrays; [CoursePages.jsx](../../frontend/src/pages/CoursePages.jsx#L57), [StudentPages.jsx](../../frontend/src/pages/StudentPages.jsx#L176). |
| `filter` | Filter student course groups and remove editor items; [StudentPages.jsx](../../frontend/src/pages/StudentPages.jsx#L69). |
| `some` | Determine whether a course is already enrolled; [CoursePages.jsx](../../frontend/src/pages/CoursePages.jsx#L78). |
| `includes` | Detect learning path in the layout title and categorize server messages; [Layout.jsx](../../frontend/src/components/Layout.jsx#L26), [AuthPages.jsx](../../frontend/src/pages/AuthPages.jsx#L81-L87). |
| `reduce` | Count correct quiz feedback and compute percentages/overall course average; [quizScoring.js](../../backend/utils/quizScoring.js#L3-L19), [dashboardController.js](../../backend/controllers/dashboardController.js#L10-L46). |
| `every` | Validate required course fields and quiz options; [courseController.js](../../backend/controllers/courseController.js) and [Quiz.js](../../backend/models/Quiz.js). |
| `sort` | Order lessons, course/category results, and recent dashboard records. |
| `find` | Mongoose `Model.find(...)` is widely used for database queries; no reliance on JavaScript `Array.prototype.find` is needed for the described main flows. |

`map` transforms each element, `filter` selects matching elements, `some` answers whether any item matches, `includes` checks membership/substring, and `reduce` combines values into one result. These are useful because pages render lists and dashboards summarize records.

Example scoring reduction from [quizScoring.js](../../backend/utils/quizScoring.js#L3-L19):

```js
score = feedback.reduce((n, answer) => n + Number(answer.isCorrect), 0);
```

`reduce` starts with `0`; for each feedback item, the arrow callback converts its boolean correctness to `1` or `0` and adds it to the running total. Four correct feedback values produce score `4`.

The test files also use `for...of` loops to check several input examples against the same assertion. This avoids repeating identical test code for each invalid name/email/password.

## Template literals and string handling

Template literals use backticks for interpolation:

```js
`/courses/${courseId}/learning`
```

They are used to construct route/API paths, accessible IDs, and dynamic messages such as the course deletion confirmation. This is clearer than repeated string concatenation.

## Optional chaining and nullish coalescing

- `user?.role` reads the role only if `user` is not `null`/`undefined`; it avoids a property-access exception during initial loading.
- `course.instructor?.name` tolerates an absent optional instructor value.
- `count ?? 0` uses zero only when the count is nullish (`null`/`undefined`), unlike `||`, which also replaces valid falsy values such as `0`.
- Quiz selection uses optional access plus `?? -1` so an unselected answer has an explicit sentinel.

Verified examples: [CoursePages.jsx](../../frontend/src/pages/CoursePages.jsx#L41-L128), [StudentPages.jsx](../../frontend/src/pages/StudentPages.jsx#L272-L314).

## Promises, `async`/`await`, and errors

Axios and Mongoose return Promises. `async` marks a function as Promise-returning; `await` pauses that function until the Promise settles without blocking the entire Node event loop.

Frontend pattern:

```js
try {
  const { data } = await api.get('/courses');
  setCourses(data.courses);
} catch (error) {
  setError(getErrorMessage(error));
}
```

This separates successful state updates from failed requests and shows a meaningful error instead of silently pretending the request succeeded. Backend controllers are wrapped with `express-async-handler` to forward rejected Promises to centralized error middleware. See [backend errors](05-Backend-Implementation.md#centralized-errors).

## JSON, HTTP, and “AJAX”

Axios sends/receives JSON over HTTP. The browser does not directly query MongoDB. A request such as `POST /api/enrollments/:courseId` contains a JSON body and receives a JSON response; this is asynchronous browser-server communication historically called AJAX. JSON is a transport representation, not a JavaScript object until parsed by the HTTP client.

## React events, DOM, BOM, and storage

- React event props such as `onSubmit`, `onChange`, `onBlur`, and `onClick` run component logic in response to user actions.
- React renders the DOM from state; components generally do not modify page nodes manually.
- `window` and `document` are browser BOM/DOM interfaces used where needed: the admin page listens to a custom window event after course deletion; the reusable modal manages focus and keyboard events.
- `localStorage` stores `lms-token` across browser reloads; it is browser-only and is cleared by logout. This is convenient but has security tradeoffs discussed in [security](08-Authentication-and-Security.md).
- The app does not use `sessionStorage`.

## Timed quiz and certificate concepts

The timed quiz combines `useState` for selected answers and countdown state, `useEffect` to resume/persist an attempt and synchronize a one-second interval, and `useRef` as a submission lock that does not trigger a render. `clearInterval` runs during cleanup. Remaining time is recalculated from the server-provided expiry plus a measured server/client clock offset rather than decrementing a counter, so a refresh does not reset the deadline. The pure calculations live in [quizTimer.js](../../frontend/src/services/quizTimer.js).

Certificate PDF generation uses a dynamic `import()` for jsPDF, so the PDF library is loaded only when a student downloads a certificate. The helper formats the stored student/course snapshot and creates a landscape A4 document in [certificatePdf.js](../../frontend/src/services/certificatePdf.js).

## Assessment quick questions

| Question | Short answer |
|---|---|
| Why prefer `const`/`let` over `var`? | They are block-scoped and make reassignment intent explicit; application source uses modern declarations. |
| What does `await` do? | It waits for a Promise inside an async function and resumes with its fulfilled value or throws its rejection. |
| Why spread state before updating? | It creates a new object/array identity so React can detect the update without mutating previous state. |
| Is `localStorage` available in Node? | No; it is a browser API. Node code reads server configuration from `process.env`. |
| Does JSX execute as HTML? | No. Vite’s React plugin transforms JSX into JavaScript calls that React uses to create elements. |

For project-specific code walkthrough questions, see [technical Q&A](13-Technical-Assessment-QA.md).
