# 4. Frontend Implementation

## Entry point and React tree

[index.html](../../frontend/index.html) contains the HTML document/root node. [main.jsx](../../frontend/src/main.jsx#L1-L14) mounts the app using React’s root API and wraps it with `React.StrictMode`, `BrowserRouter`, and `AuthProvider`. This makes route navigation and authentication state available to descendants.

The application tree is approximately:

```text
BrowserRouter
└── AuthProvider
    └── App routes
        └── Layout (shared shell)
            ├── Public pages
            ├── Protected student pages
            └── Protected admin pages
```

React components return JSX, a JavaScript syntax for describing UI. Props carry inputs/actions from a parent into reusable components; state is local data that causes React to render again when updated.

## Routes and authorization-aware rendering

[App.jsx](../../frontend/src/App.jsx#L1-L38) declares routes:

| Route | Frontend flow |
|---|---|
| `/` | Waits for auth restoration, then redirects admin → `/admin`, student → `/dashboard`, visitor → `/courses`. |
| `/login`, `/register` | Public authentication forms. |
| `/courses`, `/courses/:courseId` | Public catalog and course detail/enrollment. |
| `/dashboard`, `/my-courses`, `/quizzes/:quizId/result` | Student-only routes. |
| `/courses/:courseId/learning` | Requires authentication; page branches on role for admin management vs learner access. |
| `/admin`, `/admin/courses` | Admin-only routes. |

[ProtectedRoute.jsx](../../frontend/src/components/ProtectedRoute.jsx#L1-L12) waits for auth loading, redirects signed-out visitors to login, and sends role mismatches to the correct dashboard. This is a user-experience guard only; backend middleware remains the actual authorization control.

## Authentication context and API service

[AuthContext.jsx](../../frontend/src/context/AuthContext.jsx#L1-L43) holds `user` and `loading` state. On mount, `useEffect` checks for the saved token and calls `/auth/me`; `login` and `register` call their endpoints and set the returned token/user; `logout` clears local storage and identity state. `useMemo` provides a stable context value until relevant state changes.

[api.js](../../frontend/src/services/api.js#L1-L14) creates one Axios client using `VITE_API_URL` or `/api`. A request interceptor reads `lms-token` and sets a bearer `Authorization` header. `getErrorMessage` selects the backend message, then the transport error message, then a fallback.

## Shared design components

- [Layout.jsx](../../frontend/src/components/Layout.jsx): application shell, role-specific sidebar links, profile and logout, top bar, mobile navigation.
- [Modal.jsx](../../frontend/src/components/Modal.jsx): dialog semantics, initial focus, focus trap, Escape/backdrop close, focus restoration; busy dialogs prevent dismissal.
- [Notice.jsx](../../frontend/src/components/Notice.jsx): success/error status messages.
- [Loading.jsx](../../frontend/src/components/Loading.jsx): spinner and loading label.
- [EmptyState.jsx](../../frontend/src/components/EmptyState.jsx): no-data state and optional action.
- [Icon.jsx](../../frontend/src/components/Icon.jsx): inline SVG icon set hidden from assistive technology where decorative.

Reusable UI avoids duplicating behavior and gives consistent layout and feedback. Props are used to customize labels, actions, tone, and children.

## Page-level workflows

- [AuthPages.jsx](../../frontend/src/pages/AuthPages.jsx): login/register, controlled registration state, field errors, role-dependent invitation field, password checklist and visibility toggles.
- [CoursePages.jsx](../../frontend/src/pages/CoursePages.jsx): catalog filtering/search, course detail, enrollment status/action, reusable course cards.
- [StudentPages.jsx](../../frontend/src/pages/StudentPages.jsx): student overview, certificate section/preview, course filters, learning workspace, lesson completion, admin lesson/quiz editing within a course, timed/untimed quiz attempts, and result review.
- [AdminPage.jsx](../../frontend/src/pages/AdminPage.jsx): loads `/dashboard/admin`; shows actual returned counts and latest courses. It listens for `learnwell:course-data-changed` to refresh after deletion.
- [AdminCoursesPage.jsx](../../frontend/src/pages/AdminCoursesPage.jsx): admin search/category/publication filters, create/edit modal, cards, and custom delete confirmation.

Page workflows usually keep form/filter/loading/error state with `useState`, fetch data in `useEffect`, and navigate using `useNavigate`. Course loading callbacks use `useCallback` where the function is an effect dependency.

## Forms and validation UX

Registration is controlled by React state. On blur, fields become touched; on submit, all fields are checked; changed field values clear prior server errors. Errors appear near the input, invalid fields expose `aria-invalid` and `aria-describedby`, and submission is blocked locally if invalid. The API still validates independently.

Login uses email/password inputs and browser required/email attributes; it intentionally does not enforce the new-registration password complexity policy so existing users remain compatible.

The application uses native HTML forms and event handlers rather than a form library. It does not show browser `alert()` for routine application feedback.

Timed quizzes show an introduction before starting. The workspace resumes an existing server-side attempt, derives the displayed `MM:SS` time from the server expiry plus server clock offset, and saves each selection through the shared Axios client. The interval is cleared on unmount; automatic submission uses a ref lock and retries network/time-boundary failures. `quizTimer.js` contains pure countdown calculations covered by Node tests.

The student dashboard requests `/certificates/me`, which also prompts the backend to evaluate eligible enrolled courses. Earned records can be previewed in a Learnwell-branded modal or downloaded as A4 landscape PDFs through the lazily loaded jsPDF helper at [certificatePdf.js](../../frontend/src/services/certificatePdf.js). PDF download does not create or update a certificate record.

## Loading, error, and empty states

Data pages render a loading indicator until a request finishes. Errors use the common API message extractor and Notice UI. Empty result sets use a reusable state component with a useful action where appropriate. This prevents a blank page from being mistaken for a successful empty response.

## Responsive design and accessibility

[styles.css](../../frontend/src/styles.css) owns the Learnwell palette, spacing, typography, cards, buttons, forms, and breakpoints. CSS adapts at 1100px, 780px, and 600px; a mobile sidebar opens as a slide-in panel. The stylesheet respects reduced-motion preferences.

The modal implements focus management and keyboard dismissal/trapping. Labels, required indicators, inline errors, accessible names for icon-only buttons, fieldsets for quiz questions, and status roles improve usability. This is not a substitute for a formal screen-reader or accessibility audit.

## Flow example: marking a lesson complete

1. Student opens a course learning workspace.
2. `StudentPages.jsx` loads the authorized course, ordered lessons, quizzes, and learner progress.
3. Clicking the completion action triggers an event handler and `PATCH /lessons/:lessonId/complete`.
4. Axios attaches the JWT; Express verifies the student and course enrollment.
5. The backend updates progress idempotently; the page refreshes/updates progress display.

See [student workflows](09-Admin-and-Student-Workflows.md) and [business logic](10-Business-Logic-and-Validations.md) for server-side details.
