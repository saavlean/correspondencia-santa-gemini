# Especificación Técnica: La Correspondencia de Santa

## 1. Objetivo
Aplicación web navideña en español donde los usuarios envían una carta a Santa Claus y reciben una respuesta personalizada en formato postal, con opción de publicar su carta en un muro de cartas recientes. Diseñada para ejecutarse localmente y lista para desplegarse en Google Cloud Run.

## 2. Arquitectura
- **Frontend (`src/app/page.tsx`)**: Client Component en Next.js App Router con diseño responsivo de dos paneles (formulario a la izquierda, buzón navideño a la derecha).
- **Backend (`src/app/api/carta/route.ts`)**: Route Handler REST (`GET` y `POST`) con validación estricta, almacenamiento temporal en memoria (máximo 20 cartas, política FIFO) y cabeceras `Cache-Control: no-store` en `GET`.
- **Lógica de Santa (`src/lib/santa.ts`)**: Motor de plantillas en español con personalización por nombre y ciudad, referencias a los elfos, Rodolfo y el trineo, y contrato preparado para futura integración con Gemini.

## 3. Stack Técnico
- **Framework**: Next.js (App Router, `output: 'standalone'`)
- **Lenguaje**: TypeScript
- **Estilos**: Tailwind CSS 4.3.3 con PostCSS y @tailwindcss/postcss 4.3.3
- **Runtime**: Node.js 24 (`node:24-alpine` en Docker)
- **Gestor de paquetes**: npm con `package-lock.json` (`npm ci`)

## 4. Funcionalidades
- Formulario con `nombre` (máx. 60), `ciudad` (máx. 80) y `carta` (máx. 500).
- Chips de sugerencias rápidas para redactar la carta.
- Consentimiento explícito mediante checkbox antes de publicar en **Cartas recientes**.
- Estado de carga: *"Los elfos están entregando tu carta..."*.
- Buzón navideño con pestañas **Postal de Santa** y **Cartas recientes**.

## 5. API REST
- `GET /api/carta`: Devuelve `{ cartas: CartaPublica[] }` con `Cache-Control: no-store`.
- `POST /api/carta`: Recibe `{ nombre, ciudad, carta, publicar? }`, valida campos y longitudes, genera la postal y, solo si `publicar === true`, la agrega al listado público en memoria. Devuelve `201` o `400`/`500`.

## 6. Estructura de Archivos
- `src/app/page.tsx`: Interfaz principal de dos paneles.
- `src/app/layout.tsx`: Layout raíz y metadatos en español.
- `src/app/api/carta/route.ts`: Endpoints `GET` y `POST`.
- `src/lib/santa.ts`: Generación de respuestas de Santa.
- `postcss.config.mjs`: Configuracion del plugin Tailwind CSS para PostCSS.
- `next.config.ts`: Configuración `output: 'standalone'`.
- `Dockerfile`, `.dockerignore`, `.gcloudignore`, `.gitignore`: Empaquetado para Cloud Run.

## 7. Seguridad y Privacidad
- Validación dual (cliente y servidor) y sanitización básica de espacios.
- Sin registro de contenido de cartas en logs del servidor.
- Minimización de datos públicos y recomendación explícita de usar nombres y cartas ficticias.
- Límite de 20 cartas en memoria para evitar crecimiento descontrolado de RAM.
- Contenedor Docker ejecutado con usuario no-root (`nextjs`, UID 1001).

## 8. Ejecución Local
```bash
npm ci
npm run dev
```
Abrir `http://localhost:3000`.

## 9. Despliegue Futuro en Google Cloud Run
El proyecto incluye `Dockerfile` multi-stage escuchando en `0.0.0.0:8080` (respetando `PORT`) y `output: 'standalone'`.

## 10. Pendientes de Integración Futura
- **Gemini**: Conectar `generarRespuesta` en `src/lib/santa.ts` con la API de Gemini usando variables de entorno seguras en servidor.
- **Firestore**: Reemplazar el arreglo en memoria de `src/app/api/carta/route.ts` por persistencia en Cloud Firestore.


## 11. Pruebas funcionales y de seguridad

Fecha de validación: 14/12/2026.

