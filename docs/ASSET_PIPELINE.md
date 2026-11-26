# Pipeline de sprites y animación

El cliente reproduce hojas PNG por índices de celda y usa las secuencias y duraciones leídas de cada banco NANR. El pipeline lee los formatos NDS Nitro, descomprime PAK y guarda una hoja por recurso visual.

## Extraer todos los bancos compatibles

Desde la raíz del proyecto:

```powershell
npm run extract:sprites
```

El comando procesa las cinco ROM locales y escribe:

- `assets/sheets_rebuilt/<juego>/*.png`: hojas reconstruidas con hasta cuatro celdas por fila; cada banco declara sus columnas reales.
- `assets/sprite-manifest.json`: tamaño de fotograma, orden de celdas, nombres de animación y duración en milisegundos.

Algunas ROM agrupan NCGR/NCLR/NCER/NANR en PAK; World DS usa archivos numerados; Dawn y Dusk guardan grupos de batalla en bloques de cinco entradas. El lector respeta los offsets reales de píxeles y paleta de los bloques Nitro, las unidades OAM de 32 bytes en gráficos de 8 bpp, las celdas NCER con límites y el prefijo comprimido propio de PAK v2. Todas las poses de una hoja conservan el mismo ancla.

## Cómo se reproduce cada animación

El manifiesto relaciona cada secuencia NANR con índices de celda y duración original a 60 Hz. Etiquetas como `wait00`, `atck00` y `dmge00` se usan como idle, ataque y daño. El cliente hace ping-pong cuando el modo de bucle original lo requiere.

Los identificadores de los bancos no incluyen nombres legibles de especie. El selector los muestra por juego e índice; los nombres del catálogo pueden añadirse después a `shared/data` sin alterar las hojas.

Algunos Digimon de batalla no tienen etiquetas NANR y exponen `CellAnime0/1/2`: en esos recursos se reproducen como espera, ataque y daño, respectivamente. El catálogo y el reproductor reconocen ambos esquemas para no perder los clips de Digimon World.

## Uso local de los recursos

Las hojas se extrajeron de las ROM disponibles en esta carpeta para el prototipo local. El registro indica el origen y que el permiso de redistribución no está establecido; no empaquetar los PNG en una distribución pública sin aclarar esos derechos.

## Escenarios de batalla por zona

`tools/extract_battle_stages.py` también lee los paquetes NCGR/NCLR/NSCR de `dat/btmap` y exporta un panel de 256×128 para Pradera (`10a`), Ruinas (`15a`), Bosque Corrupto (`36a`) y Puerto (`18a`). El juego usa esas placas de ROM como fondo de combate según la región.

## Avatares del Tamer

Los bancos `field0` de Dawn/Dusk tienen retratos de personajes, no hojas caminables del protagonista que el prototipo pueda reproducir directamente. La selección ya usa el héroe y la heroína caminables de la hoja local aportada para Digimon World DS. Para incorporar protagonistas de otros juegos hay que encontrar y decodificar sus formatos de actor; no confundir retratos con sprites de Digimon.

La hoja local aportada por el usuario para `Digimon World DS` incluye los protagonistas masculino y femenino con ciclos de caminata en cuatro orientaciones. `assets/characters/dwds-hero-*-walk.png` conserva los fotogramas del recurso y elimina los fondos planos; `character-ui.js` y `drawTamer()` usan esos cuadros en el selector y el mapa. La licencia del recorte aportado no se verificó; mantenerlo en el prototipo local y aclarar derechos antes de redistribuirlo.

La segunda lámina aportada se procesa con `npm run extract:tamers`. El extractor genera 34 candidatos NPC con tres cuadros por cuatro orientaciones; el juego los deja elegir como protagonistas sin inventar el nombre del título de origen. Los extractos están en `assets/characters/npc-candidates/`. La lámina incluye crédito de terceros, por lo que los archivos derivados son para el prototipo local hasta aclarar su redistribución.

## Separar criaturas de efectos de batalla

El banco de Digimon World DS incluye recursos no seleccionables desde el índice 256 en adelante; el banco Dawn/Dusk también tiene un emblema en el índice 0. El selector y la elección de enemigo filtran esas entradas gráficas en vez de tratarlas como Digimon.

En Dawn/Dusk, el factor de índice de tile 8bpp se lee del campo `mappingType1` del NCGR. Los valores 0x20 y 0x30 requieren factores 2 y 4, respectivamente; aplicar siempre el factor 2 fragmentaba las celdas de varios Digimon grandes.

El zoom del mapa afecta a la cámara y mantiene los tamaños del mundo en coordenadas originales. Se cambia con los controles `−/+`, la rueda del mouse, `+/-` o `0` para volver a 100 %.

## Efectos de combate generados

`assets/battle-vfx/` contiene una lámina de 16 efectos pixel art y `assets/battle-vfx/icons/` una lámina de 16 iconos de interfaz, ambas generadas con SpriteCook y recortadas por celda. Cada manifiesto guarda el proyecto y el asset de origen; `tools/slice_battle_vfx.py` vuelve a generar ambos juegos de PNG desde sus cuadrículas 4×4. El selector muestra el icono del tipo junto a cada técnica; los golpes fuertes, críticos, débiles y bloqueados ajustan el efecto y muestran su multiplicador en un cartel flotante.
