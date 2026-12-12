import { table, integer, text } from 'sdk/db';
export const journals = table('nextset_journals', {
  owner: integer('owner').primaryKey(),
  version: integer('version').notNull(),
  body: text('body').notNull()
});
