# Domain layer

The innermost layer. Contains **entities**, **value objects**, and **repository
interfaces** — pure business concepts with no dependency on Express, Prisma, or any
framework.

Structure (populated per module):

```
domain/
├── <context>/            e.g. auth, profile, nutrition
│   ├── <Entity>.ts       business entity / value object
│   └── <Entity>Repository.ts   repository interface (port)
```

Rule: this layer imports nothing from `application/`, `infrastructure/`, or `interfaces/`.
