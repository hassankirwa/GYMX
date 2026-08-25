---
name: Member sync API generation
description: OpenAPI schema compatibility rules for regenerating the mobile client and server validators.
---

Use plain string constraints for member email fields in the OpenAPI document, then perform full email validation in the API route. Model availability counts as `number`, not `integer`.

**Why:** The installed Orval/Zod combination does not reliably generate the intended validators for the stricter OpenAPI scalar formats used by the member-sync contract.

**How to apply:** When extending member-state endpoints, regenerate both API packages after changing the specification and keep richer input validation in the Express route layer.