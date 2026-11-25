# Catálogo Dawn/Dusk

`digimon_catalog.json` se construye emparejando, por nombre, las 397 entradas numeradas de `digimon_gallery_source.wiki` con las filas de `base_digimon_source.txt`. La galería aporta el nombre visible y el índice exacto del sprite; la tabla de investigación aporta estadísticas, resistencias y técnicas. Los nombres abreviados de la tabla están enlazados mediante alias explícitos en `tools/build_digimon_catalog.py`. El generador falla si falta una coincidencia, en vez de desplazar los nombres siguientes.

Comprobaciones de correspondencia: Chicchimon es #1, Agumon #25 y Chaosmon #397. Esta secuencia permite usar el mismo índice para la galería, el sprite del mapa y los datos del Digimon. La galería está descrita como 397 entradas en [Digimon World Dawn/Dusk Digimon Gallery](https://digimon.fandom.com/wiki/Digimon_World_Dawn_and_Dusk/Digimon_Gallery); los datos base proceden de [Digimon-World-Dawn-Dusk-Research-Notes](https://github.com/joaomlsantos/Digimon-World-Dawn-Dusk-Research-Notes).

Los elementos generales se derivan de la familia del registro (`DRAGON`, `AQUAN`, `BIRD`, `INSECTPLANT`, `MACHINE`, `DARK`, `HOLY`, `BEAST`). La tabla extraída no tipa cada técnica: cuando el nombre de una técnica sugiere claramente un elemento se aplica esa regla; las demás heredan el elemento de familia. Son reglas de diseño del prototipo, no afirmaciones sobre el triángulo elemental original.

Reconstruir con `npm run build:digimon-catalog`. Los iconos individuales de Digiegg se recortan desde la hoja aportada por el usuario con `npm run extract:digieggs`.

## Evoluciones estándar y de armadura

`digimon_evolutions.json` relaciona especies por `sourceId` y registra las 624 rutas estándar y 16 rutas de armadura encontradas en las tablas de Digimon World: Dawn/Dusk. Sus requisitos mantienen los valores de nivel, estadísticas, aptitud, vínculo, EXP de familia y especie, registro de Digimon y Digiegg. El catálogo conserva los nombres visibles y las etapas del juego.

La transcripción de rutas estándar y el análisis de rutas de armadura proceden de [Digimon World Dawn/Dusk Research Notes](https://github.com/joaomlsantos/Digimon-World-Dawn-Dusk-Research-Notes), en particular sus archivos `digivolution_standard_hex_parsed.txt`, `digivolution_conditions_parsed.txt`, `digivolution_addresses.txt`, `dna digivolution research.txt` e `item_ids.txt`. La tabla local de aptitud se incorpora desde `base_digimon_source.txt`.

La beta guarda estadísticas y experiencia de evolución. Cada victoria otorga EXP de familia según la familia del rival, EXP de especie para el compañero activo y puntos para asignar a ATQ, DEF, ESP o VEL. Estos ritmos y los precios de DigiPlatino de los Digieggs son ajustes del prototipo; las rutas y umbrales proceden de Dawn/Dusk. Jogress/DNA se mantiene como sistema separado hasta integrar y validar sus recetas completas.
