---
name: bt-config-hardening
description: Defensive review of the externally observable hardening of in-scope web origins (TLS, headers, default pages, exposed admin and debug surfaces, version disclosure), mapped to concrete fixes. Use in a blue-team job that asks how well a service is hardened.
namespace: community
version: 1.0.0
tags: [blue-team, hardening, configuration, passive]
requiredTools: [httpx]
---

# Configuration hardening review

Instructions only: this skill runs nothing. Stay on the hosts the job allows (see
`scope-discipline`) and keep to low, default rates.

The goal is a fix list for the defender, not a list of attacks. Observe; do not try to break in.

## Steps

1. **Inventory.** For each allowed host: live origins, ports in use, redirect chain (only to
   allowed hosts), server and framework banners, TLS presence. One `httpx` pass with title,
   status, server and tech detection is enough.
2. **Transport.** For each HTTPS origin note: HTTP to HTTPS redirect, certificate validity
   dates and issuer, whether `Strict-Transport-Security` is set and its `max-age`.
3. **Headers.** Check the defensive response headers (`Content-Security-Policy`,
   `X-Content-Type-Options`, `X-Frame-Options` or `frame-ancestors`, `Referrer-Policy`,
   `Permissions-Policy`) and cookie flags (`Secure`, `HttpOnly`, `SameSite`). Never store or
   replay cookie values.
4. **Disclosure.** Note version strings in `Server`, `X-Powered-By`, error pages and default
   pages; stack traces or debug banners; directory listings on paths the site links to.
5. **Default and admin surfaces.** Note default install pages, health or metrics endpoints
   and admin login pages that the site exposes publicly. Record that they answer; do not log
   in, guess credentials or submit forms.
6. **Rank.** For each gap give: what you saw (exact header or response line), why it matters
   in one sentence, the fix (the setting to change, in generic terms), and a priority:
   - **high**: exposed admin or debug surface, missing TLS, expired certificate;
   - **medium**: missing HSTS or CSP on authenticated pages, version disclosure, weak cookie
     flags on session cookies;
   - **low**: missing secondary headers, cosmetic disclosure.

## Output

One table per origin (gap, evidence, fix, priority), then a short list of the three changes
that would remove the most risk. Record each high or medium gap as evidence (see
`evidence-writing`). Say plainly which checks you could not make and why.
