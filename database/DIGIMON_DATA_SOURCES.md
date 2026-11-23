# Catálogo Dawn/Dusk

`digimon_catalog.json` se construye emparejando, por nombre, las 397 entradas numeradas de `digimon_gallery_source.wiki` con las filas de `base_digimon_source.txt`. La galería aporta el nombre visible y el índice exacto del sprite; la tabla de investigación aporta estadísticas, resistencias y técnicas. Los nombres abreviados de la tabla están enlazados mediante alias explícitos en `tools/build_digimon_catalog.py`. El generador falla si falta una coincidencia, en vez de desplazar los nombres siguientes.

Comprobaciones de correspondencia: Chicchimon es #1, Agumon #25 y Chaosmon #397. Esta secuencia permite usar el mismo índice para la galería, el sprite del mapa y los datos del Digimon. La galería está descrita como 397 entradas en [Digimon World Dawn/Dusk Digimon Gallery](https://digimon.fandom.com/wiki/Digimon_World_Dawn_and_Dusk/Digimon_Gallery); los datos base proceden de [Digimon-World-Dawn-Dusk-Research-Notes](https://github.com/joaomlsantos/Digimon-World-Dawn-Dusk-Research-Notes).

Los elementos generales se derivan de la familia del registro (`DRAGON`, `AQUAN`, `BIRD`, `INSECTPLANT`, `MACHINE`, `DARK`, `HOLY`, `BEAST`). La tabla extraída no tipa cada técnica: cuando el nombre de una técnica sugiere claramente un elemento se aplica esa regla; las demás heredan el elemento de familia. Son reglas de diseño del prototipo, no afirmaciones sobre el triángulo elemental original.

Reconstruir con `npm run build:digimon-catalog`. Los iconos individuales de Digiegg se recortan desde la hoja aportada por el usuario con `npm run extract:digieggs`.
