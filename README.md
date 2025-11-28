# Babel Plugin to Annotate SQL Tags

Turns this:

```ts
const foo = async () => {
  await pool.query(
    sql.type(
      z.object({
        bar: z.text(),
      })
    )`
      SELECT 1
    `
  );
};
```

Into this:

```ts
const foo = async () => {
  await pool.query(
    sql.type(
      z.object({
        bar: z.text(),
      })
    )`
      /*route='path/to/file.ts'*/
      SELECT 1
    `
  );
};
```

## Motivation

It makes it easier to discover the origin of the SQL query.

Compatible with [sqlcommenter](https://google.github.io/sqlcommenter/).