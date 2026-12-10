# Concurso de Logo · Dropi Marketing Agency

App web en **React + Vite** para el concurso interno de creación del logo de Dropi Marketing Agency.
Se publica en **GitHub Pages**. Los datos se guardan en **Firebase** (Authentication con correo y contraseña + Firestore).

La primera pantalla es solo el **inicio de sesión con correo corporativo (@dropi.co) y contraseña**. Las cuentas nuevas confirman su correo antes de entrar.

## Perfiles

| Perfil | Qué hace |
|---|---|
| **Participante** (cualquier correo @dropi.co) | Sube **una** propuesta con su nombre, puede reemplazarla o retirarla hasta el cierre, y vota el día de la votación. No puede votar por su propio logo. |
| **Jurado** (correos en `JURADO_EMAILS`) | No sube propuestas. Ve siempre el **Panel del jurado** con los logos que van llegando, sin nombres. El botón de votar se habilita solo el día de la votación. |

**No hay administrador.** La app abre y cierra cada fase sola, según la fecha.

Cada propuesta recibe un **número consecutivo** al enviarse (P1, P2, P3…), que es lo único que se ve en la votación. Si alguien reemplaza su logo, conserva su número; si la retira y envía otra, recibe un número nuevo (por eso puede haber saltos). El nombre de la persona nunca se muestra en la app.

## Calendario (automático)

| Fecha (hora Colombia) | Participante | Jurado |
|---|---|---|
| Hasta el **14 dic, 6:00 p.m.** | Sube, reemplaza o retira su propuesta | Ve los logos que llegan, en orden P1, P2…; aún no vota |
| 14 dic 6:00 p.m. → medianoche | «Las entregas cerraron»: cuenta regresiva y su propuesta | Igual que antes, con cuenta regresiva |
| **15 dic, 12:00 a.m. → 11:59 p.m.** | **Hora de votar** | **Hora de votar** |
| Desde el 16 dic | «La votación cerró. Estamos contando los votos.» | Igual |

Las fechas están en `src/config.js` (`DEADLINE`, `VOTING_START`, `VOTING_END`) y **también** en `firestore.rules`. Las reglas usan la hora del servidor de Google, así que cambiar el reloj del computador no sirve para subir o votar fuera de horario.

### Por qué es justo
- Los nombres de las personas se guardan aparte (`names`) y **solo los lee su dueño**. Las propuestas (`entries`) solo tienen su número y la imagen.
- El número se toma de un contador (`meta/contador`) en una transacción, así dos envíos al mismo tiempo nunca repiten número; las reglas también lo verifican.
- El bloqueo del voto propio y el horario están en las **reglas de Firestore**, en el servidor: aunque alguien manipule la página, Firebase lo rechaza.
- Un voto por persona: votar otra vez reemplaza el voto anterior.
- Cada persona ve los logos en un orden aleatorio distinto.

## Conteo de votos (después del 15 dic)

La app no muestra resultados. La organización los saca desde su computador:

1. Firebase → ⚙️ Configuración del proyecto → **Cuentas de servicio** → **Generar nueva clave privada**.
2. Guarda el archivo descargado como `scripts/service-account.json`. Es una clave secreta: **nunca la subas a GitHub** (ya está en `.gitignore`).
3. En la terminal de VS Code:
   ```bash
   npm run contar
   ```
   Muestra el ranking (puesto, propuesta, votos, autor y correo) y lo guarda en `scripts/resultados.csv` para abrir en Excel o Google Sheets. Solo cuenta votos válidos, y los empates comparten puesto.

También se puede revisar a mano en Firebase → Firestore Database (colecciones `entries`, `names` y `votes`).

## Modo de prueba (sin Firebase)

Mientras `src/firebase-config.js` tenga los valores `PEGA_AQUI`, la app arranca sola en **modo de prueba**. Al final de la página aparece una franja naranja con las opciones; arriba se ve igual que en producción. Todo se guarda en el navegador.

| Cuenta | Contraseña | Perfil |
|---|---|---|
| `jurado@dropi.co` | `Prueba2026` | Jurado |
| `participante1@dropi.co` | `Prueba2026` | Participante |
| `participante2@dropi.co` | `Prueba2026` | Participante |

