---
name: Membership pricing consistency
description: Rules for keeping class access and checkout prices aligned with changing gym plans.
---

The membership `planId` is the source of truth for the current plan tier; stored tier fields are legacy-compatible fallbacks only. Revalidate class access immediately before a paid or included booking is submitted, and require a fresh review if the price or access label changed.

**Why:** A member can keep a class checkout open while a gym changes their active plan. Rendering from stale local state can show a discounted add-on price after an upgrade, or charge a member using an obsolete access tier.

**How to apply:** Normalize memberships from their plan identity whenever local or server state is loaded, and compare the rendered class access with a fresh membership snapshot before recording a booking payment.