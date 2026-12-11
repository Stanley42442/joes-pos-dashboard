import assert from 'node:assert/strict'
import test from 'node:test'
import { safeRedirectUrl } from '../lib/safe-redirect.js'

const origin = 'https://joespos.vercel.app'
const home = origin + '/'

test('allows a local path', () => {
  assert.equal(safeRedirectUrl('/settings', origin).href, origin + '/settings')
})

test('preserves a local path and query string', () => {
  assert.equal(safeRedirectUrl('/history?range=7d', origin).href, origin + '/history?range=7d')
})

test('rejects protocol-relative external URLs', () => {
  assert.equal(safeRedirectUrl('//attacker.example', origin).href, home)
})

test('rejects absolute external URLs', () => {
  assert.equal(safeRedirectUrl('https://attacker.example', origin).href, home)
})

test('rejects backslash-based external URL variants', () => {
  assert.equal(safeRedirectUrl('/\\\\attacker.example', origin).href, home)
  assert.equal(safeRedirectUrl('\\\\attacker.example', origin).href, home)
})

test('rejects malformed URL input safely', () => {
  assert.equal(safeRedirectUrl('http://[', origin).href, home)
})

test('rejects paths that are not absolute local paths', () => {
  assert.equal(safeRedirectUrl('settings', origin).href, home)
})
