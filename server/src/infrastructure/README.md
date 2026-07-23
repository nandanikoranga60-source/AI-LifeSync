# Infrastructure layer

Concrete implementations of domain ports and integrations with the outside world:

```
infrastructure/
├── database/            Prisma client (prisma.ts) and repository implementations
├── security/            password hashing, JWT signing/verification
└── ml/                  HTTP client for the Python ML microservice
```

These classes implement interfaces declared in `domain/` and are wired to use cases
at the composition root.
