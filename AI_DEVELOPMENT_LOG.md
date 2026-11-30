# AI Development Log
**Project:** AI-Powered Smart Support & Issue Tracking Platform

## 1. AI Tools Used

During this project, I mainly used:
- **Antigravity:** To plan and build the application using an AI coding agent.
- **ChatGPT:** To understand requirements, improve implementation, debug issues and validate the completed features.

## 2. Prompts and Instructions Used

The following are the main prompts and instructions from my development process. Some wording has been cleaned up for readability while retaining the original intent.

### Prompt 1 – Understanding and Planning the Project

"I have only a few hours to complete this assessment. I want to use Antigravity to plan and build the complete project. Go through the task document properly and make sure we cover all the requirements. I also need to maintain the prompts and development details because I have to submit an AI development report to my trainer."

### Prompt 2 – Building the Complete Application

"I need you to build an AI-powered Smart Support and Issue Tracking Platform using Angular 22 for the frontend, Node.js and Express for the backend, and PostgreSQL for the database. Follow the requirements in the assessment document and make sure the frontend and backend are properly connected."

### Prompt 3 – UI and Styling

"Don't make the UI plain or too simple. I want an attractive, professional-looking application with proper styling. Use SCSS and make sure the dashboard, ticket list, forms and ticket details have a consistent design."

### Prompt 4 – Angular Signals and State Management

"Make sure you implement the TicketStore properly using Angular Signals. Keep writable signals private and expose readonly signals. Use computed signals for dashboard statistics and filtering. All ticket operations should go through the store, and changes should reflect across the application without refreshing the page."

### Prompt 5 – Ticket Management and Backend

"Implement all the ticket functionalities mentioned in the task, including creating, editing, deleting, assigning tickets, changing status and priority, comments and activity history. Connect these features to the backend APIs and PostgreSQL database."

### Prompt 6 – AI Feature

"Add an AI-powered feature that can suggest possible solutions for a support ticket. Use a dedicated service and make sure loading, error and response states are handled properly. It should also work with a fallback if the Gemini API key is not available."

### Prompt 7 – Review and Testing

"Go through the complete application and check whether all the requirements from the assessment are implemented. Test the important functionalities, identify any bugs and fix them. Don't just assume the generated code is correct."

## 3. Development and Corrections

During development, I used Antigravity to generate the initial application structure and implement major features. I then used ChatGPT to understand the generated code, troubleshoot errors and verify the implementation.

Some of the corrections made during development included:
- Correcting frontend test configuration and test failures.
- Fixing Angular SSR configuration.
- Adjusting production build configuration.
- Testing ticket updates and ensuring dashboard statistics changed correctly.
- Verifying that comments and assignment/status changes appeared in the activity timeline.

## 4. Testing Performed

I tested the application manually as well as through automated tests.

| Testing Area | Result |
|---|---|
| Frontend unit tests | 14 tests passed |
| Backend API integration | 12 tests passed |
| Ticket CRUD operations | Tested |
| Search, filters and sorting | Tested |
| Comments and activity timeline | Tested |
| AI solution recommendation | Tested using fallback |
| PostgreSQL connection | Verified |
| Frontend production build | Successful |
| Backend production build | Successful |
| Angular SSR | Verified locally |

## 5. Performance Testing

I performed a Lighthouse audit on the dashboard.

| Category | Score |
|---|---:|
| Performance | 99 |
| Accessibility | 82 |
| Best Practices | 100 |
| SEO | 83 |

The audit identified some accessibility improvements, mainly related to colour contrast and link names.

## 6. Final Reflection

Using AI tools helped me complete the project faster and understand how different parts of the application work together. However, I also learned that generated code needs to be checked and tested properly.

I manually tested the important features, corrected issues found during development and verified the builds and API operations.

The Gemini API key was not configured during final testing, so the AI solution feature was validated using its rule-based fallback. Improving accessibility and expanding automated test coverage are areas for future improvement.