# Fanzine Fácil

Aplicación web para crear un fanzine desde cero sin saber nada de imprenta: eliges el formato, subes un PDF o varias imágenes, acomodas las caras y descargas un **PDF listo para imprimir**.

Todo el procesamiento ocurre **en el navegador**. No hay backend, no hay cuentas y los archivos del usuario no se suben a ningún servidor.

> **Rama `estilo-brutalista`.** Esta rama explora una capa visual brutalista sobre la misma aplicación y la misma lógica. La versión editorial original queda intacta en `main`, en la rama local `respaldo-editorial-v1` y en la copia `C:\Users\Usuario\Desktop\Fanzine-Editorial-Backup` (fuera del repositorio). Para volver a la versión original: `git switch main`. Para regresar a esta: `git switch estilo-brutalista`.

![Fanzine Fácil · estilo brutalista](docs/captura-portada.png)

*Así se ve la versión original, hoy en `main`:*

![Fanzine Fácil · estilo editorial original](docs/captura-portada-editorial.png)

## Lo que hace

- **Tres formatos**:
  1. **Fanzine clásico de una hoja**: rejilla 4×2, fila superior girada 180°, una ranura central y ocho caras.
  2. **Cortado y plegado**: corte central, corte lateral (3 paneles), corte en T y multicorte, con guías de corte (rojo continuo) y doblez (azul discontinuo).
  3. **Minilibro**: de 1 a 36 hojas (4 a 144 páginas), encuadernación **grapada al lomo** o **cosida**, imposición automática y aviso de **creep**.
- **Papel**: Carta, A4, Oficio/Legal y A3, siempre en hoja horizontal.
- **Márgenes**: sin margen, mínimo (3 mm), estándar (6 mm) o seguro para corte (10 mm). Si activas marcas, se reservan al menos 6 mm automáticamente.
- **Marcas**: de corte y de plegado, activables por separado.
- **Encaje por cara**: *Llenar la cara* (cover, sin marcos blancos y con recorte limpio) o *Ajustar completa* (contain). Se puede cambiar cara por cara.
- **Carga**: PDF multipágina o imágenes JPG, PNG y WEBP.
- **Asignación**: reparto automático en orden, arrastrar y soltar para intercambiar caras, girar 90°, duplicar, quitar, rellenar vacías y bandeja de páginas sin usar.
- **Vista previa**: hoja impresa real (posiciones, giros y guías) y recorrido en orden de lectura con corrección rápida.
- **Exportación**: PDF final con tamaño de papel, márgenes, guías, giros y encaje respetados.
- **Ayuda para principiantes**: microcopys en español simple y tooltips de una línea para *imposición*, *creep*, *pliego*, *lomo*, *borde corto*, etc.

## Stack y decisiones técnicas

| Decisión | Elección | Motivo |
| --- | --- | --- |
| Base | **React 19 + TypeScript + Vite 7** | SPA sencilla, build rápido y despliegue estático sin servidor. |
| PDF de entrada | **pdfjs-dist** | Renderiza páginas de PDF a JPEG en el navegador; no requiere binarios nativos. |
| PDF de salida | **pdf-lib** | Incrusta imágenes, dibuja guías vectoriales y recorta cada celda con una ruta de recorte. También funciona en el navegador. |
| Arrastrar y soltar | **@dnd-kit/core** | Accesible con teclado y táctil; no requiere dependencias pesadas. |
| Iconos | **lucide-react** | Set consistente y ligero. |
| Tipografías | **Archivo Black**, **Space Grotesk Variable** y **Space Mono** (paquetes `@fontsource`) | Se empaquetan con el build; no hay peticiones a Google Fonts en tiempo de ejecución. |
| Pruebas | **Vitest** | Pruebas puras del motor de imposición, creep y colocación de imágenes. |
| Despliegue | **Vercel** (estático) | `vercel.json` incluido; sin variables de entorno ni funciones serverless. |

### Dirección visual: XEROX BRUTAL

La capa visual de esta rama reinterpreta la app como un fanzine fotocopiado y un cartel de música industrial:

