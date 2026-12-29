# Open-source release review

**Review date:** 2026-12-29  
**Reviewer:** ChatGPT (AI-assisted static source review)  
**Reviewed revision:** [`0de16ce`](https://github.com/ashajjar/ki-fuer-kinder/commit/0de16cee5f8d890e8a4d9948f30d001bb18c111e)

## Verdict

**Keep the repository public. Treat the application as experimental and intended for supervised, local family use until its security and safety controls are strengthened.**

Open-sourcing a locally hosted AI assistant for children is a reasonable decision. It enables independent scrutiny of the implementation, privacy assumptions, and limitations, and gives others an opportunity to contribute improvements. The AGPL-3.0 license and explicit [limitations](LIMITATIONS.md) are positive foundations.

No actual production credential leak or exposure of children's chat records was confirmed in this review. However, several security and child-safety weaknesses were identified. Publishing source code containing a weakness is not, by itself, evidence that a running installation has been compromised.

## Exposure assessment

| Item | Finding |
| --- | --- |
| Production API keys, passwords and private keys | None identified in the inspected source and configuration |
| Runtime environment files | No production `.env` file found in the six reviewed commit trees; `server/.env` is ignored |
| SQLite database and stored conversations | No database file found in the six reviewed commit trees; `server/data/` is ignored |
| Example configuration | Contains placeholders and local defaults, not verified production credentials |
| Commit metadata | The author's name and non-noreply email address are publicly visible in Git commit metadata |
| AI system instructions | Public by design; these should not be treated as secrets or as a security boundary |

The file-tree inspection covered all six commits reachable from the reviewed main-branch revision, dated April 20–December 29, 2026. This was not an exhaustive scan of every historical blob, binary asset, repository ref, or external deployment. A dedicated secret scanner across all refs is recommended before declaring the history clean. If a real credential is subsequently found, revoke or rotate it rather than relying solely on removal from Git history.

## Findings and recommended actions

| Priority | Finding | Evidence and recommendation |
| --- | --- | --- |
| P0 | JWT signing fallback | [Authentication](server/src/auth.ts) has a predictable fallback signing secret. Remove the fallback, reject placeholder or weak secrets, and fail startup if a valid secret is missing. Rotate keys in any deployment that used a default. |
| P1 | Client-side parental lock | [PIN implementation](src/chat/lock.ts) stores and verifies the PIN in browser storage; API access is governed by the login token, not the PIN. Enforce parental authorization server-side and limit PIN attempts. |
| P1 | Prompt-only child safety | [Ollama routes](server/src/routes/ollamaRoutes.ts) rely on system instructions and an image-prompt prefix, without independent input/output moderation. Add fail-closed safety checks and test adversarial and age-inappropriate scenarios. |
| P1 | Image generation | The authenticated image endpoint accepts user-supplied descriptions without an independent safety decision. Disable images by default or require parent opt-in, and moderate both requests and generated images. |
| P1 | Open registration and abuse protection | [Authentication routes](server/src/routes/authRoutes.ts) permit self-registration and have no in-code login rate limiting. Restrict registration to the intended household and apply rate and resource limits. |
| P2 | Permissive CORS | [Server configuration](server/src/app.ts) reflects requesting origins. Restrict allowed origins to the intended application and prefer same-origin operation. |
| P2 | Session and data protection | [Session storage](src/auth/session.ts) keeps bearer tokens in localStorage. [Database storage](server/src/db.ts) stores child profiles, full chat histories and images without application-level encryption. Strengthen session handling, file permissions, retention and deletion controls; assess encryption against the intended threat model. |
| P2 | Hosting assumptions | [Vercel configuration](vercel.json) is experimental and the database uses temporary storage on Vercel. Do not rely on that deployment for persistent children's data. |
| P2 | API input validation | [Chat routes](server/src/routes/chatRoutes.ts) and [Ollama routes](server/src/routes/ollamaRoutes.ts) lack comprehensive message-schema and per-request resource validation. Validate payloads, limit conversation size and generation work, and handle malformed requests safely. |

The priorities are remediation priorities for the intended use case, not formal CVSS scores. Actual risk depends on how an instance is configured, who can reach it, and which data it contains.

## Before wider adoption

- [ ] Require a strong deployment-specific JWT signing secret and verify that it is actually loaded.
- [ ] Enforce parental controls and separate parent privileges from child access on the server.
- [ ] Introduce independent text and image safety checks with automated regression tests.
- [ ] Restrict registration and network exposure by default; add rate and resource limits.
- [ ] Review local data retention, deletion, session security, and filesystem protection.
- [ ] Run a dedicated secret scan over all Git refs and enable secret scanning and push protection where available.
- [ ] Add a security reporting policy and clearly document the supported self-hosting setup.

## Scope and limitations

This is a point-in-time, AI-assisted static review, not a penetration test, formal security audit, legal compliance assessment, or child-safety certification. It does not establish whether an installation has been breached or whether a particular running deployment has secure settings. No live deployment, private runtime data, dependency vulnerability report, or model safety benchmark was tested.

The application should remain parent-supervised. Open-source transparency is valuable, but it does not replace secure defaults, effective safeguards, and evidence from testing.
