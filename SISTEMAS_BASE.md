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
- Los ataques del selector salen de la lista propia de cada especie. Sus nombres, estadísticas y resistencias vienen del catálogo Dawn/Dusk; tipos elementales de ataques se asignan por palabras del nombre o heredan el elemento de familia, así que falta validación contra la tabla binaria de movimientos antes de tratar esos tipos como canon. La etapa evolutiva queda sin marcar hasta verificar el campo binario correcto.
- El registro contiene 359 especies nombradas de 397 espacios de la galería Dawn/Dusk. Los 38 IDs marcados `Undecided` siguen fuera del roster, sin nombres inventados. Los índices de sprites de otros juegos aún no están asociados a especies.

### Decisiones tomadas de las referencias

Tomamos tres patrones útiles: categorías dedicadas de materiales y acciones por lote (Lost Ark), separación entre mochila y almacenamiento (Lost Ark/Black Desert) y una cuadrícula compacta con inspector claro. Lost Ark documenta almacenamiento de materiales por categorías y selección por lote para desmantelar en sus [notas oficiales](https://www.playlostark.com/en-gb/news/articles/the-art-of-war-release-notes); su soporte también describe almacenamiento de roster para objetos que se comparten en esa plantilla ([guía oficial](https://help.playlostark.com/hc/en-us/articles/37831232504603-What-Are-Starter-Packs)). Black Desert diferencia espacios y peso de inventario en sus [paquetes oficiales](https://payment.naeu.playblackdesert.com/en-us/Pay/Package). No copiamos sus monetizaciones ni su volumen de subsistemas.

## Jogress

La fusión es irreversible y debe ser una transacción validada. Flujo previsto: seleccionar dos miembros del roster → resolver receta exacta y requisitos → previsualizar especie, etapa, atributo, habilidad heredada y coste → confirmar → consumir ambos insumos y costes de forma atómica → registrar el resultado y el historial.

El catálogo extraído de ROM contiene imágenes/animaciones de varios juegos; el catálogo de datos Dawn/Dusk ya registra especies, estadísticas, resistencias y técnicas. Aún no hay etapas evolutivas validadas, recetas Jogress verificadas ni asociaciones fiables de especies para las otras ROM, así que la pantalla no declara compatibilidad ni consume recursos.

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

### Primer capítulo jugable: La señal bajo el muelle

- **Premisa:** una transmisión bajo los muelles del Nexo Central aparece también en los sistemas de comunicación del mundo humano. Iris, analista de señales, rastrea la emisión hasta Pradera de Datos.
- **NPC principal:** Iris entrega el encargo, cuenta el contexto y recibe los residuos; sus opciones cambian según el estado de la misión. Los NPC de servicios conservan sus roles de archivo, taller y tren.
- **Bucle:** hablar con Iris → ganar combates en Pradera y recoger 3 residuos de señal → entregar los materiales y recibir el Estabilizador → usarlo en Pradera → derrotar al Guardián de la Brecha → regresar a Iris y registrar el Núcleo de la Brecha.
- **Jefe:** entidad visible de la zona que queda quieta mientras la misión está activa; usa el sprite de la especie que ocupa ese punto del encuentro, pero recibe un nombre de historia, más HP, mayor potencia y música de jefe. Al bajar de la mitad de HP entra en sobrecarga y fortalece sus técnicas. Huir no cierra ni consume la misión.
- **Recompensas:** fragmentos y EXP por combate; residuo por encuentro normal en la Pradera; Núcleo de la Brecha por el jefe; chips y fragmentos por cerrar el capítulo.
- **Objetos iniciales con efecto:** Parche de recuperación (+30 HP fuera de combate), Celda nano (+1 carga y consume el turno en combate), Chaleco de exploración (DEF +4), Estabilizador de señal (revela al jefe en la zona correcta).
- **Persistencia:** el estado de capítulo se guarda junto al progreso local; inventario y progreso de historia siguen siendo locales. Para compartir progreso entre testers, los estados de misión, objetos y recompensas deben moverse a transacciones autoritativas del servidor.

### Estructura para capítulos siguientes

Cada encargo declara `questId`, NPC inicial y de cierre, prerequisitos, pasos, región, condición de encuentro/jefe, recompensas y texto por estado. Los jefes se definen por ID de encuentro y estado persistente, no por una personalidad aleatoria. Los consumibles declaran fase de uso, objetivo, efecto, coste de turno y reglas de acumulación. Las recompensas deben ser idempotentes para evitar entregas duplicadas al reconectar.

La dirección de la evolución combina los sistemas del documento base: **Dominio evolutivo** (nivel, entrenamiento y ramas), **Afinidad** (vínculo ganado en combate y misiones), **Investigación de datos** (materiales y escaneos) y evolución/Jogress como hitos de historia. Propuesta de coste para revisar con balance:

| Hito | Requisitos iniciales propuestos |
| --- | --- |
| Campeón | Digimon nivel 5, vínculo 50, Tamer nivel 3, Capítulo 2 y 5 Fragmentos de datos |
| Definitivo | Digimon nivel 20, vínculo 70, Tamer nivel 10, Capítulo 3, 10 Fragmentos y 3 Chips Kernel |
| Mega | Digimon nivel 40, vínculo 90, Tamer nivel 20, Capítulo 4 y un Núcleo Mega de misión |
| Jogress | Dos Digimon del roster, receta exacta validada, vínculo 60 de cada uno, Capítulo 3 y Núcleo Jogress; forma temporal cooperativa, sin destruir los originales |

Son umbrales de diseño de este proyecto, no reglas canónicas de las ROM. La pantalla muestra cada condición cumplida o pendiente. El prototipo registra vínculo (+12 por victoria) y etapa de campaña, pero aún no cambia la especie: faltan roster real, registro canónico de especies, selección de ramas y datos gráficos de las formas evolucionadas. La portada narrativa se compone con el escenario y sprite compañero disponible; una ilustración original pintada del Tamer requiere producirse como asset aparte.

## Siguiente tramo

1. Completar la relación especie↔sprite para cada banco y ROM restante.
2. Traducir y validar los 359 nombres, etapas, técnicas y tipos elementales con datos ROM y fuentes por juego.
3. Crear instancias persistentes de Digimon con nivel, estadísticas, vínculo, técnicas aprendidas, evolución y estado de equipo.
4. Cargar recetas Jogress con fuentes verificables y validar duplicados y requisitos.
5. Añadir equipo real, presets y estadísticas derivadas, separando equipo personal de colección.
6. Mover inventario, roster y transacciones a autoridad del servidor antes de comercio, intercambio o economía compartida.
