---
name: evidence-writing
description: How to record a finding as short, reproducible, redacted evidence a reviewer can check. Use whenever a job asks for evidence or findings.
namespace: community
version: 1.0.0
tags: [reporting, evidence]
---

# Evidence writing

Instructions only: this skill runs nothing.

Each piece of evidence answers four questions in this order:

1. **What:** one sentence naming the observation (not a guess about impact).
2. **Where:** the exact URL, method and, when it matters, the parameter.
3. **How to see it again:** the request that shows it, as a minimal command or raw request.
4. **What came back:** the relevant part of the response (status, a few headers, at most
   twenty lines of body), trimmed to what proves the point.

## Rules

- **Redact** every credential, session cookie, token and personal datum in requests and
  responses: keep the name, replace the value with `[REDACTED]`.
- **Separate fact from judgement.** Put severity or impact in its own line, marked as an
  assessment, and say what it depends on.
- **One observation per record.** Two issues on one endpoint are two records.
- **No speculation as evidence.** "May be vulnerable" without a response that shows it is a
  lead for a human, not a finding; label it as a lead.
- Keep each record under 60 lines.
