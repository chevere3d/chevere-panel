# ChéVere · Panel

Panel de herramientas del taller: stock de filamento, calculadora de precios y productos.
Gratis: la página vive en **GitHub Pages** y los datos en **Supabase** (plan free).

```
index.html            página
css/styles.css        estilos (marca)
js/config.js          ← acá van las claves de Supabase
js/app.js             pantallas
js/calc.js            fórmulas de costos
js/store.js           base de datos (nube o demo)
js/brand.js           logo y caritas (generado desde los SVG)
supabase/schema.sql   tablas y seguridad
```

## Probarlo ya (modo demo)
Abrí la página tal cual: sin claves de Supabase funciona en **modo demo** y guarda todo en el navegador.
Para abrirla en tu PC necesitás un servidor local (los módulos JS no funcionan con doble clic):
`npx serve .` o la extensión *Live Server* de VS Code.

## Pasarlo a la nube (≈20 minutos)

### 1. Base de datos — Supabase
1. Creá una cuenta en supabase.com y un **New project** (región: São Paulo). Guardá la contraseña.
2. **SQL Editor → New query**: pegá todo `supabase/schema.sql` y tocá **Run**.
3. **Authentication → Users → Add user → Create new user**: creá tu usuario y el de tu socia (email + contraseña, tildá *Auto Confirm User*).
4. **Authentication → Sign In / Providers**: desactivá **Allow new users to sign up**. Así nadie más puede crearse cuenta.
5. Volvé al **SQL Editor** y corré, con sus emails reales:
   ```sql
   insert into miembros (email) values ('tu@email.com'), ('socia@email.com');
   ```
6. **Project Settings → API Keys**: copiá la **Project URL** y la **Publishable key** (`sb_publishable_…`).

### 2. Conectar el panel
Abrí `js/config.js` y pegá esos dos valores en `SUPABASE_URL` y `SUPABASE_ANON_KEY`.
(La clave *anon* puede estar en el código: la seguridad la ponen las reglas del paso 1.)

### 3. Publicar — GitHub Pages
1. Creá un repositorio en github.com (por ejemplo `chevere-panel`) y subí todos los archivos.
2. **Settings → Pages → Branch: main / root → Save**. En un minuto queda en
   `https://TU-USUARIO.github.io/chevere-panel/`.
3. Para que Supabase no se pause: **Settings → Secrets and variables → Actions → New repository secret**,
   creá `SUPABASE_URL` y `SUPABASE_ANON_KEY` con los mismos valores. El archivo
   `.github/workflows/mantener-activo.yml` hace una consulta cada 3 días.

### 4. Instalar en el celular
Abrí el link en Chrome (Android) o Safari (iPhone) → **Agregar a pantalla de inicio**. Queda como una app con el ícono de ChéVere.

### 5. Primer uso
Cada uno entra con su email, va a **Ajustes → Tu usuario** y pone su nombre. Después cargá tus valores reales en Ajustes (tarifa de luz, impresoras, comisiones).

## Actualizaciones
Cada vez que una etapa agrega tablas nuevas (etapa 2: clientes, presupuestos, pedidos; etapa 3: movimientos; etapa 4: modelos; mejoras de productos: insumos),
volvé a correr `supabase/schema.sql` en el SQL Editor. Se puede correr las veces que haga falta: no borra datos.

## Tipografías
- Títulos: **Agenda One** desde el proyecto web de Adobe Fonts (`use.typekit.net/eto3xrg.css`).
  Si agregás un peso nuevo (Black, Extra Bold) en Adobe, aparece solo.
- Textos: **DM Sans** (Google Fonts).

## Backups
**Ajustes → Copia de seguridad → Descargar backup** guarda todo en un `.json`. El plan gratuito no tiene backups automáticos: hacelo una vez por semana.

## Caritas (estados)
| Estado | Cara |
|---|---|
| Error / algo se rompió | boquita rota (pantalla), carita triste (avisos) |
| Cargando / incompleto / en construcción | boquita rayada (se mueve), carita rayada |
| Stock bajo / costos subieron | boquita y carita ofendida |
| Guardado | carita amorosa |
| Vacío / bienvenida | boquita feliz |
