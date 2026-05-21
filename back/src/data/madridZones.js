const municipalityDataset = require('./madridMunicipalities.json')

const madridDistricts = [
  {
    code: '01',
    name: 'Centro',
    neighborhoods: ['Palacio', 'Embajadores', 'Cortes', 'Justicia', 'Universidad', 'Sol'],
  },
  {
    code: '02',
    name: 'Arganzuela',
    neighborhoods: [
      'Imperial',
      'Acacias',
      'Chopera',
      'Legazpi',
      'Delicias',
      'Palos de la Frontera',
      'Atocha',
    ],
  },
  {
    code: '03',
    name: 'Retiro',
    neighborhoods: ['Pacifico', 'Adelfas', 'Estrella', 'Ibiza', 'Los Jeronimos', 'Nino Jesus'],
  },
  {
    code: '04',
    name: 'Salamanca',
    neighborhoods: ['Recoletos', 'Goya', 'Fuente del Berro', 'Guindalera', 'Lista', 'Castellana'],
  },
  {
    code: '05',
    name: 'Chamartin',
    neighborhoods: ['El Viso', 'Prosperidad', 'Ciudad Jardin', 'Hispanoamerica', 'Nueva Espana', 'Castilla'],
  },
  {
    code: '06',
    name: 'Tetuan',
    neighborhoods: ['Bellas Vistas', 'Cuatro Caminos', 'Castillejos', 'Almenara', 'Valdeacederas', 'Berruguete'],
  },
  {
    code: '07',
    name: 'Chamberi',
    neighborhoods: ['Gaztambide', 'Arapiles', 'Trafalgar', 'Almagro', 'Rios Rosas', 'Vallehermoso'],
  },
  {
    code: '08',
    name: 'Fuencarral-El Pardo',
    neighborhoods: [
      'El Pardo',
      'Fuentelarreina',
      'Penagrande',
      'Pilar',
      'La Paz',
      'Valverde',
      'Mirasierra',
      'El Goloso',
    ],
  },
  {
    code: '09',
    name: 'Moncloa-Aravaca',
    neighborhoods: [
      'Casa de Campo',
      'Arguelles',
      'Ciudad Universitaria',
      'Valdezarza',
      'Valdemarin',
      'El Plantio',
      'Aravaca',
    ],
  },
  {
    code: '10',
    name: 'Latina',
    neighborhoods: [
      'Los Carmenes',
      'Puerta del Angel',
      'Lucero',
      'Aluche',
      'Campamento',
      'Cuatro Vientos',
      'Aguilas',
    ],
  },
  {
    code: '11',
    name: 'Carabanchel',
    neighborhoods: ['Comillas', 'Opanel', 'San Isidro', 'Vista Alegre', 'Puerta Bonita', 'Buenavista', 'Abrantes'],
  },
  {
    code: '12',
    name: 'Usera',
    neighborhoods: ['Orcasitas', 'Orcasur', 'San Fermin', 'Almendrales', 'Moscardo', 'Zofio', 'Pradolongo'],
  },
  {
    code: '13',
    name: 'Puente de Vallecas',
    neighborhoods: ['Entrevias', 'San Diego', 'Palomeras Bajas', 'Palomeras Sureste', 'Portazgo', 'Numancia'],
  },
  {
    code: '14',
    name: 'Moratalaz',
    neighborhoods: ['Pavones', 'Horcajo', 'Marroquina', 'Media Legua', 'Fontarron', 'Vinateros'],
  },
  {
    code: '15',
    name: 'Ciudad Lineal',
    neighborhoods: [
      'Ventas',
      'Pueblo Nuevo',
      'Quintana',
      'La Concepcion',
      'San Pascual',
      'San Juan Bautista',
      'Colina',
      'Atalaya',
      'Costillares',
    ],
  },
  {
    code: '16',
    name: 'Hortaleza',
    neighborhoods: ['Palomas', 'Piovera', 'Canillas', 'Pinar del Rey', 'Apostol Santiago', 'Valdefuentes'],
  },
  {
    code: '17',
    name: 'Villaverde',
    neighborhoods: [
      'Villaverde Alto - Casco Historico de Villaverde',
      'San Cristobal',
      'Butarque',
      'Los Rosales',
      'Los Angeles',
    ],
  },
  {
    code: '18',
    name: 'Villa de Vallecas',
    neighborhoods: ['Casco Historico de Vallecas', 'Santa Eugenia', 'Ensanche de Vallecas'],
  },
  {
    code: '19',
    name: 'Vicalvaro',
    neighborhoods: ['Casco Historico de Vicalvaro', 'Valdebernardo', 'Valderrivas', 'El Canaveral'],
  },
  {
    code: '20',
    name: 'San Blas-Canillejas',
    neighborhoods: ['Simancas', 'Hellin', 'Amposta', 'Arcos', 'Rosas', 'Rejas', 'Canillejas', 'El Salvador'],
  },
  {
    code: '21',
    name: 'Barajas',
    neighborhoods: ['Alameda de Osuna', 'Aeropuerto', 'Casco Historico de Barajas', 'Timon', 'Corralejos'],
  },
]

