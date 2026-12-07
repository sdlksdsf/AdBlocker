# Security policy

This is an early release; there is no established security-response SLA.

For a vulnerability, use the repository's private vulnerability reporting feature if enabled. If unavailable, open a minimal issue asking maintainers to establish a private channel; do not publish exploit details or personal data. Never include credentials, browsing history, exported site exceptions, or unredacted sensitive URLs.

Security-sensitive areas include extension message authorization, settings import validation, site-exception rule priority, third-party filter provenance, and permissions. The extension has no remote code execution or telemetry endpoint. Do not confuse ad blocking with malware protection.

## Edge release candidate 0.2.1

See [the scoped security review](docs/EDGE_SECURITY_REVIEW.md) and [release gates](docs/EDGE_STORE_SUBMISSION.md). The extension has no secrets or backend. A user modifying their own open-source copy is not a breach of other users; protecting the store publishing account and update supply chain is essential. Enable MFA/passkeys and verify private vulnerability reporting before public release. No audit or automated test guarantees the absence of vulnerabilities.
