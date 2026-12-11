import assert from 'node:assert/strict'
import test from 'node:test'
import { isSuccessfulPipelineStatus } from '../lib/pipeline-status.js'

test('recognises backend ok status as successful', () => {
  assert.equal(isSuccessfulPipelineStatus('ok'), true)
})

test('continues to recognise legacy success status', () => {
  assert.equal(isSuccessfulPipelineStatus('success'), true)
})

test('does not treat failed, timeout, skipped or unknown as successful', () => {
  for (const status of ['failed', 'timeout', 'skipped', null, undefined, 'pending']) {
    assert.equal(isSuccessfulPipelineStatus(status), false, String(status))
  }
})
