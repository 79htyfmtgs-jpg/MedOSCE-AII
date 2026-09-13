---
name: Generated client compiler libs
description: Environment-specific TypeScript requirement for generated browser clients.
---

Generated API clients that normalize `Headers` with `entries()` need `dom.iterable` included alongside `dom` in the client library compiler `lib` list.

**Why:** The generated client can compile successfully through codegen but fail the workspace typecheck when iterable DOM types are omitted.

**How to apply:** If codegen reports that `Headers.entries` is missing, inspect the affected client package tsconfig and add `dom.iterable` rather than editing generated output.