# Task_Cash Architecture

## Product Boundary

Task_Cash manages family task rewards from task creation to monthly payment. The first release focuses on one guardian-owned family, multiple dependents, task submission, guardian approval, monthly statements and payment records.

## Critical Model Validation

The database model is designed around immutable financial history:

- `User`: authentication identity and RBAC role (`ADMIN` or `CHILD`).
- `Family`: tenant boundary. Every sensitive query is scoped by `familyId`.
- `ChildProfile`: dependent profile, optionally linked to a login-capable `User`.
- `Task`: reusable task template with value, category, recurrence, difficulty and approval rules.
- `TaskAssignment`: scheduled task for a dependent and its workflow status.
- `TaskCompletion`: submission payload with note and optional proof photo URL.
- `RewardTransaction`: append-only financial ledger for earned rewards, adjustments and reversals.
- `MonthlyStatement`: frozen monthly total per dependent, with status `OPEN`, `CLOSED` or `PAID`.
- `PaymentRecord`: payment event with amount, date and responsible guardian.
- `AuditLog`: records approvals, rejections, edits, closings, reopenings and payments.

Important data rules:

- Approved rewards create ledger entries; rejected tasks create no reward.
- Closing a month freezes the statement total from approved ledger rows.
- Payments do not mutate approved tasks; they attach a payment record to the frozen statement.
- Soft delete is used for tasks and users where historical data must remain intact.

## Business Rule Validation

- A dependent cannot approve their own task because approval endpoints require `ADMIN`.
- Cross-family access is blocked by checking `familyId` on every family-owned entity.
- Rejected tasks require a reason and do not create `RewardTransaction`.
- Approved assignments cannot be edited directly; changes must create audit entries.
- Reopening a statement requires `confirm=true` and records an audit event.
- Marking a statement as paid requires status `CLOSED` and creates `PaymentRecord`.
- Every financial action writes an `AuditLog` row.

## Screen Flow Validation

Guardian flow:

1. Register or login.
2. Create or review family settings.
3. Add dependents and optional login credentials.
4. Create tasks and assign them to dependents.
5. Review submitted tasks in approval queue.
6. Approve, reject or adjust reward.
7. Review wallet/statement totals.
8. Close month and mark payment as paid.

Dependent flow:

1. Login.
2. See assigned tasks, balance, streak and goal progress.
3. Submit task completion with note/proof.
4. Track approved, pending and rejected rewards.
5. Review badges and monthly history.

## Endpoint Validation

Authentication:

- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/refresh`
- `POST /auth/logout`
- `POST /auth/forgot-password`
- `POST /auth/reset-password`
- `GET /auth/me`

Family and dependents:

- `GET /families/current`
- `PATCH /families/current`
- `GET /families/children`
- `POST /families/children`
- `PATCH /families/children/:id`

Tasks and approvals:

- `GET /tasks`
- `POST /tasks`
- `PATCH /tasks/:id`
- `DELETE /tasks/:id`
- `POST /tasks/assignments/:assignmentId/submit`
- `GET /tasks/approvals/pending`
- `POST /tasks/approvals/:assignmentId/approve`
- `POST /tasks/approvals/:assignmentId/reject`

Rewards and statements:

- `GET /rewards/wallet`
- `GET /statements`
- `POST /statements/:childId/close`
- `POST /statements/:statementId/reopen`
- `POST /statements/:statementId/mark-paid`

Dashboards:

- `GET /dashboard/guardian`
- `GET /dashboard/child`

## Permission Matrix

| Resource | Guardian/Admin | Dependent |
| --- | --- | --- |
| Family settings | Read/write own family | Read own family summary |
| Dependents | Create/read/update | Read own profile |
| Tasks | Create/read/update/soft-delete | Read assigned tasks |
| Submit completion | No | Own assignments only |
| Approve/reject | Own family only | No |
| Wallet | All dependents in family | Own wallet only |
| Close/reopen/pay month | Own family only | No |
| Audit logs | Own family only | No |

## Security Choices

- Passwords are hashed with bcrypt.
- Refresh tokens are hashed before storage.
- Access and refresh JWTs use separate secrets and TTLs.
- Validation is enforced with `class-validator` in the API and Zod in the web app.
- `helmet`, CORS allow-list and Nest throttling are enabled.
- The API returns generic password recovery responses to avoid account enumeration.
