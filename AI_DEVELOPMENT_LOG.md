# AI Development Log

**Project:** AI-Powered Smart Support & Issue Tracking Platform

## 1. How I Used AI During Development

I used Antigravity as my main AI coding assistant while developing this project. It helped me with the initial project setup, generating Angular components, implementing backend APIs, connecting the database, and developing different application features.

I also used ChatGPT whenever I needed help understanding code, fixing errors, checking implementation decisions, and testing different functionalities.

Some of the main prompts and instructions I used during development were:

- Create an Angular application for managing support tickets with a dashboard and ticket management features.
- Implement Angular Signals to manage ticket data and keep the dashboard and ticket list updated.
- Develop REST APIs using Node.js and Express for creating, updating, deleting, and retrieving tickets.
- Connect the backend with PostgreSQL for storing tickets, comments, and activity records.
- Implement an AI feature that can analyse support tickets and suggest possible solutions.
- Add search, filtering, sorting, comments, and activity tracking functionalities.

I gave additional instructions whenever I needed to improve or correct a particular feature.

## 2. Features Developed with AI Assistance

I used Antigravity to help develop the major parts of the application. Some of the important features implemented with its assistance were:

- Dashboard displaying ticket statistics and graphical summaries.
- Ticket creation, editing, viewing, and deletion.
- Search, filtering, and sorting options.
- Assignment of tickets to team members.
- Status and priority management.
- Comments and activity timeline.
- AI-powered solution recommendations.
- Backend REST APIs and PostgreSQL integration.

I reviewed the generated code and made corrections whenever something did not work as expected.

## 3. Issues Found and Corrections Made

During development and testing, I came across a few issues that needed attention.

- Some frontend unit tests were using Jasmine-specific mocking methods, which were not compatible with the Vitest setup. I updated them to use Vitest.
- The application test required router configuration, so I added the required router provider.
- The production build initially showed errors related to dynamic routes during prerendering. I updated the server route configuration to use server rendering for ticket detail and edit pages.
- The Angular production build also reported component style budget errors. I adjusted the configured style budgets so the existing styles could compile.
- The SSR application initially showed a host access restriction. I corrected the localhost configuration and verified that the dashboard loaded.
- The Gemini API key was not configured, so I verified that the application could still provide AI solution recommendations through its rule-based fallback.

After making these corrections, I ran the builds and tests again.

## 4. Testing and Validation

I tested the application manually as well as through automated tests.

**Frontend testing**
- Ran the Angular unit tests.
- Successfully passed 14 tests across two test files.

**Backend testing**
- Executed the API integration test script.
- Successfully passed all 12 API integration tests.

**Manual testing**

I tested the following functionalities:

- Creating, editing, and deleting tickets.
- Searching using ticket titles and ticket IDs.
- Filtering by status, priority, category, assignee, and date range.
- Sorting tickets using different options.
- Adding comments.
- Changing ticket status and assigning tickets to different team members.
- Checking whether activity updates appeared in the timeline.
- Testing the AI solution recommendation feature.

I also verified that dashboard statistics changed when ticket information was updated.

**Build and SSR testing**
- Backend production build completed successfully.
- Angular production build completed successfully.
- Started the SSR server and verified that the dashboard loaded correctly.

## 5. AI Suggestions and Decisions

During development, I considered different approaches for implementing certain features.

- **NgRx:** I used Angular Signals instead because they were sufficient for managing the application's state without adding unnecessary complexity.
- **External chart libraries:** I continued with custom SVG charts instead of introducing another charting dependency.
- **In-memory storage:** I used PostgreSQL so that application data could be stored persistently.
- **Component-level filter state:** I used centralized state management to keep filter values available while navigating between pages.

These decisions helped keep the implementation manageable and aligned with the assessment requirements.

## 6. Lighthouse Performance Testing

After completing the main implementation, I ran a Lighthouse audit using the mobile configuration.

| Category | Score |
|---|---:|
| Performance | 99 |
| Accessibility | 82 |
| Best Practices | 100 |
| SEO | 83 |

The report identified a few colour-contrast and link-accessibility improvements. I kept these as possible future improvements rather than making unnecessary last-minute changes to the working application.

## 7. My Overall Experience

Working on this project helped me understand how different parts of an Angular application work together, especially Angular Signals, services, routing, API integration, and database connectivity.

Using Antigravity and ChatGPT made development faster, but I also learned that AI-generated code needs to be checked properly. I had to run the application, identify errors, test features, and make corrections before considering the implementation complete.

Overall, this project gave me practical experience with AI-assisted development, debugging, testing, and building a full-stack application.