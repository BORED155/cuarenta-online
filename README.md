# 40 Caída y Limpia Online

El juego de cartas tradicional de Ecuador, en parejas (4 jugadores), con amigos por internet o contra la computadora.

**Jugar:** https://bored155.github.io/cuarenta-online/

- Lobby: ves quién está conectado y las salas creadas, y entras con un clic. Los asientos vacíos los juega la PC.

- Caída, limpia, ronda, escalera y suma; puedes elegir cómo levantar cuando hay varias formas.
- Cartón contado como en la mesa ("Taita y mama se fue a misa…"), tantos con fósforos y perros con cartas boca abajo.
- Modo clásico, rivales en dificultad Avispado, botón con las reglas del juego.
- Tema Fiestas de Quito de día y de noche, frases quiteñas editables.

## En la computadora

`./cuarenta.sh` levanta un servidor local (`servidor.py`) y abre el juego. Las pruebas de la lógica se corren con `node prueba.js`.

## Créditos

- Foto de fondo del tema Fiestas de Quito: Plaza de San Francisco, Quito — Agencia de Noticias ANDES, [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/), vía Wikimedia Commons.
- Escudo de Quito en el reverso de las cartas.
- Lobby con Firebase Realtime Database; partidas entre navegadores con PeerJS.
