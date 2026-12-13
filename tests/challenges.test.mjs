import test from 'node:test'
import assert from 'node:assert/strict'
import { GET } from '../app/api/defis/route.ts'
import { normalizeNumber } from '../lib/locale.ts'

const request = (query) => GET(new Request('https://example.org/api/defis?' + query))

test('Each challenge has a finite target and feedback in both editions', async () => {
  for (const lang of ['en', 'fr'])
    for (let module = 1; module <= 12; module++) {
      const response = request('module=' + module + '&lang=' + lang)
      assert.equal(response.status, 200)
      const q = await response.json()
      assert.ok(Number.isFinite(q.answer))
      for (const k of ['question', 'unit', 'hint', 'solution']) assert.ok(q[k]?.length)
    }
})

test('Ambiguous or unsupported challenge requests fail', () => {
  for (const query of [
    '',
    'module=0',
    'module=13',
    'module=1&module=2',
    'module=12&lang=de',
    'module=1&lang=en&lang=fr',
  ]) {
    assert.equal(request(query).status, 400)
  }
})

test('English grouping and French decimals stay distinct', async () => {
  assert.equal(normalizeNumber('1,000'), '1,000')
  globalThis.window = { location: { search: '?lang=en' } }
  try {
    const english = await import('../lib/locale.ts?en')
    assert.equal(english.normalizeNumber('1,000'), '1000')
    assert.equal(english.normalizeNumber('1,048,576'), '1048576')
    assert.equal(english.normalizeNumber('1,25'), '1,25')
  } finally {
    delete globalThis.window
  }
})
