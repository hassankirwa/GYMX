---
name: Cross-platform confirmations
description: Reliable confirmation patterns for important GYMX member actions across native and web.
---

Use an explicit in-page confirmation state for consequential member actions such as cancelling a reservation, and route account-required actions directly to the account screen with the intent preserved.

**Why:** Platform-owned prompt UI varies by client surface. Visible confirmation states provide a dependable, accessible interaction that can be verified consistently.

**How to apply:** Prefer a small visible confirmation panel or screen for flows that must work on web and mobile. Keep account-required intent in shared state before navigation.