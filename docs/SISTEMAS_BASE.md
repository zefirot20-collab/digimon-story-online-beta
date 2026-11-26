# Bases de sistemas: inventario y Jogress

Este documento fija la primera arquitectura de progresión para que el prototipo pueda crecer hacia un MMORPG. La implementación actual es local y demostrativa; persistencia en servidor, comercio y sincronización entre jugadores necesitan backend.

## Inventario

- La mochila tiene 24 espacios por ahora. Un objeto apilable ocupa un espacio, independientemente de su cantidad; el peso y los límites de carga se dejan fuera hasta que exista una economía de objetos estable.
- Las categorías separan consumibles, materiales, equipo y almacén. La vista admite búsqueda, cantidad, rareza, inspector de detalle y acciones contextuales.
- El almacén acepta depósito de todos los materiales y permite retirarlos individualmente; el depósito conserva la pila por ID. El contrato persistente está versionado como `dso-inventory-v1`.
- Cada definición debe tener `id` estable, nombre localizado, categoría, rareza, pila máxima, icono, descripción y reglas de vinculación. La instancia del objeto guarda cantidad, propietario/alcance y procedencia; no se debe guardar la definición duplicada al migrar a datos de servidor.
- Las acciones de descarte, venta, desmantelado y transferencia necesitan confirmación y registro de auditoría una vez que los objetos tengan valor económico. Las primeras acciones jugables son curar al compañero fuera de combate, recuperar carga durante combate, activar el estabilizador de misión, equipar el chaleco y entregar materiales a NPCs.

### Colección y Digieggs (primera mecánica jugable)

- El primer compañero queda registrado como inicial. Las zonas generan encuentros con especies y afinidades elementales de la zona.
- Ganar contra una especie añade 50% a su escaneo. Al llegar al 100%, el jugador recibe un Digiegg de esa especie; si la mochila está llena, va al almacén.
- Eclosionar el huevo registra esa especie en la colección y habilita su sprite con nombre en el selector de compañero. El huevo usa el arte recortado de la hoja facilitada.
- Los ataques del selector salen de la lista propia de cada especie. Sus nombres, estadísticas, aptitud y resistencias vienen del catálogo Dawn/Dusk; tipos elementales de ataques se asignan por palabras del nombre o heredan el elemento de familia, así que falta validación contra la tabla binaria de movimientos antes de tratar esos tipos como canon.
- El registro contiene 359 especies nombradas de 397 espacios de la galería Dawn/Dusk. Los 38 IDs marcados `Undecided` siguen fuera del roster, sin nombres inventados. Los índices de sprites de otros juegos aún no están asociados a especies.

### Decisiones tomadas de las referencias

