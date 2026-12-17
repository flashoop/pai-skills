---
name: tech-stack-notes
description: Identify and record the technologies behind each in-scope web origin from headers, cookies and page markers. Use after a liveness probe.
namespace: community
version: 1.0.0
tags: [recon, fingerprint, passive]
requiredTools: [httpx]
---

# Tech stack notes

Instructions only: this skill runs nothing.

For each live origin, record what the responses already show. Do not send extra requests to
provoke errors or banners.

1. **Server and proxy:** `Server`, `Via`, `X-Powered-By`, CDN or WAF headers.
2. **Framework:** cookie names (`JSESSIONID`, `laravel_session`, `_rails_session`, …),
   generator meta tags, well-known static paths returned by the crawl.
3. **Client side:** JavaScript frameworks and libraries named in script URLs, with versions
   only when the URL or file states them.
4. **Security headers:** presence or absence of `Strict-Transport-Security`,
   `Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options`.

Write one line per finding: origin, technology, version (or "unknown"), and the exact
evidence (header name and value, or URL). A version you did not see is "unknown"; never infer
one. Absent security headers are observations, not vulnerabilities.
