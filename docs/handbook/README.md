# Study Mo Bistro

**Version:** Pilot · Git branch `Development` · reviewed base `8219de8` · 2026-11-28.

These documents describe the reviewed application plus the local security fixes prepared on this date. They do not prove those fixes are deployed. The sibling version is a separate branch and database. Source code is the authority; update these documents when behaviour changes.

Read in this order:

1. [Product and features](01-product-and-features.md) — what the app is for.
2. [Architecture and Floorplan](02-architecture-and-floorplan.md) — follow a request through the system.
3. [Database guide](03-database-guide.md) — records, relationships and safe migrations.
4. [Development and deployment](04-development-and-deployment.md) — run, test, release and revert.
5. [Testing and troubleshooting](05-testing-and-troubleshooting.md) — prove changes and diagnose failures.

Spend 20–30 minutes on one document at a time. For each source path, open the actual file, find its caller and follow its next call. Use synthetic guests and isolated databases for exercises. Never paste a connection string, password, session cookie or private booking token into notes.

The private security report is intentionally excluded from Git. The API inventory accompanies the audit in the workspace, rather than being treated as proof of authorization by itself.
