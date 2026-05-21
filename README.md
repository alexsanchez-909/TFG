# ParKing Madrid

Proyecto full-stack dividido en `front` y `back` para buscar aparcamiento en Madrid, guardar donde has aparcado, estimar una ruta de vuelta y participar en chats por barrio.

## Arranque

Backend:

```bash
cd back
npm install
npm run dev
```

Frontend:

```bash
cd front
npm install
npm run dev
```

Por defecto el frontend usa `http://localhost:4000` como API. Si cambias el puerto del backend, crea `front/.env` con:

```bash
VITE_API_URL=http://localhost:4000
```

## Funciones incluidas

- Mapa con Leaflet y marcadores oficiales del Ayuntamiento de Madrid.
- Filtros por precio, plazas libres, cubierta, cargador electrico, seguridad y 24h.
- Aparcamientos rotacionales con ocupacion en tiempo real, tarifas y servicios.
- Aparcamientos disuasorios municipales como opcion gratuita/park and ride.
- Fallback a datos demo de Madrid cuando la API oficial no responde o no hay resultados en la zona.
- Guardado local de la plaza donde has aparcado.
- Ruta calle a calle hacia el coche con OSRM y fallback por distancia estimada.
- Chat solo para Comunidad de Madrid, con 179 municipios; Madrid capital mantiene 21 distritos y 131 barrios oficiales, y el resto de municipios tienen canal municipal.
- Moderacion por reglas y cola de revision.
- Moderacion con IA opcional mediante `OPENAI_API_KEY`.

## Moderacion con IA

Copia `back/.env.example` a `back/.env` y configura:

```bash
AI_MODERATION_ENABLED=true
OPENAI_API_KEY=tu_api_key
OPENAI_MODERATION_MODEL=omni-moderation-latest
```

Si no hay clave, el backend sigue funcionando con moderacion local por reglas.

## Datos de parking

La ruta `GET /api/parkings` consulta la API REST oficial de aparcamientos rotacionales de Madrid:

```txt
https://servayto.madrid.es/MTPAR_RSINFO/restInfoParking/listParking?language=ES
https://servayto.madrid.es/MTPAR_RSINFO/restInfoParking/detailParking?id=5&family=001&date=YYYY-MM-DDTHH:mm:ss&language=ES
```

Tambien mezcla el JSON oficial de aparcamientos disuasorios municipales para cubrir busqueda gratuita/park and ride. El backend cachea listado, detalles y disuasorios para evitar llamadas repetidas en cada recarga.
