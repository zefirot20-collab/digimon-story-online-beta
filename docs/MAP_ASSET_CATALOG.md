# Catálogo de recursos para mapas y escenarios

Inventario de las ROM locales y de los recursos que el prototipo ya exportó. Los identificadores numéricos se mantienen tal como aparecen en los archivos; todavía no se les asignan nombres de lugares si no están verificados.

## Recursos listos para ver

`assets/battle-stages/` contiene cinco imágenes de escenario ya extraídas: arena de entrenamiento, pradera, ruinas, bosque corrupto y puerto. Hoy se usan en el fondo del combate. Son fondos completos, no una biblioteca de objetos sueltos para explorar.

Vista previa de cinco componentes originales de mapa Dawn (`.c` gráficos, `.p` paleta, `.s` disposición de tiles):

| ID de origen | Qué se ve en la composición |
| --- | --- |
| `10a` | Pasarelas y construcciones sobre agua |
| `10b` | Techo, barandas y detalles de borde del conjunto `10` |
| `15a` | Estructuras elevadas de ladrillo y plataformas |
| `18a` | Complejo de plataformas y edificios |
| `36a` | Pasarela elevada y módulos de arquitectura |

Estos son componentes de mapa 2D compuestos desde tiles, no sprites de Digimon. Son candidatos concretos para convertir en áreas jugables o piezas de entorno.

## Bibliotecas de mapas en las ROM

| Juego | Paquete de mapas `dat/map` | Composiciones `.c/.p/.s` | Paquetes técnicos `.0t/.a/.d` | Recursos `dat/btmap` |
| --- | ---: | ---: | ---: | ---: |
| Digimon World: Dawn | 2,397 archivos | 534 grupos | 265 grupos | 806 archivos |
| Digimon World: Dusk | 2,397 archivos | 534 grupos | 265 grupos | 806 archivos |
| Digimon World DS | 1,849 archivos | 412 grupos | 204 grupos | 715 archivos |

Cada grupo `.c/.p/.s` se puede decodificar como gráficos de tiles, paleta y mapa de pantalla. Los archivos `.0t/.a/.d` son datos auxiliares asociados; aún no están decodificados, así que no los cuento como arte visible. `dat/btmap` tiene recursos de escenario de batalla; cuatro de sus composiciones ya alimentan escenarios del prototipo.

## Efectos y sprites: no confundirlos con objetos de mapa

- `dat/bgeff` de Dawn contiene **4,262 archivos**, organizados en **217 grupos de efecto**: 1,323 bloques gráficos `cN`, 217 paletas `p`, 2,505 pantallas/fotogramas `sN` y 217 bloques de secuencia `d`. Incluye animaciones originales de batalla; aún no están exportadas ni conectadas al combate. Es la fuente prioritaria para sustituir los proyectiles dibujados por código.
- `assets/sheets_rebuilt/` reúne **4,838 hojas PNG** del pipeline actual: principalmente Digimon y personajes animados. No es una colección organizada de muebles, rocas o decoración de mapa.
- `assets/characters/` contiene personajes y candidatos a NPC; pueden poblar zonas como habitantes, pero no son utilería del escenario.
- `assets/digieggs/` son ocho iconos y una lámina de referencia; sirven para inventario y mecánicas, no para construir mapas.

## Cómo se construye el mapa actual

**Decisión (2026-11-26):** las cinco regiones salvajes (Pradera, Ruinas, Bosque Corrupto, Puerto y Ciudad) se mantienen procedurales (la geometría y los caminos siguen generándose por código). Para el suelo se usan tiles de 64 px extraídos de `assets/map-objects/*/atlas` (pasto, arena, piedra) guardados en `assets/terrain-tiles/` con su `manifest.json`; cada región los combina con un tono propio. Los archivos `field-*` que no existen están listados en `UNAVAILABLE_SCENE_ART` (`game.js`) para no pedirlos.

Las cinco regiones salvajes se dibujan en `game.js` con terreno procedural de 80×56 tiles y una lista limitada de árboles, rocas, cristales, ruinas, muelles y balizas dibujados con primitivas. Los 5 fondos extraídos se reservan para la arena de combate. El Nexo Central ahora usa composiciones extraídas de `dat/map`; sus capas visuales todavía no traen las colisiones originales, que se definen para el prototipo.

## Orden de trabajo recomendado

1. Exportar hojas de vista previa de los 534 grupos Dawn/Dusk y 412 de World DS para separar zonas completas, techos, puentes, interiores y piezas reutilizables.
2. Elegir en conjunto qué fondos completos se convierten en zonas y qué props se recortan para el mapa 2D actual.
3. Decodificar los datos auxiliares de colisión y conexiones antes de reutilizar mapas como zonas transitables.
4. Exportar `dat/bgeff` y mapear sus secuencias a elemento/ataque para volver a usar los efectos originales en combate.

Los conteos se obtuvieron leyendo las tablas FAT/FNT de las ROM locales. Los nombres visuales de los cinco ejemplos describen lo que muestra el render; no son nombres oficiales de mapa.

## Nexo Central

La plaza de Tamers usa el grupo 16a/16b y el andén sobre el agua usa 10a/10b; los interiores usan 6a/6b y 7a/7b. Los nombres describen el uso elegido, no nombres oficiales de los mapas. `tools/extract_spawn_hub.py` conserva el PNG compuesto y exporta para el grupo 10 las capas separadas `nexo-central-ground.png` y `nexo-central-foreground.png`. El cliente dibuja el terreno primero y el techo/barandas después de los personajes, para que la escena tenga profundidad. `nexo-central-walkmask.png` se genera desde superficies trazadas y nombradas en `tools/build_nexo_walkmask.py`: muelles, pasarelas, escaleras y andén. Una verificación de conectividad asegura que spawn, entradas, NPC y tren se alcancen desde la misma malla; puntos de agua conocidos deben permanecer bloqueados.

## Centro de Tamers (Nexo Central) generado

Desde beta.95 el Nexo se genera con `tools/generate_nexo_central.py`: arte (`assets/world-maps/nexo-central.png`) y máscara de colisión (`nexo-central-walkmask.png`) salen de la misma geometría. Es arte original con estilo de DS (contornos, sombreado en tres tonos), no copia de sprites de la ROM. Las capas `ground` y `foreground` anteriores se eliminaron. Las coordenadas de puntos de interés están en `HUB_*` de `game.js` y deben coincidir con el generador.
