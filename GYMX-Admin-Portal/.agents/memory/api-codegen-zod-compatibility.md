---
name: OpenAPI Zod generator compatibility
description: Compatibility constraint for the workspace's Orval and Zod versions.
---

When generating validators with the workspace's current Orval/Zod combination, avoid OpenAPI `integer` and `email` formats in schemas and avoid query parameters whose generated type name collides with an operation's validator name.

**Why:** The generator emits Zod v4-only helpers for those formats while the installed package exposes a Zod 3-compatible API, and it can emit duplicate symbols for certain operation/query combinations.

**How to apply:** Model IDs as plain `number`, emails as plain `string`, and verify `pnpm --filter @workspace/api-spec run codegen` after API contract changes.