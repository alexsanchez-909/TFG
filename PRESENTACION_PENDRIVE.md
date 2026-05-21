# Presentacion desde pendrive

## Orden recomendado

1. Copia la carpeta completa `TFG` al pendrive.
2. Comprueba que existe `back/.env`.
3. En el ordenador de presentacion, ejecuta `00_COMPROBAR_NODE.bat`.
4. Si no estan las dependencias o algo falla, ejecuta `01_INSTALAR_DEPENDENCIAS.bat`.
5. Abre `02_INICIAR_BACKEND.bat` y deja esa ventana abierta.
6. Abre `03_INICIAR_FRONTEND.bat` y deja esa ventana abierta.
7. Abre `04_ABRIR_APP.bat`.

La app se abre en:

```txt
http://localhost:5173
```

## Muy importante

- El ordenador necesita Node.js instalado. Si no puedes instalar nada alli, hay que llevar Node portable en el pendrive.
- Para login, usuarios, coche guardado, plaza guardada y chat necesitas MongoDB.
- Lo mas practico es usar MongoDB Atlas en `back/.env`; asi solo necesitas internet.
- Si `back/.env` apunta a `mongodb://127.0.0.1:27017/ParKing`, entonces el ordenador de presentacion necesita MongoDB instalado y arrancado.
- No borres `front/node_modules` ni `back/node_modules` del pendrive si quieres evitar instalar dependencias alli.

## Prueba antes de presentar

Haz esta prueba completa en el ordenador de presentacion, si puedes:

1. Registrar o iniciar sesion.
2. Guardar datos del coche.
3. Guardar ubicacion del coche.
4. Cerrar sesion.
5. Entrar con otro usuario y comprobar que no aparece la plaza del anterior.
6. Entrar al chat.

## Plan B

Si internet falla, el mapa puede seguir mostrando datos de respaldo, pero:

- MongoDB Atlas no funcionara sin internet.
- La ruta calle a calle por OSRM puede fallar, aunque hay estimacion por distancia.
- La API oficial de parkings de Madrid puede fallar, pero la app tiene respaldo local.
