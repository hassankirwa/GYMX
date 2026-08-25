---
name: Drizzle constraint naming
description: Prevent non-interactive Drizzle schema sync from proposing unsafe constraint replacement.
---

When a PostgreSQL unique constraint already exists under the database's `_key` naming convention, give the Drizzle `.unique()` declaration that same explicit name.

**Why:** Drizzle can otherwise interpret the name difference as a replacement, then offer an interactive truncate prompt during `push` even when the data already satisfies uniqueness. Post-merge setup has closed stdin, so this is both noisy and unreliable.

**How to apply:** Before adding or renaming a unique constraint on a populated table, inspect the existing development database constraint names. Preserve a matching name in the Drizzle schema when it represents the same constraint; never solve the prompt by truncating live records.