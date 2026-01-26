import annotateSqlTag from './annotateSqlTag.js';
import { pluginTester } from 'babel-plugin-tester';
import multiline from 'multiline-ts';
import path from 'node:path';
import { afterAll, vi } from 'vitest';

// Mock the relative path for consistent test output
const relativePath = 'src/components/test.ts';
const originalRelative = path.relative;

path.relative = vi.fn().mockReturnValue(relativePath);

pluginTester({
  filepath: 'test.ts',
  plugin: annotateSqlTag,
  tests: [
    {
      code: multiline`
        const foo = async () => {
          await pool.query(
            sql.type(
              z.object({
                bar: z.text(),
              })
            )\`SELECT 1\`
          );
        };
      `,
      output: multiline`
        const foo = async () => {
          await pool.query(sql.type(
            z.object({
              bar: z.text(),
            })
          )\`/*route='src/components/test.ts',action='foo'*/
        SELECT 1\`);
        };
      `,
      title: 'adds file path comment to sql.type() template string',
    },
    {
      code: multiline`
        const query = sql.type(
          z.object({
            id: z.number(),
          })
        )\`
          SELECT * FROM users
          WHERE id = $1
        \`;
      `,
      output: multiline`
        const query = sql.type(
          z.object({
            id: z.number(),
          })
        )\`/*route='src/components/test.ts'*/

          SELECT * FROM users
          WHERE id = $1
        \`;
      `,
      title: 'handles multiline SQL queries correctly',
    },
    {
      code: multiline`
        function getUsers() {
          return sql.type(userSchema)\`SELECT * FROM users\`;
        }
      `,
      output: multiline`
        function getUsers() {
        return sql.type(
          userSchema
        )\`/*route='src/components/test.ts',action='getUsers'*/
      SELECT * FROM users\`;
      }
      `,
      title: 'works with schema variables',
    },
    {
      code: multiline`
        const query = sql.type(schema)\`/*route='already/annotated.ts'*/
          SELECT * FROM products
        \`;
      `,
      output: multiline`
        const query = sql.type(schema)\`/*route='already/annotated.ts'*/
          SELECT * FROM products
        \`;
      `,
      title: 'skips already annotated queries',
    },
    {
      code: multiline`
        const query = otherTag\`SELECT 1\`;
      `,
      output: multiline`
        const query = otherTag\`SELECT 1\`;
      `,
      title: 'ignores non-sql.type tagged templates',
    },
    {
      code: multiline`
        const executeVoid = async () => {
          await pool.query(sql.typeAlias('void')\`INSERT INTO logs (message) VALUES ($1)\`);
        };
      `,
      output: multiline`
        const executeVoid = async () => {
          await pool.query(sql.typeAlias(
            "void"
          )\`/*route='src/components/test.ts',action='executeVoid'*/
        INSERT INTO logs (message) VALUES ($1)\`);
        };
      `,
      title: 'adds file path comment to sql.typeAlias() template string',
    },
  ],
});

// Restore the original function after tests
afterAll(() => {
  path.relative = originalRelative;
});
