# Application layer

Use cases and orchestration. Each use case is a single-responsibility class/function
that depends only on **domain** interfaces (ports) — never on Prisma or Express directly.

Structure (populated per module):

```
application/
├── <context>/
│   ├── dto/              request/response DTOs + zod schemas
│   └── use-cases/        e.g. RegisterUser, LoginUser, EstimateWellnessAge
```

Infrastructure implementations are injected in (dependency inversion), wired at the
composition root.