| ID | Prueba | Resultado | Estado |
|---|---|---|---|
| TC-01 | GET /api/carta | HTTP 200 | PASS |
| TC-02 | POST de carta válida | Postal generada | PASS |
| TC-03 | Publicación con consentimiento | Carta publicada | PASS |
| TC-04 | Envío sin consentimiento | Carta no publicada | PASS |
| TC-05 | Nombre vacío | HTTP 400 | PASS |
| TC-06 | Carta de 501 caracteres | HTTP 400 | PASS |
| TC-07 | Tipo de dato incorrecto | HTTP 400 | PASS |
| TC-08 | JSON malformado | HTTP 400 | PASS |
| TC-09 | Control de caché | Cache-Control: no-store | PASS |

Verificaciones iniciales informadas por Antigravity:

- npm run lint: sin errores.
- npx tsc --noEmit: sin errores.
- npm run build: exitoso antes de las correcciones.
- npm audit: 0 vulnerabilidades conocidas detectadas.

Pendiente: repetir las verificaciones del build después de las modificaciones manuales y validar el contenedor Docker.

## 12. Registro de Troubleshooting

### INC-001 - Google Cloud CLI y PATH

- Síntoma: CommandNotFoundException al ejecutar gcloud.
- Causa: Antigravity no había actualizado las variables de entorno.
- Solución: actualizar la sesión y reiniciar el entorno.
- Estado: RESUELTO.

### INC-002 - Facturación GCP deshabilitada

- Proyecto: dias-con-gemini-517601.
- Evidencia: billingEnabled: false.
- Causa: cuenta de facturación promocional cerrada.
- Acción: obtener nuevos créditos y verificar facturación.
- Estado: PENDIENTE.

### INC-003 - Tailwind CSS sin estilos

- Síntoma: interfaz renderizada sin estilos.
- Causa probable: integración de PostCSS faltante.
- Solución:
  - npm install -D @tailwindcss/postcss@4.3.3 postcss
  - Crear postcss.config.mjs.
  - Eliminar el directorio .next.
  - Reiniciar npm run dev.
- Estado: RESUELTO.

### INC-004 - Cross-Origin y formulario no operativo

- Síntoma: formulario enviando GET en lugar de POST.
- Evidencia: Next.js bloqueaba recursos de desarrollo.
- Acción: utilizar http://localhost:3000.
- No se deshabilitaron los controles de seguridad.
- Estado: RESUELTO.

### INC-005 - Codificación de caracteres en PowerShell

- Síntoma: caracteres UTF-8 interpretados incorrectamente.
- Evidencia: Invoke-RestMethod mostraba caracteres incorrectos.
- Validación: curl.exe mostró correctamente el contenido.
- Impacto: visualización en el cliente PowerShell.
- Estado: IDENTIFICADO, sin impacto funcional observado.

## 13. Control de costos y restricciones

- Desarrollo y pruebas locales sin consumo de créditos GCP.
- No utilizar cuentas de facturación personales sin autorización.
- No desplegar sin comprobar facturación y créditos vigentes.
- Cloud Run deberá configurarse inicialmente con cero instancias mínimas.
- Limitar inicialmente las instancias máximas a una.
- No integrar Gemini ni Firestore hasta la etapa correspondiente.
- Los presupuestos y alertas no constituyen límites automáticos de gasto.


## 14. Validación de producción y contenerización

Fecha: 14/12/2026.

### Verificaciones de código

- npm run lint: PASS.
- npx tsc --noEmit: PASS.
- npm audit: 0 vulnerabilidades detectadas.
- npm run build: PASS.

### Imagen Docker

- Nombre: correspondencia-santa:1.0.0.
- Image ID: 8c6ac7e1e0e2.
- Arquitectura: linux/amd64.
- Tiempo de construcción: 31.3 segundos.
- Espacio en disco: 293 MB.
- Content size: 74.2 MB.
- Sistema base: Alpine Linux 3.25.0.
- Runtime: Node.js 24.24.0.
- Framework: Next.js 16.5.1.
- Multi-stage build: validado.

### Contenedor

