import { db, EndpointError } from 'sdk';
import { and, eq } from 'sdk/db';
import { journals } from '../schema.js';

export default async function (input, ctx) {
  const owner = ctx.initData.user.id;
  const mine = eq(journals.owner, owner);
  if (!input?.data) {
    const row = await db.select().from(journals).where(mine).get();
    return row ? { version: row.version, data: JSON.parse(row.body) } : { version: 0 };
  }
  const { version, data } = input;
  const body = JSON.stringify(data);
  if (!Number.isSafeInteger(version) || version < 0 || !Array.isArray(data.log)
      || !Array.isArray(data.plan) || !data.plan.length || body.length > 500000)
    throw new EndpointError('Invalid journal or size limit exceeded');
  const next = { version: version + 1, body };
  if (!version) {
    await db.insert(journals).values({ owner, ...next }).run();
  } else {
    const rows = await db.update(journals).set(next)
      .where(and(mine, eq(journals.version, version))).returning().run();
    if (!rows.length) throw new EndpointError('Reload journal');
  }
  return { version: next.version };
}
