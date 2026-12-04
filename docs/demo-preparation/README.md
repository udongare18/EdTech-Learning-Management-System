# Learnwell Demo Preparation

This study pack documents the current Learnwell LMS implementation for a project walkthrough and technical assessment. It is based on inspected source files and recorded test/build results; it intentionally calls out unverified and incomplete behavior.

## Suggested study order

1. [Project overview and intro script](01-Project-Overview.md)
2. [Technology stack and architecture](02-Technology-Stack-and-Architecture.md)
3. [JavaScript concepts used](03-JavaScript-Concepts-Used.md)
4. [Frontend implementation](04-Frontend-Implementation.md)
5. [Backend implementation](05-Backend-Implementation.md)
6. [MongoDB database design](06-MongoDB-Database-Design.md)
7. [REST API reference](07-API-Documentation.md)
8. [Authentication and security](08-Authentication-and-Security.md)
9. [Admin and student workflows](09-Admin-and-Student-Workflows.md)
10. [Business logic and validations](10-Business-Logic-and-Validations.md)
11. [Testing and test cases](11-Testing-and-Test-Cases.md)
12. [Live demo script](12-Live-Demo-Script.md)
13. [Technical assessment Q&A](13-Technical-Assessment-QA.md)
14. [Challenges and future enhancements](14-Challenges-and-Future-Enhancements.md)
15. [Quick revision cheat sheet](15-Quick-Revision-Cheat-Sheet.md)

## Assessment-preparation references

- [Complete functionality inventory](Complete-Functionality-Inventory.md) — implemented/partial/not implemented status for requested features.
- [Functionality-wise code explanation](Functionality-Wise-Code-Explanation.md) — backend/frontend architecture, workflow traces, and JavaScript/React map.
- [Advanced timed quiz explanation](Advanced-Quiz-Timer-Explanation.md) — timer lifecycle, persistence, atomic finalization, edge cases and tests.
- [Certificate implementation explanation](Certificate-Implementation-Explanation.md) — eligibility, service, model, ownership, dashboard and PDF behavior.
- [Functionality-to-code quick reference](Functionality-to-Code-Quick-Reference.md) — searchable feature/file/function/API/model table.
- [Complete live demo script](Complete-Live-Demo-Speaking-Script.md) — five-minute, fifteen-minute and technical versions.
- [150 assessment questions and answers](Technical-Assessment-150-Questions.md) — first-person answers grounded in this codebase.

## Fastest preparation

- Read [01](01-Project-Overview.md), [02](02-Technology-Stack-and-Architecture.md), [06](06-MongoDB-Database-Design.md), and [10](10-Business-Logic-and-Validations.md).
- Practice the [five- or fifteen-minute demo](Complete-Live-Demo-Speaking-Script.md); use the [original 18–20 minute outline](12-Live-Demo-Script.md) as a secondary guide.
- Review the [150-question bank](Technical-Assessment-150-Questions.md), [quick code reference](Functionality-to-Code-Quick-Reference.md), and [cheat sheet](15-Quick-Revision-Cheat-Sheet.md).

## Source of truth and safety note

These documents are descriptive; they do not change app behavior. They were checked against the source in this workspace and current `npm test`/`npm run build` results. Source/controller/test remains authoritative if code changes later. Never publish `backend/.env`, real JWTs, passwords, invitation codes, or real learner data.
