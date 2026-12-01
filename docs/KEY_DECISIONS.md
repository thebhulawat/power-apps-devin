# Key decisions

**Recommendation: hybrid.** Keep Power Apps for the three tools that already
work. Build the next tools with Devin on a small internal platform, but only if
the company is willing to own that platform as a product (one named engineer,
part-time). If nobody will own it, stay on Power Apps.

## 1. What I decided the real question was
Generating app code is now cheap, so "can Devin build a refunds app" is not the
question. Power Apps' value is the platform around the code: sign-in, roles,
audit, deployment, connectors. I spent the time on that platform and built only
one app on it.

## 2. What I built, and what it showed
- **Sign-in and roles: buy, don't build.** WorkOS provides SSO, users, roles and permissions. Apps cannot opt out; the middleware is one line and the build fails without it.
- **Audit and permission checks: one gateway.** Every change goes through one function that checks permission and writes the audit row. A new app gets this for free.
- **Policy as a build check.** Each app declares its permissions, secrets and sensitive fields in `platform.yaml`. The pipeline rejects code that goes outside the declaration. This is what makes AI-written code reviewable by a non-author.
- **Deploy on push** to AWS (ECS Express Mode) with an HTTPS URL per app, no AWS keys in GitHub.

The whole platform plus one app took Devin about three hours. In the same
exercise, Power Apps' own generator produced an editable app in five minutes,
but with the email in clear text and the $500 rule only as plan text
([findings](POWER_APPS_FINDINGS.md)).

## 3. Honest comparison

| | Power Apps | Devin + this platform |
| --- | --- | --- |
| Build cost per app | Lowest for forms over data; rises fast for real business rules | Hours per app once the platform exists; rules are code with tests |
| Platform cost | Per-user licence, grows with headcount | WorkOS about $475/month for SSO, directory sync and log streaming, plus AWS and Devin usage; flat in users |
| Maintenance | Microsoft patches the platform | You patch it: dependencies, AWS, the SDK. This is the main cost and it does not show up in a prototype |
| Security | Entra ID, DLP, Dataverse auditing, compliance certifications, all inherited | Controls are as good as your platform. Mine has no sandbox and no cross-service atomic audit |
| Integrations | Over a thousand connectors | None. Each one is code |
| Who can build | Business users | Engineers, or business users through Devin with engineer review |

## 4. What I left out, on purpose
A visual builder, connectors, directory sync, a real database per app, and
isolation between apps. Each is weeks, not hours. A buyer should treat this
prototype as proof the pattern works, not as proof the platform is done.

## 5. What would change my mind
- **Toward Power Apps only:** the next ten tools are mostly forms over Microsoft 365 data, or an auditor requires vendor-certified controls.
- **Toward building everything:** the tools carry complex rules (approvals, limits, reconciliation) that need tests and code review, and licence cost per user becomes material.

## 6. Opportunity cost
The risk is not the build; it is engineers drifting into running a platform
instead of the product. Cap it: one owner, a fixed scope (sign-in, audit, deploy,
policy check), and buy everything that is not specific to the company.
