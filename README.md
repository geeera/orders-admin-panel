# Orders admin panel

An Angular admin panel for a fictional furniture shop with 12,000 generated orders.

Pet project. All names and orders are generated.

## What is inside

- **Fast list.** Virtual scrolling keeps about thirty rows in the DOM. Search, status tabs, sorting and the day filter are pure functions behind computed signals.
- **Optimistic updates.** A change is visible at once and rolls back if the server refuses. Turn on "Break the server" to see it.
- **Bulk actions with undo.** Orders that cannot make the move are left out instead of failing the batch.
- **Roles.** Owner, manager and viewer see different actions, and the API checks the rights again.
- **Conflicts.** Every update says which status it expects, so two managers cannot overwrite each other silently.
- **Keyboard.** `/` focuses the search, arrows move through the list, `x` selects a row.

The backend is replaced by `DemoOrdersApi`, which has latency and can be taken offline. To connect a real one, provide another implementation of `ORDERS_API`.

```sh
npm install
npm start
npm test
```

Structure follows Feature-Sliced Design: `app`, `pages`, `widgets`, `features`, `entities`, `shared`.

## Stack

Angular 22, signals, Angular CDK, TypeScript, Vitest
