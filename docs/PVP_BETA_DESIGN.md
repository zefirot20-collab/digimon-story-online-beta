# PvP de beta: primer alcance

## Modo inicial

- Duelo 1 contra 1 por código de invitación. El emparejamiento público queda para una etapa posterior.
- Ambos jugadores usan el Digimon que tienen seleccionado en su roster beta.
- La partida usa turnos simultáneos: cada jugador elige ataque, técnica o defensa y el servidor resuelve ambos al cerrar el turno.
- Atributo, elemento, coste, HP y daño se calculan con datos publicados por el servidor. El cliente solo muestra la arena, las animaciones y el resultado.
- Las salas expiran al terminar o después de un periodo corto sin actividad. Una primera versión puede mantenerlas en memoria mientras Render corra una sola instancia.

## Seguridad y límites

- El código beta compartido sirve para entrar al juego; cada duelo necesita su propio código de sala.
- Los tokens de sala son aleatorios y temporales. El servidor no acepta estadísticas o movimientos arbitrarios del navegador.
- El combate PvP debe funcionar aparte del combate salvaje existente para que abandonar o desconectarse no cambie el resultado del modo historia.
- El plan gratuito puede suspender el servidor y borrar el estado temporal; partidas y cuentas persistentes requieren almacenamiento remoto antes de ofrecer temporadas o ranking.

## Seguimiento del compañero

El compañero toma una posición de la estela del jugador, mantiene una separación corta, redondea curvas y usa la animación de caminar solo cuando se desplaza. Los cambios de zona o de Digimon reinician la estela cerca del Tamer.

## Secuencia de entrega

1. La primera build PvP crea salas por código, une dos testers y resuelve acciones simultáneas en el servidor.
2. El siguiente paso es probar latencia, desconexiones, cierre de sala y partidas inactivas en dos navegadores.
3. Añadir un margen de reconexión y volver a abrir salas activas tras recargar el cliente.
4. Usar almacenamiento remoto antes de sumar ranking, progreso PvP persistente o más de una instancia.
