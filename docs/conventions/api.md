# API

## Rules

- One side is the source of truth for every type sent between server and clients, and the other side's types are generated from it. Nobody writes API types by hand on both sides. Here the server's tRPC router and the zod schemas in `@bardery/schemas` are the source, and clients infer their types from them ([ADR 0003](../adr/0003-trpc-instead-of-rest.md)).
- JSON fields are camelCase. IDs are strings, since JSON numbers lose precision above 2^53.
- Enum values are the same `UPPER_SNAKE` strings in code, JSON and the database.