function slugify(value) {
  return String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

function formatMunicipalityName(name) {
  const rawName = String(name).trim()
  const match = rawName.match(/^(.*) \((El|La|Los|Las)\)$/)
  if (!match) {
    return rawName
  }

  return `${match[2]} ${match[1]}`.trim()
}

const municipalities = municipalityDataset.data
  .map((item) => ({
    id: slugify(formatMunicipalityName(item.municipio_nombre)),
    code: item.municipio_codigo,
    ineCode: item.municipio_codigo_ine,
    name: formatMunicipalityName(item.municipio_nombre),
    statisticalZone: item.nuts4_nombre,
    statisticalZoneCode: item.nuts4_codigo,
  }))
  .sort((a, b) => {
    if (a.id === 'madrid') {
      return -1
    }

    if (b.id === 'madrid') {
      return 1
    }

    return a.name.localeCompare(b.name, 'es')
  })

const madridMunicipality = municipalities.find((municipality) => municipality.id === 'madrid')

const madridCityRooms = madridDistricts.flatMap((district) =>
  district.neighborhoods.map((neighborhood, index) => ({
    roomId: `madrid-madrid-${slugify(district.name)}-${slugify(neighborhood)}`,
    communityId: 'madrid',
    community: 'Comunidad de Madrid',
    provinceId: 'madrid',
    province: 'Madrid',
    municipalityId: 'madrid',
    municipalityCode: madridMunicipality?.code || '079',
    municipality: 'Madrid',
    statisticalZone: madridMunicipality?.statisticalZone || 'Madrid Municipio',
    statisticalZoneCode: madridMunicipality?.statisticalZoneCode || '01',
    roomType: 'neighborhood',
    districtId: slugify(district.name),
    districtCode: district.code,
    district: district.name,
    neighborhoodId: slugify(neighborhood),
    neighborhoodCode: `${district.code}${index + 1}`,
    neighborhood,
  })),
)

const municipalRooms = municipalities
  .filter((municipality) => municipality.id !== 'madrid')
  .map((municipality) => ({
    roomId: `madrid-${municipality.id}-general`,
    communityId: 'madrid',
    community: 'Comunidad de Madrid',
    provinceId: 'madrid',
    province: 'Madrid',
    municipalityId: municipality.id,
    municipalityCode: municipality.code,
    municipality: municipality.name,
    statisticalZone: municipality.statisticalZone,
    statisticalZoneCode: municipality.statisticalZoneCode,
    roomType: 'municipality',
    districtId: 'municipio',
    districtCode: municipality.code,
    district: 'Todo el municipio',
    neighborhoodId: 'general',
    neighborhoodCode: `${municipality.code}-general`,
    neighborhood: 'Canal general',
  }))

const rooms = [...madridCityRooms, ...municipalRooms]

module.exports = { madridDistricts, municipalities, rooms }