- **Paleta**: negro de fotocopia (`#0a0a0a`), papel crudo (`#f2f0e9`), rosa chicle (`#ff4fa3`), lima ácida (`#c8ff2e`), azul eléctrico (`#2f3bff`) y cian (`#8ff5ff`).
- **Tipografía**: titulares en Archivo Black, texto corrido en Space Grotesk y etiquetas, botones y metadatos en Space Mono. Todo en mayúsculas donde funciona como cartel.
- **Forma**: cero radios redondeados, bordes gruesos, sombras duras desplazadas, retículas visibles y bloques de color que se pisan entre sí.
- **Movimiento**: un ticker lima con mensajes del proyecto entre el héroe y el primer bloque; el resto de las animaciones son las mismas de antes.
- **Qué no cambió**: imposición, creep, carga de PDF/imágenes, arrastrar y soltar, vista previa, exportación y pruebas. Los únicos archivos de lógica tocados son los colores/tipos de `FormatArt` y los trazos de guía de `SheetPreview`.

El tema vive principalmente en `src/styles/brutalist.css`, cargado al final; los estilos anteriores siguen aportando estructura y responsive. Los tokens de color y tipografía están en `src/styles/tokens.css`, y la base (botones, tags, tooltips, toasts) en `src/styles/base.css`.

### Por qué no Next.js

La app no tiene rutas de servidor, autenticación ni base de datos. Un SPA de Vite es más simple, más barato de desplegar y mantiene el 100 % del procesamiento en el cliente. La privacidad y el costo cero de servidor son requisitos del proyecto.

### Procesamiento 100 % en el cliente

- Los archivos se leen con `FileReader`/`ArrayBuffer` y se procesan en memoria.
- Las imágenes se normalizan a JPEG (fondo blanco, lado mayor hasta 3200 px) para que el PDF final sea predecible y compatible.
- Las páginas de PDF se muestran como miniaturas al cargar y se renderizan en alta resolución recién al exportar. Esto ahorra memoria cuando se suben PDFs de muchas páginas.
- La exportación se hace con `pdf-lib`; no se usa Canvas para el PDF final, así las guías y los recortes son vectoriales.
- No hay `fetch` a APIs externas ni telemetría.

## Estructura de carpetas

```text
.
├─ public/
│  └─ favicon.svg
├─ src/
│  ├─ App.tsx                     # Estado global, pasos, exportación, toasts y diálogos
│  ├─ main.tsx
│  ├─ components/
│  │  ├─ Landing.tsx              # Portada, formatos, FAQ y llamada final
│  │  ├─ Header.tsx / Footer.tsx / Brand.tsx
│  │  ├─ WizardStepper.tsx        # Pasos 1–4
│  │  ├─ FormatStep.tsx           # Tarjetas de formato, variantes, hojas y creep
│  │  ├─ PaperStep.tsx            # Papel, márgenes, marcas y encaje
│  │  ├─ ContentStep.tsx          # Carga, DnD, rotar/duplicar/quitar, sin usar
│  │  ├─ ReviewStep.tsx           # Vista previa + panel de descarga
│  │  ├─ SheetPreview.tsx         # Hoja impresa fiel a la imposición
│  │  ├─ ReadingPreview.tsx       # Hojear en orden de lectura
│  │  ├─ FaceArt.tsx              # Imagen girada/ajustada dentro de una cara
│  │  ├─ FormatArt.tsx            # Diagramas y guías visuales
│  │  ├─ CreepPanel.tsx           # Medidor, umbrales y recomendación de creep
│  │  ├─ Tooltip.tsx              # InfoTip y Jargon
│  │  └─ ConfirmDialog.tsx
│  ├─ domain/
│  │  ├─ types.ts                 # Tipos del dominio
│  │  ├─ paper.ts                 # Tamaños, márgenes y márgenes efectivos
│  │  ├─ formats.ts               # Formatos, variantes, validación de hojas
│  │  ├─ imposition.ts            # Motor de imposición de los 3 formatos
│  │  ├─ creep.ts                 # Motor de creep y umbrales
│  │  ├─ placement.ts             # Matemática de giro/encaje de imágenes
│  │  ├─ analysis.ts              # Caras vacías, sobrantes y resumen
│  │  ├─ imposition.test.ts       # 38 pruebas de imposición
│  │  ├─ creep.test.ts            # 18 pruebas de creep y validación
│  │  └─ placement.test.ts        # 14 pruebas de colocación
│  ├─ engine/
│  │  ├─ assetLoader.ts           # Importación de PDF/imágenes y render pdf.js
│  │  └─ pdfExport.ts             # Exportación PDF con pdf-lib
│  ├─ state/
│  │  ├─ projectReducer.ts        # Estado del proyecto (reducer puro)
│  │  └─ useZineProject.ts        # Hook de acciones
│  └─ styles/
│     ├─ tokens.css / base.css
│     ├─ landing.css / wizard.css / content.css / preview.css
│     ├─ responsive.css
│     └─ brutalist.css           # Capa visual brutalista de esta rama
├─ index.html
├─ package.json
├─ vite.config.ts
├─ tsconfig*.json
├─ vercel.json
├─ .gitignore
└─ README.md
```

