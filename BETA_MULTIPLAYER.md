# Preparación de beta y multiplayer

## Qué queda preparado ahora

- `server.js` sirve solo la aplicación y `assets/`; no publica las ROM, herramientas ni tablas fuente. `/healthz` informa si el proceso está vivo.
- El puerto y la interfaz de escucha se configuran con `PORT` y `HOST`, como esperan los hosts de contenedores.
- `Dockerfile`, `.dockerignore` y `render.yaml` dejan configurado un preview de beta en Render. `autoDeploy: true` publica los commits de `main` y actualiza el canal de novedades.
- Render arranca con `BETA_MODE=true` y genera `BETA_ACCESS_CODE`: el servidor exige ese código para entrar y entrega una cookie HttpOnly por 24 horas. Si la clave no está configurada, el health check falla y el juego no se publica abierto. Oculta reinicio/diagnóstico de propietario y restringe el selector a especies Dawn/Dusk registradas en el roster del tester. El modo propietario local se activa con `$env:BETA_MODE='false'; npm start`.
- El código beta compartido habilita el registro/inicio de sesión individual. Las cuentas tienen usuario y contraseña (sin correo ni recuperación automática todavía); la contraseña se deriva con `scrypt`, las sesiones usan tokens aleatorios en cookie `HttpOnly` y PostgreSQL guarda la partida JSONB por Tamer.
- El botón **Novedades** consulta `/api/beta/updates` cada dos minutos con la sesión beta autenticada. El feed vive en `beta-updates.json`; cada push puede anunciar la build y pedir recarga si cambia el cliente.
- El avance local anterior se borra una sola vez al cargar la beta. Desde entonces el servidor carga y guarda progreso de cuenta en PostgreSQL. `world_presence` publica posición, región y aspecto; clientes de la misma zona se ven con actualización periódica y presencia caducada a los 20 segundos. El movimiento no es autoritativo ni tiene colisiones, chat o interacciones entre jugadores todavía.
- `pvp.js` mantiene salas de duelo temporales en memoria, valida especies, técnicas, energía, atributos y daño contra el catálogo del servidor; los clientes consultan el resultado por HTTP cada 1,4 segundos. No es matchmaking competitivo ni persiste salas tras reiniciar el servicio.
- `assets/music/` contiene tres pistas MP3 del proyecto. El botón `♪` cambia entre exploración, combate y los encuentros de Digimon territoriales, funde las transiciones y recuerda el estado de silencio en el navegador. El audio empieza tras interacción del tester para cumplir las políticas de autoplay.

La restricción del roster es una regla de interfaz del prototipo; no es control anti-trampas. Al implementar multiplayer, permisos, roster y recompensas deben validarse en el servidor, nunca confiar en el cliente.

## Antes de invitar testers

1. Sincronizar en Render la Blueprint del repo privado para crear el servicio web y conectar PostgreSQL. La base beta usa el plan gratuito: tiene 1 GB y Render la elimina a los 30 días si no se actualiza a un plan pago. El servicio web gratuito se suspende tras 15 minutos sin actividad entrante y puede tardar alrededor de un minuto en reactivarse.
2. Probar el duelo por invitación en dos navegadores, incluyendo turnos simultáneos, victoria, empate, doble participación, desconexión y expiración.
3. Añadir expiración clara y reconexión durante un margen de gracia.
4. Si se agregan ranking o progreso PvP, guardar resultados en una base de datos y validar roster contra perfiles remotos.
5. Mantener una sola instancia autoritativa para estas salas temporales. Si se escala a varias, compartir estado con almacenamiento/pub-sub.
6. Publicar notas nuevas en `beta-updates.json` y desplegar la rama para que el canal del juego las muestre automáticamente. Las actualizaciones que cambian código requieren que el tester pulse **ACTUALIZAR JUEGO**; su partida local se conserva en `localStorage`.

## Alcance y derechos de assets

El pipeline local indica que sprites y retratos derivados de ROM no tienen permiso de redistribución verificado. La beta requiere código de invitación, pero el servicio entrega los recursos a quienes entren; aclarar esos derechos antes de ampliar su distribución.

## Recursos de hosting consultados

- [Render: instancias gratuitas](https://render.com/docs/free)
- [Render: WebSockets](https://render.com/docs/websocket)
- [Render: precios](https://render.com/pricing)
