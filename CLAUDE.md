# vaajutamdindej.ro

## Test rules

On 23 December 2026 a failing test used up all the memory of the computer. These two rules keep that from happening again.

### 1. Never give an assert a page element

When `assert.equal(document.querySelector("a"), null)` fails, Node describes the element and, through React, nearly the whole page. On the Form 230 privacy page that passes 2.5 GB within two seconds.

Give the assert a count, an id, a name, a text or true/false instead:

```ts
assert.equal(document.querySelectorAll("a").length, 0);
```

The same goes for `document.activeElement` and for everything Testing Library finds (`getBy...`, `queryBy...`, `findBy...`).

### 2. Run tests only with a limit that stops everything

```bash
npm test                                # all tests, about 3 seconds
npm run test:files tests/ads.test.tsx   # one file
```

Both go through `tests/limit.mjs`, which stops the tests, and everything they started, after 60 seconds or above 3 GB. A normal full run needs about 1 GB. If a run is stopped, look for the cause; do not raise the limit.

Any other script that renders pages needs the limit too:

```bash
node tests/limit.mjs 60 3 npx tsx --tsconfig tests/tsconfig.json my-script.tsx
```

Two limits that are not enough: `perl` with `alarm` leaves programs running in the background, and Node's `--max-old-space-size` does not stop this kind of growth.

If you ever run tests another way, check afterwards that nothing from your run is left. In the project folder, this must print nothing:

```bash
pgrep -fl "$PWD/node_modules/.*[.]test[.]ts"
```

Other work folders may be running their own tests at the same time; leave those alone.
