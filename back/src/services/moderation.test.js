const test = require('node:test')
const assert = require('node:assert/strict')
const { moderateMessage } = require('./moderation')

test('sends common profanity to review', async () => {
  const result = await moderateMessage('esto es una mierda')

  assert.equal(result.status, 'review')
  assert.ok(result.reasons.includes('taco'))
})

test('blocks severe harassment', async () => {
  const result = await moderateMessage('eres un gilipollas')

  assert.equal(result.status, 'blocked')
  assert.ok(result.reasons.includes('insulto grave'))
})

test('approves normal parking messages', async () => {
  const result = await moderateMessage('Hay plazas libres cerca de Plaza Mayor')

  assert.equal(result.status, 'approved')
})
