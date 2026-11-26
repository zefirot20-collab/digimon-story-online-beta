# Digimon Story Online - Prototipo

Prototipo jugable para navegador. El cliente funciona sin dependencias de ejecución; las herramientas de extracción usan Python, ndspy y Pillow mediante uv.

El inventario lee las cabeceras NDS y `extract:sprites` extrae hojas y animaciones localmente. Los recursos extraídos de ROM quedan para el prototipo local; consulta `ASSET_PIPELINE.md` antes de redistribuirlos.

## Ejecutar

```powershell
npm start
```

Abrir `http://localhost:3000`.

## Crear escenarios

El editor local de mapas usa las composiciones existentes, permite importar arte propio, montar capas, trazar la máscara caminable y colocar puntos de spawn/NPC/puentes/entradas. El selector recorre Nexo, sus interiores y los siete sectores. Sus ZIP conservan la carpeta `assets/world-maps` para revisar e incorporar el mapa elegido cuando tú lo decidas; el editor no publica en GitHub ni Render. Para abrirlo en otra ventana del navegador:

```powershell
npm run editor:scenes
```

Visita `http://127.0.0.1:4173`. La guía de edición y exportación está en [tools/SCENE_EDITOR.md](tools/SCENE_EDITOR.md).

La escena incluye movimiento continuo, cámara, siete regiones conectadas y encuentros por proximidad. Para editar cualquiera de las zonas con el editor local, aplicar cambios en caliente a una partida local o enviarlos a los testers mediante Render, consulta `tools/SCENE_EDITOR.md`. Para volver a generar las hojas de los cinco juegos y las secuencias reales de animación:

```powershell
npm run extract:sprites
```

La última exportación produjo 4.838 hojas desde las cinco ROM. La reconstrucción limpia del pipeline escribe en `assets/sheets_rebuilt/` y actualiza `assets/sprite-manifest.json`.

Inventario técnico de las ROM locales (sin extracción de recursos):

```powershell
npm run inventory
```

## Controles

- `WASD` o flechas: mover al Tamer.
- `E`: hablar con el Digimon cercano; el diálogo permite preguntar, conseguir pistas y proponer combate.
- `F2`: mostrar cajas de sprite, anclas de dibujo y coordenadas de cámara.
- `F3`: ver la máscara transitable del Nexo (blanco: recorrido permitido).
- Los Digimon conversan entre sí y tienen conductas propias por zona.
- El botón `♪` activa la banda sonora: exploración, combate y guardianes. La música empieza con el primer clic para respetar el bloqueo de autoplay del navegador.
- Técnicas, pistas de historia, inventario y progreso se guardan localmente en este prototipo.

## Preview de beta y multiplayer

El servidor admite `PORT`/`HOST`, expone `/healthz` y restringe los archivos públicos. `Dockerfile` y `render.yaml` preparan la beta. Las cuentas y el guardado están respaldados por PostgreSQL; la presencia de exploración sincroniza Tamers de la misma región por solicitudes HTTP periódicas. El movimiento no se transmite en tiempo real y no hay colisiones ni acciones sociales entre jugadores todavía.

La preparación y los pasos pendientes están en [BETA_MULTIPLAYER.md](docs/BETA_MULTIPLAYER.md). No desplegar recursos extraídos de ROM en un sitio público hasta aclarar los derechos de distribución.

El servicio Render fuerza `BETA_MODE=true`, genera un código de invitación y conecta PostgreSQL con `DATABASE_URL`. El código de invitación habilita el registro/inicio de sesión individual. Cada cuenta guarda su partida, compañero e inventario; las contraseñas se guardan como derivaciones `scrypt` y las sesiones como hashes de token. En beta, el selector solo muestra especies registradas y las herramientas de propietario quedan ocultas. Para desarrollo local con controles de propietario: `$env:BETA_MODE='false'; npm start`.

El botón **Novedades** lee `beta-updates.json` a través de `/api/beta/updates` y consulta cambios cada dos minutos. Para enviar una nota a todos los testers, agrega una entrada arriba de `items`, cambia `publishedAt` y aumenta `version` en `beta-updates.json`; si también cambió el cliente, actualiza el `dso-version` del `index.html`. Al desplegar la rama conectada, los testers ven la nota en el juego y un aviso para recargar cuando hay una build nueva.

El botón **Duelo** permite un PvP 1v1 por código de invitación, con turnos simultáneos y técnicas del catálogo validadas en el servidor. Es un modo de prueba sin ranking: las salas viven en memoria y no forman parte del guardado local.
