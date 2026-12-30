// Checks firestore.rules against the local emulator, over plain HTTP so it
// needs no extra packages. Run with `npm run test:rules` (needs Java 11+).
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';

const project = process.env.GCLOUD_PROJECT;
const host = process.env.FIRESTORE_EMULATOR_HOST;
assert(host && project?.startsWith('demo-'), 'Run this through the emulator, never against a real project.');
const root = `projects/${project}/databases/(default)/documents`;
const base = `http://${host}/v1/${root}`;

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const token = (uid) => `${b64({ alg: 'none' })}.${b64({ sub: uid, user_id: uid, aud: project, iss: `https://securetoken.google.com/${project}`, iat: 0, exp: 4e9 })}.`;
const headers = (who) => ({ 'content-type': 'application/json', ...(who && { authorization: `Bearer ${who === 'ADMIN' ? 'owner' : token(who)}` }) });
const value = (v) => (Number.isInteger(v) ? { integerValue: String(v) } : { stringValue: v });
const fields = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, value(v)]));

/** One write, the way the app sends it. `serverTime` fields are stamped by the server. */
async function commit(who, path, data, { update, serverTime = [] } = {}) {
  const write = {
    update: { name: `${root}/${path}`, fields: fields(data) },
    ...(update && { updateMask: { fieldPaths: Object.keys(data) }, currentDocument: { exists: true } }),
    ...(serverTime.length && { updateTransforms: serverTime.map((fieldPath) => ({ fieldPath, setToServerValue: 'REQUEST_TIME' })) }),
  };
  return (await fetch(`${base}:commit`, { method: 'POST', headers: headers(who), body: JSON.stringify({ writes: [write] }) })).status;
}
const get = async (who, path) => (await fetch(`${base}/${path}`, { headers: headers(who) })).status;

const day = Math.floor(Date.now() / 86_400_000);
const report = (uid, over = {}) => ({
  venueId: 'bukit-jalil', blockId: '112', rowStart: 5, rowEnd: 5, obstructionType: 'pillar', area: 4,
  description: '', day, submittedBy: uid, moderationStatus: 'pending', ...over,
});
const send = (uid, slot, over, opts = { serverTime: ['submittedAt'] }) =>
  commit(uid, `obstruction_reports/${uid}_${day}_${slot}`, report(uid, over), opts);
const [OK, DENIED] = [200, 403];

before(() => commit('ADMIN', 'moderators/mod', {}));
after(() => fetch(`http://${host}/emulator/v1/${root}`, { method: 'DELETE' }));

test('a signed-in visitor can send five reports a day and no more', async () => {
  for (let slot = 0; slot < 5; slot++) assert.equal(await send('ana', slot), OK);
  assert.equal(await send('ana', 5), DENIED);
  assert.equal(await send('ana', 0), DENIED, 'a used slot cannot be written again');
  assert.equal(await commit('ana', `obstruction_reports/ana_${day + 1}_0`, report('ana', { day: day + 1 }), { serverTime: ['submittedAt'] }), DENIED);
  assert.equal(await commit('ana', 'obstruction_reports/anything', report('ana'), { serverTime: ['submittedAt'] }), DENIED);
});

test('nobody can report signed out, as someone else, or already approved', async () => {
  assert.equal(await commit(null, `obstruction_reports/x_${day}_0`, report('x'), { serverTime: ['submittedAt'] }), DENIED);
  assert.equal(await send('ben', 0, { submittedBy: 'ana' }), DENIED);
  assert.equal(await send('ben', 0, { moderationStatus: 'approved' }), DENIED);
});

test('malformed reports are refused', async () => {
  const bad = [
    { venueId: 'wembley' }, { blockId: 'A/B' }, { rowStart: 0 }, { rowStart: 9, rowEnd: 5 }, { rowEnd: 61 },
    { obstructionType: 'dragon' }, { area: 9 }, { description: 'x'.repeat(301) }, { photo: 'http://example.com' },
  ];
  for (const over of bad) assert.equal(await send('cat', 0, over), DENIED, JSON.stringify(over));
  assert.equal(await send('cat', 0, { submittedAt: 'yesterday' }, {}), DENIED, 'the server sets the time');
  assert.equal(await send('cat', 0, { description: 'x'.repeat(300) }), OK);
});

test('reports are private to their author and moderators', async () => {
  assert.equal(await send('dee', 0), OK);
  const path = `obstruction_reports/dee_${day}_0`;
  assert.equal(await get('dee', path), OK);
  assert.equal(await get('mod', path), OK);
  assert.equal(await get('ana', path), DENIED);
  assert.equal(await get(null, path), DENIED);
});

test('only a moderator decides, and can change nothing but the decision', async () => {
  assert.equal(await send('eve', 0), OK);
  const path = `obstruction_reports/eve_${day}_0`;
  assert.equal(await commit('eve', path, { moderationStatus: 'approved' }, { update: true }), DENIED);
  assert.equal(await commit('mod', path, { obstructionType: 'screen' }, { update: true }), DENIED);
  assert.equal(await commit('mod', path, { moderationStatus: 'approved' }, { update: true }), OK);
  assert.equal(await commit('mod', path, { moderationStatus: 'rejected' }, { update: true }), DENIED, 'a decision is final');
});

test('everyone reads the totals, only moderators write them', async () => {
  const path = 'block_aggregates/bukit-jalil_112';
  assert.equal(await commit('ana', path, { venueId: 'bukit-jalil' }), DENIED);
  assert.equal(await commit('mod', path, { venueId: 'bukit-jalil' }), OK);
  assert.equal(await get(null, path), OK);
});

test('nobody can make themselves a moderator', async () => {
  assert.equal(await commit('ana', 'moderators/ana', {}), DENIED);
  assert.equal(await get('ana', 'moderators/mod'), DENIED);
  assert.equal(await get('mod', 'moderators/mod'), OK);
});
