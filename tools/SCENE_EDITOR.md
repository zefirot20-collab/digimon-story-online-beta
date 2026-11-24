# Editor local de escenarios

Inicia el editor desde la raíz del proyecto:

```powershell
npm run editor:scenes
```

Abre `http://127.0.0.1:4173` en el navegador. El servidor escucha solo en tu equipo y no guarda ni sube tus proyectos.

## Flujo de trabajo

1. Usa **Fondo** sobre una pieza de la biblioteca o importa arte PNG/WebP y **Usar arte seleccionado como base**.
2. Añade elementos al lienzo y elige su capa: suelo, objetos o frente/techos. Selecciona y arrastra; el inspector permite ajustar posición y tamaño.
3. Pinta en verde las superficies transitables. Cambia a bloquear para recortar agua, bordes y zonas decorativas. La máscara blanca significa transitable y el negro bloqueado.
4. Añade puntos de spawn, NPC, entrada, puente, portal o señal desde el selector y **＋ Punto**.
5. Exporta un ZIP con PNG de suelo, frente y vista completa, la máscara de colisión y `scene.json`. Guarda también un proyecto JSON si quieres volver a editarlo.

El ZIP es un paquete de diseño de 768 × 384 px, con coordenadas del mundo y máscara compatible con la convención de colisión del Nexo. Aún no se importa automáticamente en una región jugable: el runtime actual fija las regiones y sus posiciones en `game.js`. La herramienta permite diseñar y revisar el escenario antes de conectarlo al juego.

Atajos: `V` selección, `W` pintar recorrido, `X` bloquear, `M` colocar punto y `Supr` borrar selección.