## Cómo ejecutar

Requisitos: **Node.js 20.19 o superior** (recomendado 22/24) y npm.

```bash
npm install
npm run dev        # http://localhost:5173
npm run test       # Vitest: 70 pruebas
npm run build      # TypeScript + build de producción en dist/
npm run preview    # sirve dist/ en local
```

> En Windows, si `npm` está bloqueado por la política de ejecución de PowerShell, usa `npm.cmd` o ejecuta los comandos desde CMD.

No hay variables de entorno ni archivos `.env`.

## Cómo funciona el motor de imposición

Todas las coordenadas están en **milímetros** y el origen está **arriba a la izquierda**. La exportación convierte a puntos PDF (1 mm = 72/25,4 pt) y a coordenadas con origen abajo a la izquierda.

### Semántica: hoja, cara impresa y página

- **Hoja**: el papel físico. En el minilibro, una hoja es un pliego que se dobla por la mitad.
- **Cara impresa**: cada lado de la hoja que pasa por la impresora. Una hoja del minilibro tiene 2 caras impresas y cada cara contiene 2 páginas.
- **Página**: cada cara visible del fanzine terminado. Una hoja del minilibro produce 4 páginas: portada, dos interiores y contraportada.

Ejemplo: **4 hojas → 8 caras impresas → 16 páginas**. El máximo es **36 hojas → 72 caras impresas → 144 páginas**.

### 1. Fanzine clásico (una hoja, 8 caras)

Rejilla 4×2. La fila superior se imprime girada 180°:

| Fila | Col 1 | Col 2 | Col 3 | Col 4 |
| --- | --- | --- | --- | --- |
| Superior (180°) | 5 | 4 | 3 | 2 |
| Inferior (0°) | 6 | 7 | 8 | 1 |

- Página 1 = portada (abajo a la derecha).
- Página 8 = contraportada.
- El corte es una **ranura horizontal** entre las columnas 2 y 3 (desde el primer doblez vertical hasta el tercero).
- Los dobleces son las tres líneas verticales y los dos tramos horizontales exteriores.

Código: `src/domain/imposition.ts` (`CLASSIC_PAGE_MAP`, `buildFoldGuides`).

### 2. Cortado y plegado (una hoja, 8 caras)

La misma rejilla 4×2, con cuatro patrones de corte. La orientación de cada celda se calcula emparejando paneles consecutivos de la tira: el segundo panel de cada pareja va girado 180° respecto del primero (se pliega con la cara impresa hacia fuera).

| Variante | Corte | Orden de la tira (páginas 1→8) |
| --- | --- | --- |
| Corte central | Ranura horizontal central, columnas 2–3 | Mapa clásico |
| Corte lateral | Corte horizontal hasta el borde derecho, columnas 2–4 | T4 → T3 → T2 → T1 → B1 → B2 → B3 → B4 |
| Corte en T | Ranura central + tallo vertical central desde arriba | T2 → T1 → B1 → B2 → B3 → B4 → T4 → T3 |
| Multicorte | Slits verticales alternados arriba/abajo | T1 → B1 → B2 → T2 → T3 → B3 → B4 → T4 |

`T` = fila superior; `B` = fila inferior; el número es la columna 1–4.

Los patrones de corte están inspirados en la familia de plantillas de una hoja del MIT Libraries (2-panel center slice, 3-panel cut y T-cut). El **multicorte** es una variante propia de tres ranuras verticales.

### 3. Minilibro (1–36 hojas)

Sea `H` el número de hojas y `P = 4H` el número de páginas.

#### Grapado al lomo

Un solo cuadernillo con todas las hojas anidadas. Para el pliego `i` (0 = el más externo):

- Cara exterior: `[P − 2i | 1 + 2i]`
- Cara interior: `[2 + 2i | P − 1 − 2i]`

Ejemplo con 2 hojas (8 páginas): `[8|1]`, `[2|7]`, `[6|3]`, `[4|5]`.

#### Cosido

