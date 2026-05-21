const test = require('node:test')
const assert = require('node:assert/strict')
const { madridDistricts, municipalities, rooms } = require('./madridZones')

test('covers Madrid official district and neighborhood structure', () => {
  assert.equal(madridDistricts.length, 21)
  assert.equal(municipalities.length, 179)
  assert.equal(rooms.length, 309)
  assert.ok(
    rooms.some(
      (room) =>
        room.municipality === 'Madrid' &&
        room.district === 'Centro' &&
        room.neighborhood === 'Sol',
    ),
  )
  assert.ok(
    rooms.some(
      (room) =>
        room.municipality === 'Madrid' &&
        room.district === 'Barajas' &&
        room.neighborhood === 'Corralejos',
    ),
  )
  assert.ok(rooms.some((room) => room.municipalityId === 'alcala-de-henares'))
})

test('keeps every neighborhood room id unique', () => {
  const roomIds = new Set(rooms.map((room) => room.roomId))
  assert.equal(roomIds.size, rooms.length)
})