- Nombre: santa-app.
- Container ID: b36a26f1e731.
- IP interna observada: 172.17.0.2.
- Puerto interno: TCP 8080.
- Puerto publicado: 127.0.0.1:8080.
- Usuario: nextjs, UID 1001 (no-root).
- Grupo principal: nogroup, GID 65533.
- Consumo de RAM observado: 41.41 MiB.
- Consumo de CPU en reposo observado: 0.00%.
- API REST: HTTP 200 OK.
- Cache-Control: no-store.

### INC-006 - Docker Desktop

- Síntoma: Virtualization support not detected.
- Causa raíz: backend Hyper-V seleccionado en lugar de WSL 2.
- Solución: habilitar Use the WSL 2 based engine.
- Docker Desktop: 4.72.0.
- Docker Engine: 29.4.2.
- BCD Windows 11: hypervisorlaunchtype Auto.
- BCD EVE-NG VMware: hypervisorlaunchtype Off.
- Configuración BCD verificada antes y después.
- Sin modificaciones en UEFI ni VMware.
- Estado: RESUELTO.

### Seguridad y mejoras futuras

- Docker Scout: pendiente de autenticación.
- Mejorar asignación del grupo primario nodejs.
- Evaluar límites de CPU y memoria.
- Escanear vulnerabilidades de la imagen antes de producción definitiva.

### Estado del Día 4

- Desarrollo local: COMPLETADO.
- Pruebas funcionales locales: COMPLETADAS.
- Build de producción: COMPLETADO.
- Contenerización: COMPLETADA.
- Ejecución Docker local: VALIDADA.
- Despliegue GCP Cloud Run: PENDIENTE DE CRÉDITOS.
- Consumo de créditos GCP durante pruebas locales: USD 0.


---

## 15. Despliegue en Google Cloud Platform

- Fecha: 14 de diciembre de 2026.
- Proyecto GCP: dias-con-gemini-517601.
- Servicio: correspondencia-santa.
- Region: us-central1.
- Plataforma: Google Cloud Run.
- Metodo: despliegue desde codigo fuente.
- Estado: desplegado y validado funcionalmente.

### APIs utilizadas

- cloudbuild.googleapis.com
- artifactregistry.googleapis.com
- run.googleapis.com

### Comando de despliegue

```powershell
gcloud run deploy correspondencia-santa --source . --project=dias-con-gemini-517601 --region=us-central1 --allow-unauthenticated --port=8080 --cpu=1 --memory=256Mi --min-instances=0 --max-instances=1 --cpu-throttling
```

## 16. Arquitectura definitiva

Flujo de despliegue:

1. Desarrollo local mediante Antigravity.
2. Aplicacion Next.js, TypeScript y Tailwind CSS.
3. Construccion y validacion local mediante Docker.
4. Transferencia del codigo fuente a Google Cloud.
5. Construccion de imagen mediante Cloud Build.
6. Almacenamiento en Artifact Registry.
7. Despliegue del contenedor en Cloud Run.
8. Exposicion publica mediante HTTPS.
9. Observabilidad mediante Cloud Monitoring y Cloud Logging.

Repositorio de imagenes: cloud-run-source-deploy.

## 17. Configuracion de recursos

| Parametro | Valor |
|---|---|
| CPU | 1 vCPU |
| Memoria | 256 MiB |
| Puerto | TCP 8080 |
| Instancias minimas | 0 |
| Instancias maximas por revision | 1 |
| Facturacion | Basada en solicitudes |
| Acceso | Publico HTTPS |
| Region | us-central1 |

## 18. Validacion funcional en Google Cloud

- Acceso publico a la aplicacion: correcto.
- Carga de interfaz web: correcta.
- Recargas de pagina: 5.
- Envio de cartas de prueba: 4.
- Generacion de respuestas: correcta.
- Integracion frontend y backend: operativa.

URL publica:

https://correspondencia-santa-62357664919.us-central1.run.app

## 19. Observabilidad y SRE

Se utilizaron las metricas nativas de Google Cloud Run.

### Four Golden Signals

- Latency: latencia de solicitudes.
- Traffic: cantidad y tasa de solicitudes HTTP.
- Errors: codigos de respuesta HTTP.
- Saturation: utilizacion de CPU, memoria y concurrencia.