- En la pantalla de ingreso hay botones que llenan estas cuentas con un clic.
- Trae 4 logos **de ejemplo** (P1 a P4); las propuestas nuevas siguen desde P5.
- **Simular fecha**: salta a *Entregas*, *Entregas cerradas*, *Votación* o *Votación cerrada* sin esperar al día real. *Fecha real* vuelve a la hora actual.
- Para probar con dos perfiles a la vez, abre **otra pestaña**: cada pestaña puede tener una cuenta distinta.
- **Reiniciar prueba** borra todo y vuelve a cargar los ejemplos.
- Los datos de prueba no se comparten entre computadores.

Cuando peguen la configuración real de Firebase, el modo de prueba se apaga solo.

## Estructura

```
├─ firestore.rules          ← reglas de seguridad (pegarlas en Firebase)
├─ .github/workflows/deploy.yml ← publica sola la app en GitHub Pages
├─ scripts/contar-votos.mjs ← conteo de votos para la organización
├─ public/                  ← logo de dropi y mascota (recortados del póster)
├─ src/
│  ├─ config.js             ← ✏️ fechas, correos del jurado, dominio permitido
│  ├─ firebase-config.js    ← ✏️ pegar la configuración de Firebase
│  ├─ App.jsx               ← decide qué ve cada perfil en cada fase
│  ├─ components/           ← Login, VerifyEmail, Header, Entregas, Votacion, Espera, Lightbox, DemoBanner
│  └─ lib/                  ← backend.js (Firebase o modo de prueba), calendario, hooks, imágenes, conteo
└─ vite.config.js           ← base './' para GitHub Pages
```

## Puesta en marcha

### 1. Firebase (plan gratuito Spark)
1. Crea un proyecto en <https://console.firebase.google.com>.
2. **Authentication → Método de acceso → Correo electrónico/contraseña → Habilitar.** En **Plantillas**, pon el idioma en español.
3. **Firestore Database → Crear base de datos** (modo producción).
4. **Firestore → Reglas:** pega `firestore.rules`, cambia los correos de `isJurado()` y **Publicar**.
5. **Configuración del proyecto → Tus apps → Web (</>)**: copia `firebaseConfig` en `src/firebase-config.js`.
6. **Authentication → Configuración → Dominios autorizados → Agregar dominio:** `TU-USUARIO.github.io`.

> Los logos se comprimen en el navegador y se guardan dentro de Firestore (máx. ~900 KB cada uno), por eso no hace falta Firebase Storage (que exige el plan Blaze).

### 2. Configurar el concurso (`src/config.js`)
- `JURADO_EMAILS`: correos del jurado (los mismos de `isJurado()` en las reglas).
- `ALLOWED_DOMAIN`: `'dropi.co'`. Si el correo corporativo es otro, cámbialo aquí y en `allowed()` de las reglas.
- `ALLOW_SIGNUP`: `true` = cada persona crea su cuenta; `false` = solo cuentas creadas en Firebase → Authentication → Agregar usuario. Ahí también se puede inhabilitar a alguien.
- Fechas: si cambias alguna, cámbiala también en `firestore.rules` (allí van en UTC: hora Colombia + 5 h).

### 3. Correr en local (VS Code)
```bash
npm install
npm run dev
```

### 4. Publicar en GitHub Pages (desde la web de GitHub)
1. En github.com: **New repository** → nombre `concurso-logo-dma` → *Public* → **sin** README → **Create repository**.
2. En la página del repositorio vacío: **uploading an existing file**. Arrastra **el contenido** de la carpeta del proyecto (no la carpeta misma), **sin** `node_modules` ni `dist`. → **Commit changes**.
3. **Add file → Create new file**. Nombre: `.github/workflows/deploy.yml` (al escribir las `/` se crean las carpetas). Pega el contenido de ese archivo del proyecto → **Commit changes**.
4. **Settings → Pages → Build and deployment → Source: GitHub Actions**.
5. En la pestaña **Actions** se ve la publicación en curso (≈1–2 min). Al terminar en verde, la app queda en `https://TU-USUARIO.github.io/concurso-logo-dma/`.
6. En Firebase → Authentication → Configuración → **Dominios autorizados**, agrega `TU-USUARIO.github.io`.

Para publicar cambios: edita o vuelve a subir los archivos en GitHub. Cada cambio en `main` se publica solo.

## Notas
- Para reiniciar una prueba con Firebase: borra las colecciones `entries`, `names`, `votes` y `meta` desde la consola de Firestore (así el consecutivo vuelve a empezar en P1).
- Si una persona del jurado ya había subido una propuesta antes de ser agregada como jurado, esa propuesta sigue en la votación; retírala desde la consola si no debe estar.
