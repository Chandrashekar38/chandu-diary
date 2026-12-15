import test from 'node:test';
import assert from 'node:assert/strict';
import {runScenario} from './session.mjs';

for (const trigger of ['navigate', 'relaunch']) {
  test('expired session prompts sign-in on ' + trigger, () => {
    const trace = runScenario(['expire', trigger]);
    assert.equal(trace.at(-1).screen, 'sign-in');
    assert.equal(trace.at(-1).session, 'signed-out');
  });
}
test('valid session relaunch remains signed in', () => {
  assert.equal(runScenario(['relaunch']).at(-1).screen, 'home');
});
test('offline relaunch preserves a draft and reconnect rechecks expiration', () => {
  const trace = runScenario(['network-down','save-draft','expire','relaunch','network-up']);
  assert.deepEqual(trace.at(-2), {event:'relaunch', online:false, session:'expired', pending:1, screen:'offline'});
  assert.deepEqual(trace.at(-1), {event:'network-up', online:true, session:'signed-out', pending:1, screen:'sign-in'});
});
test('offline sign-in does not reset state; online sign-in restores home without deleting drafts', () => {
  const trace = runScenario(['network-down','save-draft','expire','relaunch','sign-in','network-up','sign-in']);
  assert.equal(trace[4].screen, 'offline');
  assert.deepEqual(trace.at(-1), {event:'sign-in', online:true, session:'valid', pending:1, screen:'home'});
});