### Resultados preliminares

| Indicador | Resultado aproximado |
|---|---|
| CPU pico | 8% |
| Memoria inicial | 40% |
| Memoria posterior | 60% |
| Memoria utilizada al 60% | 153.6 MiB |
| Margen de memoria | 102.4 MiB |
| Latencia inicial | 1.4 segundos |
| Latencia extremo a extremo inicial | 3.6 segundos |
| Concurrencia observada | 6 solicitudes |
| Errores HTTP 5xx | No observados en las capturas |
| Instancias observadas | Entre 0 y 1 |

Los valores corresponden a estimaciones visuales de las metricas
durante pruebas funcionales de bajo volumen.

No constituyen una prueba de carga ni garantizan capacidad productiva.

### Evaluacion tecnica

- CPU con margen disponible.
- Memoria adecuada para la carga probada.
- Sin evidencia concluyente de saturacion.
- Sin evidencia concluyente de fuga de memoria.
- Posible Cold Start pendiente de confirmar.
- Se mantiene el dimensionamiento actual.

## 20. FinOps y control de costos

- Creditos promocionales iniciales: USD 5.
- Cuenta de facturacion promocional vinculada.
- Cuenta de facturacion personal no utilizada.
- Escalamiento minimo configurado en cero.
- Escalamiento maximo limitado inicialmente a una instancia.
- Facturacion basada en solicitudes.
- Monitoreo mediante metricas nativas.
- Sin infraestructura adicional de monitoreo.

La configuracion reduce el consumo, pero no constituye un
limite monetario absoluto.

Vencimiento del credito informado: 15 de diciembre de 2026.

Saldo posterior al despliegue: USD 5.00 (100% disponible segun consola de facturacion al 14/12/2026, 18:38 ART). Sujeto a demoras de contabilizacion.

## 21. Limitaciones y mejoras futuras

- Almacenamiento temporal de cartas en memoria.
- Posible perdida de datos al reiniciar instancias.
- Integracion con Gemini pendiente.
- Integracion con base de datos persistente pendiente.
- Pruebas de carga pendientes.
- Escaneo completo de vulnerabilidades de imagen pendiente.
- Confirmacion de Cold Start pendiente.
- Alertas y dashboards personalizados opcionales.

## 22. Cierre del Dia 4

Estado tecnico: COMPLETADO.

La aplicacion fue desarrollada, probada, contenerizada y
desplegada correctamente en Google Cloud Run.

Se realizaron actividades complementarias de:

- Docker y arquitectura de contenedores.
- Cloud Computing.
- Google Cloud Platform.
- DevOps.
- SRE y Observability.
- Performance Monitoring.
- Capacity Planning.
- FinOps.
- Validacion funcional y troubleshooting.

Proxima actividad: entrega de la URL correspondiente al Dia 5.




---

## 15. Evolución V2 — North Pole Express (14/12/2026)

### Objetivos de la versión V2
Transformar la interfaz original en una experiencia navideña cinematográfica inspirada en una oficina postal mágica del Polo Norte (*North Pole Express*), conservando intactos el contrato REST (`GET` y `POST /api/carta`), las validaciones, el consentimiento explícito y la compatibilidad con Docker y Cloud Run.

### Cambios funcionales y visuales
- **Identidad visual y tipografía**: Paleta oficial (`#081827`, `#123D32`, `#A51D30`, `#D4AF37`, `#F5E8D0`) con `Cormorant Garamond` para títulos, `Plus Jakarta Sans` para lectura y `Geist Mono` para detalles postales.
- **Hero cinematográfico (`NorthPoleHero.tsx`)**: Paisaje SVG propio (estrellas, montañas nevadas, pinos), sello *North Pole Express*, cuenta regresiva dinámica a Navidad (`ChristmasCountdown.tsx`) y CTA directo al escritorio postal.
- **Nieve y accesibilidad (`SnowfallBackdrop.tsx`)**: Nieve ambiental ligera en CSS puro, respeto a `prefers-reduced-motion` y botón de control manual para pausar/activar animaciones.
- **Estados de envío y manejo de errores (`page.tsx`)**: Estados diferenciados (`escribiendo`, `enviando`, `recibida`, `respuesta_disponible`), bloqueo de envíos duplicados, timeout de 12s con `AbortController` y conservación del texto ante errores.
- **Postal imprimible y descargable (`SantaPostcard.tsx`)**: Diseño de pergamino con `@media print` y exportación a PNG de alta resolución mediante Canvas 2D nativo (sin dependencias externas), con ajuste automático de líneas y altura para textos largos y acentos.
- **SEO y presentación**: Favicon SVG propio (`src/app/icon.svg`) y metadatos Open Graph en `src/app/layout.tsx`.