Las hojas se reparten en **cuadernillos de hasta 4 hojas**. Cada cuadernillo se impone como un librito grapado independiente y se numera con su rango global de páginas. El último puede tener menos de 4 hojas.

Ejemplo con 5 hojas: cuadernillo 1 (4 hojas, páginas 1–16) + cuadernillo 2 (1 hoja, páginas 17–20).

Cada cara impresa se convierte en una página del PDF, en el orden exacto en que debe imprimirse. El PDF no lleva instrucciones ni páginas extra.

### Reglas de márgenes y guías

- `margen efectivo = max(margen elegido, 6 mm si hay marcas activas)`.
- El área de diseño (trim) es la hoja menos el margen efectivo por los cuatro lados.
- Las marcas de corte incluyen las esquinas de recorte y la línea roja de la ranura.
- Las marcas de plegado son líneas azules discontinuas.
- En el PDF, las guías se dibujan **después** de las imágenes; en la vista previa son una capa SVG superpuesta.
- Las imágenes nunca invaden una celda vecina: en *Llenar la cara* se dibujan más grandes que la celda y se recortan con una ruta de recorte del PDF.

## Creep

El **creep** es el desplazamiento progresivo de las hojas interiores de un cuadernillo hacia afuera, causado por el grosor del papel.

```text
creep máximo del cuadernillo = (n − 1) × grosor del papel
creep de la hoja i (0 = externa) = i × grosor
```

- **Grapado**: `n = H` (todas las hojas en un solo cuadernillo).
- **Cosido**: `n = min(4, hojas restantes)` por cuadernillo; el creep se reinicia en cada uno.
- Grosores usados: papel común 80 g/m² = 0,10 mm; papel grueso 120 g/m² = 0,15 mm; cartulina 200 g/m² = 0,25 mm.
- **Aviso** desde 0,50 mm de desplazamiento máximo.
- **Alerta fuerte** desde 1,50 mm.
- La UI muestra: medidor con umbrales, desplazamiento estimado, hojas afectadas, comparación con el cosido y una recomendación concreta.

Ejemplos (papel de 80 g/m²):

| Configuración | Creep máximo | Nivel |
| --- | --- | --- |
| Grapado, 5 hojas | 0,40 mm | OK |
| Grapado, 6 hojas | 0,50 mm | Aviso |
| Grapado, 16 hojas | 1,50 mm | Alerta fuerte |
| Grapado, 36 hojas | 3,50 mm | Alerta fuerte |
| Cosido, 36 hojas (9 cuadernillos de 4) | 0,30 mm | OK |
| Cosido con cartulina, 4 hojas por cuadernillo | 0,75 mm | Aviso |

El motor está en `src/domain/creep.ts`; la interfaz lo muestra en `CreepPanel.tsx`.

## Pruebas y casos borde

```bash
npm run test
```

**Resultado actual: 3 archivos de prueba, 70 pruebas aprobadas.**

Cobertura principal:

- **Clásico**: mapa 4×2 exacto, portada abajo a la derecha, fila superior a 180°, una sola ranura de corte, cinco dobleces, guías dentro del área de diseño, etiquetas Portada / Páginas 1–6 / Contraportada.
- **Cortado y plegado**: las cuatro variantes usan las 8 páginas una sola vez; orden de tira esperado para lateral, T y multicorte; rotaciones de cada pareja a 180°; formas de los cortes; coincidencia del corte central con el clásico.
- **Minilibro**: 1, 2, 3, 5, 8, 16 y 36 hojas; cada página aparece exactamente una vez; 36 hojas = 144 páginas = 72 caras impresas; cosido con 5 hojas (4 + 1) y con 36 hojas (9 cuadernillos de 4); el último cuadernillo incompleto.
- **Límites**: 0 hojas se normaliza a 1; 37 o más se normaliza a 36; entradas vacías, decimales, negativas y texto se rechazan con mensaje claro; el PDF nunca supera el tope de 36 hojas.
- **Creep**: umbrales exactos (0,50 y 1,50 mm), papel de 80/120/200 g/m², grapado vs. cosido, reinicio por cuadernillo, última hoja de un cuadernillo incompleto.
- **Colocación**: giros 0/90/180/270; *contain* siempre cabe; *fill* siempre cubre; centro de la imagen = centro de la celda; conversión de giro visual a giro PDF (90° visuales = 270° PDF); imagen vertical en celda horizontal sin deformarse.

## Exportación PDF

`src/engine/pdfExport.ts`:

