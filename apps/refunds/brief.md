# Refunds: app brief

**Business problem.** The support team handles customer refund requests. Small
refunds should be decided quickly by an analyst; larger ones need a second
person. Compliance must see who did what and when, and customer contact details
are hidden unless someone has a need to see them.

**Roles.** analyst, approver, admin.

**Rules.**
1. Every decision needs a note.
2. A refund of $500 or less can be approved or rejected by one analyst or approver.
3. Over $500, approval can only be proposed. It then needs a second approver who
   has the approver role and is not the person who proposed it.
4. Admin can read everything and the audit log but cannot decide refunds.
5. Customer email is masked. Approver and admin can reveal it; each reveal is logged.

**Data.** Refund: customer name, email, order id, purchase date, amount, reason, status.
Statuses: pending, pending second approval, approved, rejected.