### Archivos creados y modificados
- **Creados**: `src/app/icon.svg`, `src/components/SnowfallBackdrop.tsx`, `src/components/PostalStampSvg.tsx`, `src/components/ChristmasCountdown.tsx`, `src/components/SantaPostcard.tsx`, `src/components/RecentLetters.tsx`.
- **Modificados**: `src/app/layout.tsx`, `src/app/globals.css`, `src/app/page.tsx`, `SPEC.md`.
- **Sin cambios**: `src/app/api/carta/route.ts`, `src/lib/santa.ts`, `Dockerfile`, `package.json`.

### Validaciones ejecutadas (14/12/2026)
- `npm run lint`: PASS (0 errores, 0 advertencias).
- `npx tsc --noEmit`: PASS (0 errores).
- `npm run build`: PASS (`next build` con Turbopack; rutas `/`, `/_not-found`, `/api/carta`, `/icon.svg`).
- `npm audit`: PASS (0 vulnerabilidades).
- `docker build --platform linux/amd64 -t correspondencia-santa:2.0.0 .`: PASS.
- Contenedor `santa-v2` en `127.0.0.1:8081:8080`:
  - `GET /`: HTTP 200.
  - `GET /api/carta`: HTTP 200, `Cache-Control: no-store`.
  - `POST /api/carta` (`publicar: true` y `publicar: false`): PASS (consentimiento respetado).
- **Pendiente de validación manual en navegador**: Inspección visual responsive, navegación por teclado (`Tab`/`Enter`), descarga de archivo PNG e impresión `@media print`.

### Riesgos, limitaciones y Rollback
- **Limitaciones**: Almacenamiento en memoria (máximo 20 cartas, se reinicia al reiniciar el contenedor) y respuestas por plantillas deterministas hasta integrar Firestore y Gemini en futuras etapas.
- **Rollback**: Revertir los cambios en `src/app/` y eliminar `src/components/` o volver a desplegar la imagen `correspondencia-santa:1.0.0`.

### Performance y FinOps
- Cero dependencias npm adicionales; exportación PNG en Canvas 2D nativo del navegador.
- Nieve limitada a 16 partículas CSS con `transform`/`opacity` y desactivable por el usuario.
- Mantiene compatibilidad con Cloud Run (`min-instances=0`, `max-instances=1`, puerto `8080`).


---

## 16. Refinamiento V2.1 — Christmas Cinematic Experience (14/12/2026)

### Mejoras implementadas
- **Hero panorámico (`src/components/NorthPoleHero.tsx`)**: Composición SVG propia con montañas nevadas, siluetas de pinos, oficina postal navideña con ventanas iluminadas, estrellas, luz ambiental cálida y silueta sutil de Santa con su trineo.
- **El viaje de tu carta (`src/components/LetterJourney.tsx`)**: Panel visual compacto debajo de la postal que representa conceptualmente el recorrido desde la ciudad del usuario hasta la oficina postal del Polo Norte y la respuesta de Santa, sin inventar datos de seguimiento ni estadísticas.
- **Formulario (`src/app/page.tsx`)**: Sugerencias rápidas legibles sin truncamiento, mejora de contraste en textos secundarios y restablecimiento automático del checkbox de consentimiento (`publicar = false`) tras cada envío exitoso.
- **Footer profesional (`src/app/page.tsx`)**: Identificación de *North Pole Express*, *La Correspondencia de Santa*, autoría (*Leandro Saavedra*), stack técnico, proyecto educativo (*12 Días con Gemini — Código Facilito powered by Google*) y *Navidad 2026*.

