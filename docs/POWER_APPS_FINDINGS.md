# Power Apps findings: "Start with a plan"

One exploratory run in a Power Apps developer environment, to see what a
business owner gets from a plain-language description. Everything below is what
the **generated plan and app did by default** in that run. It is not a statement
about what Power Apps can be configured to do. Security roles, column security
and the approval flow were not opened or configured.

## Input

> Our fintech support team handles customer refund requests in spreadsheets and
> email. Analysts should be able to approve or reject small refunds themselves,
> but anything over $500 needs sign-off from a second person who is an approver.
> Managers and compliance need to see who did what and when, and customer
> contact details should be hidden from people who do not need them.

## What happened

1. **Requirements Agent** produced four roles (refund analyst, refund approver,
   manager, compliance officer) with user stories, including the $500 rule and
   second-person sign-off.
   ![Plan requirements](screenshots/power-apps/01-plan-requirements.png)
2. **Process Agent** produced two processes: "Review and Decide Refund Requests"
   and "Monitor and Govern Refund Controls".
3. **Data Agent** proposed Dataverse tables: Refund Request, Refund Action,
   Refund Reason, User, User Role.
4. **Solution Agent** proposed a model-driven app ("Refund operations"), a Power
   Automate flow ("Refund approval routing"), a report and several AI agents.
   Each is created separately from the plan.
   ![Plan technology](screenshots/power-apps/02-plan-technology.png)
5. Each step waits for "Looks good" or "Edit". The plan is saved into a
   solution, then objects are created one at a time.

Time from prompt to an editable app: roughly five minutes.

## What the generated app did by default

Observed in the app designer preview, before any manual configuration:

- A list view and an edit form for each table, with New, Save and Delete.
  ![Generated list](screenshots/power-apps/03-generated-app-list.png)
- Customer email was shown in clear text in the list and on the form.
  ![Generated form](screenshots/power-apps/04-generated-app-form.png)
- The $500 threshold and second-person sign-off appeared as plan text and user
  stories. The app itself showed a general edit form; the approval flow is a
  separate object that had not been created yet.
- The "User roles" pane listed approver and compliance stories under the
  analyst role.
- Refund amounts rendered with a ₹ symbol although the description said $.

## What we took from it for this platform

| Observation | Decision here |
|---|---|
| A business owner starts from a short description of roles, rules and data | Every app starts from `src/apps/<app>/brief.md` in the same shape |
| Rules lived in plan text by default | Rules are code in the app's `service.ts`, each covered by a test |
| Free-form edit form with Save and Delete by default | Records change only through named actions with a required note |
| Email in clear by default | Sensitive fields are masked on the server; reveal is role-gated and logged |
| Approval is a separate flow to build | Two-person approval is a platform helper every app can call |
