# React

Applies to repos with React or React Native clients.

## Rules

- Server state lives in the TanStack Query cache. Pushed updates (SSE, websockets) write into existing cache entries with `setQueryData`.
- Local state: `useState` or `useReducer`. Shared state: React Context, or a Zustand store when re-renders must be controlled finely.
- Derive values during render. Store only the source values.

## Accessibility

- Text that changes after the screen loads, such as a loading or status line, sits in a live region (`role="status"`), so screen readers announce it. Errors use `role="alert"`.