### Validaciones ejecutadas (V2.1)
- `npm run lint`: PASS (0 errores).
- `npx tsc --noEmit`: PASS (0 errores).
- `npm run build`: PASS (`next build` con Turbopack).

---

## Validacion final V2.1 - Docker y Change Management

Fecha: 14/12/2026.

### Imagen Docker

- Imagen: correspondencia-santa:2.1.0
- Image ID: 7799081f03c0
- Arquitectura: linux/amd64
- Tiempo de build: 8.2 segundos
- Disk Usage: 294 MB
- Content Size: 74.4 MB
- Usuario: nextjs (UID 1001)
- Contenedor: santa-v21
- Puerto local: 127.0.0.1:8082
- Puerto interno: 8080
- Validacion HTTP: 200 OK

### Comparacion de recursos locales

| Version | CPU | Memoria | PIDS |
|---|---|---|---|
| V1.0 | 0% | 41.46 MiB | 11 |
| V2.0 | 0% | 42.73 MiB | 11 |
| V2.1 | 0% | 37.81 MiB | 11 |

Mediciones puntuales en reposo. No constituyen un benchmark
bajo condiciones de carga equivalentes.

### Change Management

- Proyecto GCP: dias-con-gemini-517601
- Servicio: correspondencia-santa
- Region: us-central1
- Revision estable: correspondencia-santa-00001-tgw
- Trafico actual: 100% hacia V1.0
- Estrategia: despliegue de nueva revision sin trafico inicial.
- Validacion mediante URL etiquetada.
- Promocion al 100% despues de superar las pruebas.
- Rollback hacia correspondencia-santa-00001-tgw si es necesario.

Estado del despliegue V2.1 en GCP: pendiente.


---

## Cierre del despliegue V2.1 - Produccion GCP

Fecha: 14/12/2026
Autor: Leandro Saavedra
Version: 2.1.0 - Christmas Cinematic Experience

### Infraestructura

- Proyecto: dias-con-gemini-517601
- Region: us-central1
- Servicio: correspondencia-santa
- Plataforma: Google Cloud Run
- Registry: Google Artifact Registry
- Repositorio: cloud-run-source-deploy
- Imagen Docker: correspondencia-santa:2.1.0
- Digest del indice: 7799081f03c0
- Arquitectura: linux/amd64
- Usuario del contenedor: nextjs (UID 1001)
- CPU: 1 vCPU
- Memoria: 256 MiB
- Puerto: 8080
- Instancias maximas por revision: 1
- Facturacion basada en solicitudes.

### Gestion de revisiones

- 00001-tgw: V1 original.
- 00002-wk4: V1 reimplementada.
- 00003-v2f: revision intermedia.
- 00004-hrj: V2.1 promovida a produccion.
- Etiqueta de validacion: v21.

### Estrategia de despliegue

- Construccion y validacion local con Docker.
- Autenticacion contra Artifact Registry.
- Docker Tag y Docker Push.
- Verificacion de digests SHA256.
- Despliegue grafico sin trafico inicial.
- Validacion mediante URL etiquetada.
- Promocion de la nueva revision a produccion.
- Estrategia Blue-Green.
- Preparacion del procedimiento de rollback.

### URL publica

https://correspondencia-santa-62357664919.us-central1.run.app

### FinOps

- Cuenta promocional utilizada.
- Credito visible al cierre: USD 5.00 (100%).
- Vencimiento informado: 15/12/2026.
- Sujeto a demoras en la actualizacion de facturacion.
- No se activo el analisis pago de vulnerabilidades.

### Limitaciones conocidas

- Persistencia temporal de cartas en memoria.
- Sin base de datos Firestore.
- Sin integracion con Gemini API.
- Sin auditoria integral de vulnerabilidades.
- Sin pruebas de carga exhaustivas.

### Estado

- Desarrollo V2.1: completado.
- Docker: completado.
- Artifact Registry: completado.
- Cloud Run: completado.
- Acceso publico V2.1: validado.
- Formulario del Dia 5: entregado segun confirmacion del autor.