Tomamos tres patrones útiles: categorías dedicadas de materiales y acciones por lote (Lost Ark), separación entre mochila y almacenamiento (Lost Ark/Black Desert) y una cuadrícula compacta con inspector claro. Lost Ark documenta almacenamiento de materiales por categorías y selección por lote para desmantelar en sus [notas oficiales](https://www.playlostark.com/en-gb/news/articles/the-art-of-war-release-notes); su soporte también describe almacenamiento de roster para objetos que se comparten en esa plantilla ([guía oficial](https://help.playlostark.com/hc/en-us/articles/37831232504603-What-Are-Starter-Packs)). Black Desert diferencia espacios y peso de inventario en sus [paquetes oficiales](https://payment.naeu.playblackdesert.com/en-us/Pay/Package). No copiamos sus monetizaciones ni su volumen de subsistemas.

## Jogress

La fusión es irreversible y debe ser una transacción validada. Flujo previsto: seleccionar dos miembros del roster → resolver receta exacta y requisitos → previsualizar especie, etapa, atributo, habilidad heredada y coste → confirmar → consumir ambos insumos y costes de forma atómica → registrar el resultado y el historial.

El catálogo Dawn/Dusk registra especies, estadísticas, aptitud, resistencias y técnicas. Las etapas y rutas estándar/de armadura se conectaron a las tablas de Dawn/Dusk; Jogress/DNA y las asociaciones de especies de otras ROM siguen pendientes de validación.

Esquema objetivo de receta:

```json
{
  "id": "recipe-id",
  "ingredients": [{ "speciesId": "species-a", "stage": "..." }, { "speciesId": "species-b", "stage": "..." }],
  "resultSpeciesId": "species-result",
  "requirements": { "bond": 0, "tamerLevel": 0, "questIds": [] },
  "cost": [{ "itemId": "data-shard", "quantity": 0 }],
  "inheritanceRules": [],
  "source": "game-title / verified reference"
}
```

Las especies no deben inferirse por número de sprite: varios bancos y juegos pueden compartir índices. El roster del jugador también debe ser distinto del catálogo artístico. Antes de activar una receta se necesita poblar/validar especies y parejas, y definir si Jogress consume a los dos Digimon o los conserva como formas alternables.

## Historia y evolución

La crónica del prototipo conecta siete zonas explorables con una trama original: una transmisión nacida en una brecha digital empieza a replicar lugares y afectar servicios del mundo humano. Pradera → Ruinas de Kernel → Bosque Corrupto → Puerto de Comandos → Ciudad Reflejada → Reserva de Raíces → Paso Torrente. Cada episodio investiga un efecto distinto de la misma señal; el primer cierre narrativo jugable y sus objetos ya están integrados, los capítulos posteriores siguen como estructura de campaña.

### Campaña y primer capítulo: La señal bajo el muelle

La campaña tiene siete regiones con un capítulo cada una, un jefe por región y dos finales (`recalibrate` o `seal`). El primer capítulo es el que se juega al inicio; los siguientes se activan al cerrar el anterior.

- **Premisa:** una transmisión bajo los muelles del Nexo Central aparece también en los sistemas de comunicación del mundo humano. Iris, analista de señales, rastrea la emisión hasta Pradera de Datos.
- **NPC principal:** Iris entrega el encargo, cuenta el contexto y recibe los residuos; sus opciones cambian según el estado de la misión. Los NPC de servicios conservan sus roles de archivo, taller y tren.
- **Bucle:** hablar con Iris → ganar combates en Pradera y recoger 3 residuos de señal → entregar los materiales y recibir el Estabilizador → usarlo en Pradera → derrotar al Guardián de la Brecha → regresar a Iris y registrar el Núcleo de la Brecha.
- **Jefe:** entidad visible de la zona que queda quieta mientras la misión está activa; usa el sprite de la especie que ocupa ese punto del encuentro, pero recibe un nombre de historia, más HP, mayor potencia y música de jefe. Al bajar de la mitad de HP entra en sobrecarga y fortalece sus técnicas. Huir no cierra ni consume la misión.
- **Recompensas:** fragmentos y EXP por combate; residuo por encuentro normal en la Pradera; Núcleo de la Brecha por el jefe; chips y fragmentos por cerrar el capítulo.
- **Objetos iniciales con efecto:** Parche de recuperación (+30 HP fuera de combate), Celda nano (+1 carga y consume el turno en combate), Chaleco de exploración (DEF +4), Estabilizador de señal (revela al jefe en la zona correcta).
- **Persistencia:** con cuenta, el servidor es la fuente de verdad (`save_data`). Al cargar, el cliente reemplaza su copia local con el guardado del servidor. Sin cuenta, el progreso queda solo en el navegador. Los estados de misión, objetos y recompensas todavía se calculan en el cliente y deben moverse a transacciones autoritativas del servidor.

### Estructura para capítulos siguientes

Cada encargo declara `questId`, NPC inicial y de cierre, prerequisitos, pasos, región, condición de encuentro/jefe, recompensas y texto por estado. Los jefes se definen por ID de encuentro y estado persistente, no por una personalidad aleatoria. Los consumibles declaran fase de uso, objetivo, efecto, coste de turno y reglas de acumulación. Las recompensas deben ser idempotentes para evitar entregas duplicadas al reconectar.

La evolución estándar ya consulta 624 rutas y sus requisitos de la tabla Dawn/Dusk. Las 16 rutas de armadura consumen el Digiegg correspondiente y muestran nivel, estadísticas, vínculo y EXP que falten. La interfaz muestra porcentajes hacia cada requisito; cada victoria añade EXP de familia/especie y puntos para asignar a estadísticas. La asignación actual prepara el futuro gimnasio de Digimon. Los umbrales de ruta vienen del juego; la frecuencia de EXP, la asignación de puntos y los precios de DigiPlatino son ajustes de esta beta. Jogress/DNA se mantiene en pausa hasta tener recetas y consumo atómicos validados.

## Siguiente tramo

1. Hecho: progreso de EXP, puntos de estadísticas e historial de evoluciones por especie, guardado en servidor.
2. Parcial: el entrenamiento de estadísticas existe en la ficha de evolución. Falta el gimnasio para reajustar y previsualizar atributos y porcentajes.
3. Integrar Jogress/DNA y huevos de armadura desde tablas ROM completas, con transacciones seguras.
4. Completar la relación especie↔sprite para cada banco y ROM restante.
5. Trasladar inventario, roster y transacciones a autoridad del servidor para compartirlos entre testers. Pendiente.

## Estado del documento

Revisado el 25 de noviembre de 2026 contra el código de la versión beta.91. Si algo de este documento contradice el código, manda el código y corregí el documento.
