# Mario Barber — Agendamiento de citas

Una plataforma sencilla y automatizada de reservas para una barbería de barrio.
Reemplaza el bloc de notas donde el barbero anotaba las citas: los clientes
eligen un turno libre en segundos, los choques de horario se vuelven imposibles
y el barbero administra la agenda del día desde cualquier dispositivo.

> Estado: agenda, panel y reserva en línea funcionando. Consulta la [hoja de ruta](#hoja-de-ruta) para
> ver lo que sigue.

## Funcionalidades (planeadas)

- **Reserva en línea** — los clientes solo ven los turnos que de verdad están
  libres.
- **Sin choques de horario** — la agenda respeta el horario de atención, la
  duración de cada servicio y los descansos, así que dos citas nunca se
  pueden cruzar.
- **Panel de Mario** — una vista diaria pensada para el celular para crear,
  confirmar, mover o cancelar citas.
- **Interfaz personalizable (temas)** — el logo, los colores, la mascota y los
  sonidos vienen de un manifiesto de tema, así que la apariencia puede cambiar
  sin tocar el código de la aplicación.

### Horario de atención

- **Lunes a sábado, de 9:00 a 19:30.**
- Turnos de **30 minutos**.
- Todas las fechas y horas se manejan en la zona horaria
  **`America/Costa_Rica`**.

## Stack tecnológico

| Área       | Elección                                          |
| ---------- | ------------------------------------------------- |
| Framework  | Next.js (App Router) + React                      |
| Lenguaje   | TypeScript (modo strict)                          |
| Estilos    | Tailwind CSS                                      |
| Calidad    | ESLint, Prettier (+ ordenador de clases Tailwind) |
| Validación | Zod                                               |
| Fechas     | date-fns + `@date-fns/tz`                         |
| Pruebas    | Vitest                                            |
| CI         | GitHub Actions (lint, typecheck, test)            |

## Estructura del proyecto

```
src/
  app/
    (public)/booking/      # flujo de reserva para clientes
    (admin)/dashboard/     # panel del barbero
  features/
    booking/               # funcionalidad de reservas (vertical slice)
      domain/              #   entidades y reglas de negocio, sin framework
      application/         #   casos de uso
      infrastructure/      #   persistencia y servicios externos
      ui/                  #   componentes de React
    schedule/              # agenda del día de Mario (mismas capas)
    notifications/         # avisos push al teléfono de Mario (mismas capas)
  theme/                   # contrato y cargador de temas
  lib/                     # utilidades compartidas
db/migrations/             # migraciones de la base de datos
tests/e2e/                 # pruebas end-to-end
public/themes/default/     # tema por defecto: manifiesto, logo, sprite, sonidos
```

Cada funcionalidad sigue una organización por capas, de modo que las reglas de
negocio (por ejemplo, "dos citas no se pueden traslapar") viven en `domain/` y
se pueden probar con pruebas unitarias sin Next.js ni base de datos.

### Reserva en línea y seguridad

El cliente no tiene cuenta, así que su reserva pasa siempre por el servidor, que
usa la clave secreta de Supabase con permisos mínimos (`0004_online_booking.sql`).
El navegador nunca lee tablas con datos de otros clientes. Los choques los evita
la base de datos con una restricción `EXCLUDE`, aunque dos personas reserven el
mismo turno en el mismo segundo.

### Temas

La interfaz lee su identidad visual desde
`public/themes/<name>/manifest.json`, que se elige con la variable de entorno
`NEXT_PUBLIC_THEME`. Un tema solo declara lo que cambia; todo lo demás se toma
del tema `default`. La carpeta del tema `local` está en el `.gitignore`, así
que se pueden usar recursos privados en local sin publicarlos.

## Cómo correrlo

Requisitos: Node.js 20.19 o superior y npm.

```bash
npm install
cp .env.example .env.local   # y rellena los valores
npm run dev
```

Antes de abrir la app, ejecuta en el SQL Editor de Supabase los archivos de
`db/migrations/` en orden y luego `db/seed.sql`.

- http://localhost:3000 lleva al panel de Mario (pide iniciar sesión).
- http://localhost:3000/booking es la página pública de reservas.

> La carpeta `node_modules/` no se versiona: `npm install` la genera a partir
> de `package.json` y `package-lock.json`.

### Scripts

| Comando             | Descripción                            |
| ------------------- | -------------------------------------- |
| `npm run dev`       | Inicia el servidor de desarrollo       |
| `npm run build`     | Compila para producción                |
| `npm start`         | Sirve la compilación de producción     |
| `npm run lint`      | Revisa el código con ESLint            |
| `npm run typecheck` | Verifica los tipos con `tsc --noEmit`  |
| `npm test`          | Corre las pruebas unitarias con Vitest |
| `npm run format`    | Formatea el código con Prettier        |

## Hoja de ruta

1. **Fundamentos** — configuración del proyecto, herramientas, CI, arquitectura
   de carpetas y sistema de temas.
2. **Núcleo de agenda** — servicios, horario de atención, cálculo de
   disponibilidad y prevención de choques de horario, respaldado por una base
   de datos.
3. **Panel de Mario** — crear citas para sus clientes, agenda del día, horario
   de atención, bloqueos de tiempo, y servicios y precios, todo desde el
   celular.
4. **Reserva en línea y lanzamiento** — flujo público de reservas para los
   clientes, notificaciones y despliegue a producción.
