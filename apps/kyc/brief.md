# KYC review: app brief

**Business problem.** Compliance analysts review customer identity (KYC) cases.
Low and medium risk cases should be decided quickly by one analyst; high risk
cases need a second person. Compliance must see who did what and when, and the
customer's government ID number and date of birth are hidden unless someone has
a need to see them.

**Roles.** analyst, approver, admin.

**Rules.**
1. Every decision, and every request for more documents, needs a note.
2. A low or medium risk case can be approved or rejected by one analyst.
3. A high risk case cannot be approved or rejected by one person. An analyst can
   only propose approval. It then needs a second approval from someone who has
   the approver role and is not the person who proposed it.
4. Rejecting a pending proposal is also the approver's decision (approver role,
   not the proposer).
5. An analyst can ask the customer for more documents. The case becomes
   `needs_info` and can still be decided afterwards.
6. Government ID number and date of birth are masked. Only an approver can
   reveal them; each reveal is logged.
7. Admin can read cases and the audit log but cannot decide cases, ask for
   documents or reveal masked fields.

**Data.** KYC case: customer name, government ID number (sensitive), date of
birth (sensitive), country, risk level (low, medium, high), status.
Statuses: pending, needs info, pending second approval, approved, rejected.

**Assumptions** (the request did not say; change here first, then code and tests).
- Approvers also hold the analyst permissions, as in Refunds. The proposer of a
  high risk case can therefore be an approver, but never the one who decides it.
- A high risk case has no single-person rejection: it is rejected by an approver
  after an analyst proposes it.
- More documents can only be requested while a case is `pending`. There is no
  "documents received" step; a `needs_info` case is decided directly.
