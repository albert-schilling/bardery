# API

Applies to repos with a server and clients that exchange data over an API.

## Rules

- One side is the source of truth for every type sent between server and clients, and the other side's types are generated from it. Nobody writes API types by hand on both sides.
- JSON fields are camelCase. IDs are strings, since JSON numbers lose precision above 2^53.
- Enum values are the same `UPPER_SNAKE` strings in code, JSON and the database.
