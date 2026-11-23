# Preparación de beta y multiplayer

## Qué queda preparado ahora

- `server.js` sirve solo la aplicación y `assets/`; no publica las ROM, herramientas ni tablas fuente. `/healthz` informa si el proceso está vivo.
- El puerto y la interfaz de escucha se configuran con `PORT` y `HOST`, como esperan los hosts de contenedores.
- `Dockerfile`, `.dockerignore` y `render.yaml` dejan configurado un preview de staging en Render. `autoDeploy: false` evita publicar cambios por cada push.
- Render arranca con `BETA_MODE=true` y genera `BETA_ACCESS_CODE`: el servidor exige ese código para entrar y entrega una cookie HttpOnly por 24 horas. Si la clave no está configurada, el health check falla y el juego no se publica abierto. Oculta reinicio/diagnóstico de propietario y restringe el selector a especies Dawn/Dusk registradas en el roster del tester. El modo propietario local se activa con `$env:BETA_MODE='false'; npm start`.
- El código beta es compartido por testers, no una cuenta individual; no hay perfiles remotos ni permisos de cuenta hasta implementar autenticación real.
- El botón **Novedades** consulta `/api/beta/updates` cada dos minutos con la sesión beta autenticada. El feed vive en `beta-updates.json`; cada push puede anunciar la build y pedir recarga si cambia el cliente.
- El preview actual sigue siendo **un jugador**: la partida y el inventario se guardan en `localStorage`; no existen sala, cuentas, WebSocket ni guardado compartido.

La restricción del roster es una regla de interfaz del prototipo; no es control anti-trampas. Al implementar multiplayer, permisos, roster y recompensas deben validarse en el servidor, nunca confiar en el cliente.

## Antes de invitar testers

1. Conectar el repositorio al servicio de Render y desplegar el blueprint de preview. La configuración usa el plan gratuito, útil para revisar el sitio pero no para una prueba de juego continua: Render apaga servicios gratuitos tras 15 minutos sin actividad entrante y volver a iniciarlos puede tardar alrededor de un minuto.
2. Definir acceso de beta (códigos de invitación o autenticación) y la política de datos. La URL pública del preview no es una invitación privada.
3. Añadir una conexión WebSocket segura (`wss`) y salas por zona. El servidor debe decidir movimiento, encuentros, turnos, daño, captura y recompensas; el cliente solo presenta el resultado.
4. Guardar perfil, equipo, inventario, escaneos y progreso en PostgreSQL, con migración explícita de la partida local. No aceptar estadísticas ni recompensas enviadas sin validar por el cliente.
5. Mantener una sola instancia autoritativa durante la beta inicial. Si se escala a varias instancias, compartir estado de sala y presencia mediante almacenamiento/pub-sub; el balanceador de Render puede dirigir conexiones a instancias diferentes.
6. Añadir límites de mensajes, reconexión, logs sin datos personales innecesarios, copias de seguridad y un mecanismo para reiniciar partidas de prueba.
7. Publicar notas nuevas en `beta-updates.json` y desplegar la rama para que el canal del juego las muestre automáticamente. Las actualizaciones que cambian código requieren que el tester pulse **ACTUALIZAR JUEGO**; su partida local se conserva en `localStorage`.

## Alcance y derechos de assets

El paquete de contenedor pesa aproximadamente 79 MB en recursos de `assets`. El pipeline local indica que sprites y retratos derivados de ROM no tienen permiso de redistribución verificado. Aclarar esos derechos antes de servirlos públicamente o distribuir un cliente beta; el despliegue no se ha realizado desde este workspace.

## Recursos de hosting consultados

- [Render: instancias gratuitas](https://render.com/docs/free)
- [Render: WebSockets](https://render.com/docs/websocket)
- [Render: precios](https://render.com/pricing)
