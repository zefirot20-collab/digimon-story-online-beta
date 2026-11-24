# Editor local de escenarios

Inicia el editor desde la raíz del proyecto:

```powershell
npm run editor:scenes
```

Abre `http://127.0.0.1:4173` en el navegador. El servidor escucha solo en tu equipo. El selector **Mapa a editar** permite trabajar sobre Nexo Central, los dos interiores y los siete sectores; cada mapa conserva su borrador local por separado.

## Flujo de trabajo

1. Usa **Fondo** sobre una pieza de la biblioteca o importa arte PNG/WebP y **Usar arte seleccionado como base**.
2. Añade elementos al lienzo y elige su capa: suelo, objetos o frente/techos. Selecciona y arrastra; el inspector permite ajustar posición y tamaño.
3. En el panel **Pintar por dónde camina el Tamer** sigue los tres pasos. **Caminar** pinta verde lo transitable; **Bloquear** quita el verde de mar, agua, paredes y muebles. El lienzo carga la máscara actual del mapa; **Bloquear todo** permite rehacerla desde cero. Solo deja verde sobre puentes, escaleras y suelo firme.
4. Añade puntos de spawn, NPC, entrada, puente, portal o señal desde el selector y **＋ Punto**.
5. En otra terminal de PowerShell inicia el juego local con `$env:BETA_MODE='false'; $env:HOST='127.0.0.1'; npm start`. **Aplicar al juego local** escribe las capas y la máscara en este proyecto; la partida abierta en `localhost` recarga el mapa automáticamente. **Enviar a testers** solicita confirmación y envía solo los archivos de la zona seleccionada a `main`; Render despliega la beta automáticamente. **Descargar ZIP** prepara un paquete manual. **Guardar proyecto** descarga el editable JSON.

La biblioteca **Piezas para construir mapas** abre atlas recortables de fragmentos de 64 × 64 px extraídos de los bancos de mapas de World DS, Dawn y Dusk. Cada clic en una celda agrega esa pieza al lienzo; busca por juego, número de mapa o filtro. También aparecen todos los PNG de mapas y escenarios dentro de `assets/world-maps/` y `assets/battle-stages/` como referencias. Para reconstruir los atlas desde las ROM locales: `npm run extract:map-objects`.

Se agregaron **Bosque de Raíces** y **Paso del Torrente** a la lista de mapas del juego y del editor. Están compuestos desde los mapas 70 y 72 de *Digimon World Dawn* a 2560 × 1792 px. Sus máscaras se extraen del camino de arena y bloquean agua, bosque y acantilados; al generar, el script comprueba que el spawn conecta con el portal. El Paso del Torrente incluye un puente de madera dibujado sobre la quebrada y el mismo ancho está habilitado en su máscara. Regenera ambos mapas con `npm run maps:new-fields`. En el editor, cambia a cualquiera de los dos nombres para ajustar arte y máscara; al pulsar **Enviar a testers** en esas zonas también se envía la integración de los dos sectores, la localización y el ajuste de presencia/chat.

El Nexo y los interiores usan un lienzo de 768 × 384 px. Los siete sectores usan 2560 × 1792 px, con un terreno base que refleja sus paletas y caminos actuales. La recarga en caliente funciona solo en el juego local; los testers reciben el mapa cuando se confirma **Enviar a testers**, termina el deploy de Render y vuelven a cargar la partida.

Atajos: `V` selección, `W` pintar recorrido, `X` bloquear, `M` colocar punto y `Supr` borrar selección.
