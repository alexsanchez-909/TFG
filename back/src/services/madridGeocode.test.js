const test = require('node:test')
const assert = require('node:assert/strict')
const { resolveLocalMadridPlace, normalizeMadridSearchText } = require('./madridGeocode')

test('resolves Madrid zones and streets without accents', () => {
  const neighborhood = resolveLocalMadridPlace('Malasana')
  const street = resolveLocalMadridPlace('Calle Alcala')

  assert.equal(neighborhood.label, 'Malasana')
  assert.equal(neighborhood.type, 'Barrio')
  assert.equal(street.label, 'Calle Alcala')
  assert.equal(street.type, 'Calle')
})

test('matches accented user searches against ascii place aliases', () => {
  const place = resolveLocalMadridPlace('Malasaña')

  assert.equal(place.label, 'Malasana')
})

test('normalizes punctuation and accents for local search', () => {
  assert.equal(normalizeMadridSearchText('  Plaza de España!! '), 'plaza de espana')
})