1. Cuenta las caras usadas y prepara cada imagen una sola vez.
2. Las páginas de PDF se renderizan con pdf.js a JPEG de alta resolución (objetivo 300 DPI según el tamaño de la página final, con tope de 2800 px de lado mayor).
3. Se incrustan una vez por imagen y se reutilizan en todas las celdas.
4. Cada celda se recorta con una ruta de recorte rectangular, de modo que *Llenar la cara* no invade páginas vecinas.
5. Se dibujan las guías, las marcas de esquina y una leyenda en el margen.
6. El PDF se guarda y se descarga con un nombre del tipo `mi-fanzine-minibook-a4.pdf`.

La vista previa usa la misma matemática de giro y encaje, implementada con CSS (`container-type: size` y `object-fit`). Por eso lo que ves en la hoja coincide con lo que sale en el PDF.

## Checklist para el primer push a GitHub y despliegue en Vercel

### Antes del push

- [ ] `node -v` muestra 20.19 o superior.
- [ ] `npm install` termina sin errores.
- [ ] `npm run test` pasa las 70 pruebas.
- [ ] `npm run build` termina sin errores.
- [ ] `npm run preview` sirve la app y se prueba el flujo: formato → papel → subir PDF e imágenes → arrastrar → revisar → descargar.
- [ ] No se versionan `node_modules`, `dist`, `.npm-cache`, `.tmp` ni `.research` (ya están en `.gitignore`).
- [ ] Se revisa que no haya credenciales, rutas locales ni archivos de prueba en el repositorio.

### GitHub

```bash
git init
git add .
git commit -m "feat: Fanzine Fácil, generador de fanzines listo para imprimir"
git branch -M main
git remote add origin https://github.com/TU-USUARIO/fanzine-facil.git
git push -u origin main
```

### Vercel

- [ ] Importar el repositorio en Vercel.
- [ ] Framework preset: **Vite** (se detecta solo).
- [ ] Build Command: `npm run build`.
- [ ] Output Directory: `dist`.
- [ ] Node.js: 22.x o 24.x (el proyecto pide `>=20.19.0`).
- [ ] Sin variables de entorno.
- [ ] `vercel.json` ya declara framework, build y salida; no hacen falta rewrites porque la app no usa rutas de servidor.

### Después del despliegue

- [ ] Abrir la URL de producción y revisar la consola: sin errores.
- [ ] Subir un PDF de varias páginas y varias imágenes.
- [ ] Probar el formato clásico, una variante de corte y el minilibro con 6 hojas (debe aparecer el aviso de creep).
- [ ] Descargar el PDF y verificar: tamaño de hoja, número de páginas, páginas en orden y guías.
- [ ] Imprimir una prueba en papel a **tamaño real (100 %)** y doblarla.
- [ ] Confirmar que no hay peticiones de red con archivos del usuario (todo debe ocurrir en el navegador).

## Limitaciones conocidas

- Las páginas de PDF se rasterizan para el PDF final (no se conserva texto vectorial). Es el intercambio por una implementación simple, estable y 100 % cliente. Para cómics, fotos y fanzines de texto es adecuado.
- El tamaño de cuadernillo del cosido está fijado en 4 hojas; no es configurable desde la UI.
- El proyecto vive en memoria: recargar o cerrar la pestaña borra las páginas cargadas (se avisa antes de salir si ya hay contenido).
- Los patrones de corte en T y multicorte están pensados para imprimirse a una cara. Se recomienda hacer una prueba en blanco antes de la tirada final.
- Los navegadores deben soportar unidades de contenedor (`container-type: size`), `aspect-ratio`, `<dialog>` y `ResizeObserver` (Chrome/Edge 105+, Safari 16+, Firefox 110+).

## Créditos y referencias de plegado

- Mapa clásico 4×2 y pliegue de una hoja: convención ampliamente documentada; se contrastó con las guías de [FoldPDF](https://foldpdf.app/zine-imposition-maker/) y [MonoDev](https://monodev.net/blog/8-page-zine/).
- Plantillas de crease patterns de una hoja (center slice, 3-panel cut, T-cut): [MIT Libraries, Zine or Artists' Book Templates](https://dataverse.harvard.edu/dataverse/zinetemplates), CC0.
- El resto de la geometría, el modelo de tiras, la imposición del minilibro y el cálculo de creep son propios y están cubiertos por pruebas.

## Licencia

MIT. Puedes usarlo, adaptarlo y publicarlo con tu propio fanzine.
