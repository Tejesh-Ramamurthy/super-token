# Palette v0.9 — Vercel testing edition

1. Extract this ZIP. Upload the contents of the inner folder (including api, public, tokens, package.json and vercel.json) to a **private** GitHub repository.
2. In Vercel, Add New > Project, import that repository. Choose Other as the framework preset. Leave build/output settings at their repository defaults. Deploy.
3. Keep Vercel Deployment Protection enabled and grant testers access before sharing the URL. Do not make this arbitrary-URL scanner publicly accessible. The optional PALETTE_PASSWORD environment variable protects the scan API, but does not protect static assets; use Vercel access protection for the entire deployment.
4. Open the deployment URL, enter an approved public website URL, and scan one small page. No local Node installation or separate service is needed.

The serverless function uses playwright-core and bundled Linux Chromium. The static UI is served from public. Existing token mapping and master files are unchanged. Scan cap is 2,500 elements; responses above 4 MB are rejected rather than silently truncated. Function duration configured to 60 seconds. No multi-page scan jobs. Concurrency guard is per function instance only. Existing network checks are not a complete SSRF defense (DNS rebinding and redirects require further hardening); use only with trusted testers and approved URLs. Do not deploy confidential tokens without organizational approval.

Verification: eight existing mapping/workspace tests and syntax checks passed locally. Dependency installation, Vercel build, Chromium launch and live hosted scans have not been verified in this environment. If deployment fails, inspect Vercel build/function logs. This is a deployment candidate, not a verified live release.
