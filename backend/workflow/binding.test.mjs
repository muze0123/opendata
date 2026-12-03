import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('business form binding validates catalog, activation and immutable running snapshots', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'workflow-binding-'));
  const service = spawn(process.execPath, ['backend/workflow/server.mjs'], {
    env: { ...process.env, WORKFLOW_LEGACY_ENGINE: '1', WORKFLOW_DB: join(directory, 'test.sqlite'), WORKFLOW_PORT: '14338' }, stdio: 'pipe',
  });
  await new Promise((resolve, reject) => { service.stdout.once('data', resolve); service.once('error', reject); });
  async function call(path, method = 'GET', body, expected = 200) {
    const response = await fetch(`http://127.0.0.1:14338/api/workflow/${path}`, {
      method, headers: { Authorization: 'Bearer mock-token-test', 'Content-Type': 'application/json' }, body: body && JSON.stringify(body),
    });
    const data = await response.json();
    assert.equal(response.status, expected, JSON.stringify(data));
    return data;
  }
  const binding = { platformCode: 'hmg', formCode: 'certificate-management' };
  try {
    const state = await call('bootstrap');
    assert.deepEqual(state.platforms.map(p => p.code), ['opendata', 'hmg', 'ecoc']);
    assert.equal(state.platforms.find(p => p.code === 'hmg').forms.length, 3);
    assert.equal((await call('definitions', 'POST', { name: 'Missing', description: '', type: 'normal' }, 422)).code, 'binding');
    assert.equal((await call('definitions', 'POST', { name: 'Wrong platform', description: '', type: 'normal', platformCode: 'ecoc', formCode: binding.formCode }, 422)).code, 'binding');
    assert.equal((await call('instances', 'POST', binding, 422)).code, 'noWorkflow');
    async function create(name) {
      let d = await call('definitions', 'POST', { name, type: 'normal', description: '', ...binding });
      d.nodes = [{ id: 'execute', kind: 'execute', assignment: { mode: 'members', ids: ['u-admin'] }, approval: 'any' }, { id: 'review', kind: 'review', assignment: { mode: 'members', ids: ['u-admin'] }, approval: 'any' }];
      return call(`definitions/${d.id}`, 'PUT', d);
    }
    let first = await create('First binding');
    first = await call(`definitions/${first.id}/status`, 'PUT', { revision: first.revision, enabled: true });
    let second = await create('Replacement binding');
    assert.equal((await call(`definitions/${second.id}/status`, 'PUT', { revision: second.revision, enabled: true }, 422)).code, 'bindingConflict');
    assert.equal((await call('instances', 'POST', { definitionId: first.id, platformCode: 'ecoc', formCode: 'vin-review' }, 422)).code, 'binding');
    let instance = await call('instances', 'POST', { ...binding, context: {} });
    assert.equal(instance.definitionId, first.id);
    assert.equal(instance.definition.platformCode, binding.platformCode);
    first = await call(`definitions/${first.id}/status`, 'PUT', { revision: first.revision, enabled: false });
    first = await call(`definitions/${first.id}`, 'PUT', { ...first, platformCode: 'ecoc', formCode: 'vin-review' });
    second = await call(`definitions/${second.id}/status`, 'PUT', { revision: second.revision, enabled: true });
    assert.equal((await call('instances', 'POST', { ...binding, context: {} })).definitionId, second.id);
    instance = await call(`instances/${instance.id}/action`, 'POST', { revision: instance.revision, taskId: instance.tasks[0].id, action: 'submit' });
    const completed = await call(`instances/${instance.id}/action`, 'POST', { revision: instance.revision, taskId: instance.tasks.find(task => task.status === 'pending').id, action: 'approve' });
    assert.equal(completed.status, 'completed');
    assert.equal(completed.definition.formCode, binding.formCode);
    let builtin = state.definitions.find(d => d.id === 'builtin-extension');
    builtin.nodes.find(node => node.kind === 'review').approval = 'all';
    builtin = await call(`definitions/${builtin.id}`, 'PUT', builtin);
    assert.equal(builtin.enabled, true);
    assert.equal(builtin.nodes.find(node => node.kind === 'review').approval, 'all');
    assert.equal((await call(`definitions/${builtin.id}`, 'PUT', { ...builtin, nodes: [] }, 422)).code, 'locked');
    const stopped = await call(`definitions/${builtin.id}/status`, 'PUT', { revision: builtin.revision, enabled: false });
    assert.equal((await call(`definitions/${builtin.id}`, 'PUT', { ...stopped, ...binding }, 422)).code, 'locked');
  } finally {
    await new Promise(resolve => { service.once('exit', resolve); service.kill('SIGTERM'); });
    rmSync(directory, { recursive: true, force: true });
  }
});
