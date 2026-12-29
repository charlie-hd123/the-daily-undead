import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createReleaseWorkspaces } from '../scripts/lib/release-tools.mjs';

test('release cleanup preserves concurrent snapshots, source and review records', async t => {
  const root = await mkdtemp(path.join(tmpdir(), 'daily-undead-release-cleanup-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(path.join(root, '.releases'));
  await writeFile(path.join(root, 'source.txt'), 'unfinished source');
  await writeFile(path.join(root, '.releases', 'review.json'), 'keep this review');
  const first = createReleaseWorkspaces(root), second = createReleaseWorkspaces(root);
  const sha = 'a'.repeat(40);
  const [one, two] = await Promise.all([first.create(sha), second.create(sha)]);
  assert.notEqual(one, two, 'simultaneous checks of the same commit cannot share a folder');
  await writeFile(path.join(one, 'snapshot.txt'), 'first snapshot');
  await writeFile(path.join(two, 'snapshot.txt'), 'still in use');
  await first.cleanup();
  await assert.rejects(readFile(path.join(one, 'snapshot.txt')), { code: 'ENOENT' });
  assert.equal(await readFile(path.join(two, 'snapshot.txt'), 'utf8'), 'still in use');
  assert.equal(await readFile(path.join(root, 'source.txt'), 'utf8'), 'unfinished source');
  assert.equal(await readFile(path.join(root, '.releases', 'review.json'), 'utf8'), 'keep this review');
  await first.cleanup(); // Safe to call again after an error handler.
  await second.cleanup();
  await assert.rejects(readFile(path.join(two, 'snapshot.txt')), { code: 'ENOENT' });
  await assert.rejects(first.create('../outside'), /full commit SHA/);
});
