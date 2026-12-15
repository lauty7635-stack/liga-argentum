# Liga Argentum

Crea una app  web en español llamada "Liga Argentum" para gestionar un torneo de PES 6 entre amigos. Diseño oscuro, estilo deportivo, responsive (se va a usar mucho desde el celular).

Autenticación:
- Registro e inicio de sesión con email y contraseña.
- El primer usuario que se registra es ADMIN. Los demás son JUGADORES.
- Los roles se guardan en una tabla separada de roles (no en el perfil del usuario).

Datos:
- Equipos: cada jugador tiene un equipo con nombre, escudo opcional (URL) y presupuesto.
- Jugadores de fútbol (los del PES): nombre, posición, media (número 1-99), valor en dinero y equipo actual (o sin equipo).
- Un jugador (usuario) maneja un solo equipo.

Pantallas:
1. Login/registro.
2. "Mi equipo": nombre del equipo, presupuesto disponible y plantel en tabla con nombre, posición, media y valor.
3. "Equipos": lista de todos los equipos con su plantel (solo lectura para jugadores).
4. Panel de admin (solo visible para admin):
   - Crear/editar equipos y asignarlos a usuarios.
   - Definir el presupuesto inicial de cada equipo.
   - Agregar jugadores de fútbol de a uno o pegando una lista (CSV: nombre,posición,media,valor,equipo).
   - Editar o eliminar jugadores.

Seguridad: aplicá políticas de acceso para que solo el admin pueda crear/editar/eliminar equipos y jugadores, y cada jugador solo pueda ver (no editar) lo de los demás.

Dejá preparada la navegación con las secciones "Mercado", "Chat", "Fixture" y "Tabla" como pantallas vacías con el texto "Próximamente".

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/2f2744be-db6a-46d6-8779-6c6eb82a9fc7).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
