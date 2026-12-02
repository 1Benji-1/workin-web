# Análisis Estructural y Funcional de Fiverr (`es.fiverr.com`)

> **Propósito:** Referencia arquitectónica y de UX para reestructurar **WorkIn** como un marketplace freelance real, comercial y orientado a conversión, conservando la identidad visual propia de WorkIn (*Obsidian & Emerald Trust*) y su modelo de negocio boliviano/LATAM.
> **Fecha de investigación:** 2026-12-02

---

## 1. Metodología y Limitaciones de la Investigación

### 1.1 Inspección directa y barreras de protección
- Se realizó una inspección HTTP directa sobre `https://es.fiverr.com/` mediante cliente estándar (`curl -L`).
- **Respuesta observada del servidor:**
  - `HTTP/2 103 Early Hints` precargando la familia tipográfica `macan-*.woff2` desde `npm-assets.fiverrcdn.com`.
  - `HTTP/2 403 Forbidden` servido detrás de Cloudflare (`server: cloudflare`, cookie `_cfuvid`) con enrutamiento anti-bot de **PerimeterX / HUMAN** (`fvrr-bl-route-id: px`, cookie `_pxhd`, título HTML `<title>It needs a human touch</title>`, contenedor `px-captcha`).
- **Cumplimiento ético y de seguridad:** No se intentó resolver, evadir ni automatizar el desafío anti-bot/CAPTCHA ni acceder a vistas privadas detrás de autenticación. Tampoco se recopiló información personal de usuarios.
- **Fuentes utilizadas para completar el análisis estructural:**
  - Páginas públicas indexadas de `es.fiverr.com` (estructura de categorías, filtros, paquetes y flujo de contratación).
  - Documentación pública del producto Fiverr (flujo de *Gigs*, *Project Briefs*, niveles de vendedor, pedidos y paneles).
  - Teardowns públicos verificados de arquitectura UX/DOM de Fiverr (página de resultados, *Gig Page* con caja sticky de paquetes, perfil de vendedor, checkout por pasos y navegación móvil).
- **Limitación documentada:** Los selectores CSS/DOM exactos de vistas autenticadas internas (paneles privados de comprador/vendedor y consola de mensajería privada) no fueron inspeccionados por HTTP directo; su arquitectura funcional se documenta a partir de patrones públicos verificados de producto.

---

## 2. Anatomía del Marketplace Fiverr (Vista Global)

Fiverr invierte el modelo clásico de bolsa de empleo: trata los servicios digitales intangibles como **productos estandarizados con alcance, precio y plazo claros**, complementándolos con un canal de **encargos a medida (*Project Briefs*)** y mensajería directa con ofertas personalizadas.

```mermaid
flowchart LR
    Home["Home (Visitante / Comprador)"] --> Search["Buscador Global + Tags Populares"]
    Home --> CatBar["Sub-barra de Categorías"]
    Home --> Shelves["Estanterías (Populares / Recomendados)"]
    Home --> Brief["Publicar Brief a Medida"]
    Search --> Catalog["Resultados + Filtros + Ordenamiento"]
    CatBar --> Catalog
    Shelves --> Gig["Detalle del Servicio (Gig Page)"]
    Catalog --> Gig
    Gig --> Profile["Perfil Público del Freelancer"]
    Gig --> StickyBox["Caja Sticky de Paquetes (Básico/Estándar/Premium)"]
    StickyBox --> Checkout["Flujo de Pedido (1. Requerimientos → 2. Pago Seguro)"]
    Gig --> Chat["Contacto / Propuesta Personalizada"]
    Chat --> Checkout
    Brief --> Proposals["Propuestas Estructuradas"] --> Checkout
    Checkout --> Workspace["Espacio de Pedido (Timeline + Entregas + Aprobación)"]
```

---

## 3. Análisis Estructural por Sección y Página

### 3.1 Página de Inicio (Home)
| Aspecto | Patrón estructural de Fiverr |
|---|---|
| **Propósito** | Encaminar en segundos al visitante hacia un servicio concreto (búsqueda o categoría) o, si ya está autenticado, reanudar pedidos/exploración sin fricción. |
| **Jerarquía visual (Visitante)** | 1) **Hero centrado en búsqueda** (`"¿Qué servicio buscas hoy?"`) + chips de búsquedas frecuentes clicables (`Diseño web`, `Logo`, `Edición de video`, `SEO`, `Apps`). 2) Franja breve de confianza. 3) **Servicios populares** en tarjetas ricas. 4) **Grid visual de categorías**. 5) Pilares de valor en lenguaje cotidiano (presupuesto claro, calidad verificada, pago seguro hasta aprobar, soporte humano). 6) Vitrina de talento verificado. 7) CTA para publicar un encargo a medida. 8) Footer completo. |
| **Jerarquía visual (Usuario autenticado)** | Cambia el tono de "presentación comercial" a **hub operativo**: saludo contextual, accesos rápidos a pedidos activos / entregas pendientes, continuar explorando, servicios recomendados según actividad y favoritos. |
| **Clave UX** | Nunca satura el Hero con tablas de comisiones ni jerga financiera: el Hero vende *encontrar al profesional correcto ahora*, y la seguridad del pago refuerza la decisión en lenguaje simple. |

### 3.2 Navbar y Menú de Categorías
- **Estructura en dos niveles (Desktop):**
  - **Nivel 1 (Header sticky):** Logo → Buscador global persistente (al enviar redirige siempre a la vista de resultados/catálogo con `?q=...`) → Enlaces principales (`Explorar`, `Encargos`, `Ofrecer servicios`) → Controles de idioma/moneda → Si autenticado: Notificaciones, Mensajes, Favoritos, Pedidos y Menú de cuenta con cambio rápido *Modo Comprador ↔ Modo Vendedor*; si visitante: `Iniciar sesión` y `Únete`.
  - **Nivel 2 (Sub-barra horizontal de categorías):** Lista horizontal desplazable con las categorías principales (`Diseño Gráfico`, `Programación y Tecnología`, `Marketing Digital`, `Video y Animación`, `Redacción y Traducción`, `Apps Móviles`, etc.). En Fiverr al pasar el cursor despliega subcategorías; en un marketplace con 6–10 categorías principales funciona mejor como barra horizontal limpia sin sobrecargar el DOM.
- **Comportamiento responsive:** En `< lg`, la sub-barra permite scroll horizontal táctil suave (`overflow-x-auto`) y las acciones primarias pasan al drawer superior + barra inferior fija.

### 3.3 Buscador, Categorías, Filtros y Ordenamiento
- **Ruta de resultados unificada:** Tanto el buscador del Hero como el del Navbar y los enlaces de categoría convergen en una **página de catálogo con parámetros en la URL** (`?q=`, `sort`, `min`, `max`, `days`, `rating`, `lang`, `currency`), permitiendo compartir enlaces, usar el botón "Atrás" y recargar sin perder estado.
- **Jerarquía de controles:**
  1. Breadcrumbs (`Inicio / Categoría`) + título H1 + breve subtítulo útil + buscador editable inline.
  2. Barra de filtros rápidos: **Presupuesto**, **Plazo de entrega** (`24h`, `Hasta 3 días`, `Hasta 7 días`, `Cualquier plazo`), **Detalles del profesional** (Verificado, Idioma, Calificación mínima) y **Moneda**.
  3. Fila de estado de resultados: contador exacto (`24 servicios disponibles`) + chips de filtros activos removibles con un clic + selector **`Ordenar por`** (`Mejor valorados`, `Más recientes`, `Menor precio`, `Mayor precio`) a la derecha.
  4. **Grid responsive** (`1 col` móvil → `2 cols` tablet → `3–4 cols` escritorio) + **paginación progresiva** (`Cargar más` o paginación numerada).
- **Mitigación de dolor móvil:** Fiverr sufre de saturación de filtros en pantallas pequeñas cuando hay demasiados chips apilados. La mejor práctica es un botón compacto `Filtros (N)` que abre un drawer/modal limpio en móvil, manteniendo el selector `Ordenar por` accesible en la barra superior.

### 3.4 Tarjeta de Servicio (`Gig Card`)
- **Distribución vertical limpia (de arriba hacia abajo):**
  1. **Portada `16:10`** con etiqueta discreta de categoría y botón flotante de **Favorito (❤️/🤍)** en esquina superior derecha.
  2. **Identidad del profesional:** Avatar pequeño (`28–32px`), nombre, insignia simple de **verificado** y ubicación/especialidad corta (clic redirige al perfil público).
  3. **Título del servicio:** Máximo 2 líneas (`line-clamp-2`), legible y directo al entregable.
  4. **Prueba social + plazo:** Estrellas `★ 4.9 (32)` (o etiqueta `Nuevo` sin mostrar `0.0`) y tiempo estimado (`3 días`).
  5. **Pie de tarjeta:** Precio claro con prefijo **`Desde`** cuando existen paquetes (`Desde Bs. 350`) y equivalente referencial discreto si el usuario navega en otra moneda.

### 3.5 Detalle del Servicio (`Gig Page`) y Paquetes (`Básico / Estándar / Premium`)
Es la página de mayor conversión de todo Fiverr.
- **Split Desktop de 2 columnas (`65%` contenido / `35%` conversión sticky):**
  - **Columna Izquierda:**
    1. Breadcrumbs + acciones rápidas (`Guardar en favoritos`, `Compartir`).
    2. Título H1 + fila compacta del profesional (avatar, nombre, verificado, calificación y reseñas).
    3. **Galería multimedia** (imagen principal grande `16:9` + tira de miniaturas clicables y ampliación en modal).
    4. **Acerca de este servicio** (descripción clara de alcance y entregables).
    5. **Comparativa de paquetes** (cuando el profesional ofrece más de un nivel: compara precio, días de entrega, revisiones y entregables lado a lado).
    6. **Sobre el profesional** (biografía, ciudad/país, idiomas, tiempo de respuesta promedio, miembro desde, habilidades y enlace al perfil completo).
    7. **Valoraciones y reseñas** (resumen por estrellas + listado verificado).
    8. **Servicios similares** en la misma categoría para evitar callejones sin salida.
  - **Columna Derecha (`Sticky Package Box`):**
    1. Pestañas segmentadas **`Básico` | `Estándar` | `Premium`** (si el servicio tiene paquetes; si es precio único, cabecera simple de servicio fijo).
    2. Nombre del paquete + precio destacado + descripción breve del alcance incluido.
    3. Indicadores clave antes del CTA: **Entrega en X días** y **Y revisiones incluidas**.
    4. Desglose transparente y comprensible (precio del servicio + garantía de pago seguro).
    5. **CTA primario:** `Continuar` (lleva al pedido con el paquete preseleccionado).
    6. **CTA secundario:** `Contactar al profesional` (abre chat para consultas o cotización a medida).
    7. **Sello de confianza humano:** *"Tu pago está seguro: WorkIn resguarda tu dinero y solo se libera cuando apruebes el trabajo."*
- **Comportamiento móvil:** La caja de paquetes aparece arriba de la descripción o accesible mediante una **barra inferior fija** con precio + botón `Continuar` siempre al alcance del pulgar.

### 3.6 Perfil Público del Freelancer (`Seller Profile`)
- **Propósito:** Construir confianza humana para contratación directa o solicitud de propuesta personalizada.
- **Estructura en 2 columnas:**
  - **Columna de Credenciales (Sticky):** Avatar, nombre, titular, estado de **Disponibilidad** (`Disponible`, `Ocupado`), insignia **Identidad verificada**, ciudad/país, tiempo promedio de respuesta, miembro desde, idiomas, educación/formación, tarifa referencial, y botones `Contactar`, `Guardar` y `Compartir`.
  - **Columna Principal:** Biografía profesional → Etiquetas de habilidades → **Servicios publicados** (reutilizando exactamente `ServiceCard` con favoritos) → **Portafolio visual** (tarjetas con imagen, descripción y enlace externo) → **Reseñas verificadas** con distribución de calificaciones.

### 3.7 Flujo de Contratación, Encargos a Medida y Espacio de Pedido
- **Contratación desde servicio:** Indicador lineal de progreso arriba (`1. Detalles del pedido → 2. Pago seguro → 3. Entrega y aprobación`), resumen del paquete elegido (con opción de cambiar nivel), descripción de requerimientos y checklist concreto de entregables.
- **Contratación por encargo a medida (*Project Brief*):** Formulario guiado (título, categoría, descripción, adjuntos de referencia, presupuesto estimado y plazo) → Los profesionales verificados envían propuestas formales (pago único o por etapas) → El cliente compara y acepta con un clic.
- **Espacio de Pedido (`Order Workspace`):** Vista centralizada con línea de tiempo legible (sin códigos internos), banner claro del estado del pago protegido, entregas con archivos/enlaces, botón de aprobar o pedir revisión, contador de auto-aprobación (5 días) y botón directo al chat.

### 3.8 Registro, Login, Footer, Navegación Móvil y Paneles Privados
- **Registro e inicio de sesión:** Acceso rápido con Google o email; una sola cuenta permite alternar entre Comprador (Cliente) y Vendedor (Freelancer) en un clic.
- **Footer global:** Presente en todas las rutas públicas; agrupa Categorías reales, Para Clientes, Para Profesionales y Confianza/Pagos, más selector de idioma/moneda.
- **Navegación móvil:** Barra inferior fija (`Inicio`, `Explorar`, `Proyectos`, `Mensajes`, `Perfil/Panel`) complementada por menú lateral para cambios de modo y configuración.
- **Paneles privados:**
  - *Panel del Cliente:* Pagos resguardados en pedidos activos, alertas de entregas esperando revisión, encargos publicados y contrataciones recientes con acceso directo al chat.
  - *Panel del Freelancer:* Checklist de activación (perfil completo, identidad verificada, primer servicio), saldo disponible para retirar, dinero por cobrar en pedidos activos, gestión rápida de servicios (ver/editar/pausar) y pedidos recibidos.

---

## 4. Qué Aprovechar en WorkIn y Qué Descartar

| Decisión | Elementos | Justificación para WorkIn |
|---|---|---|
| **Adoptar y adaptar** | Home de estanterías reales, buscador global hacia catálogo URL-sincronizado, sub-barra de categorías, `ServiceCard` con `"Desde"`, caja sticky de 3 paquetes (`Básico/Estándar/Premium`), galería + servicios similares, stepper de contratación, footer global, barra móvil inferior y **copy 100% humano sin jerga técnica**. | Resuelve la conversión de visitante a comprador y aprovecha tablas ya existentes en Supabase (`service_packages`, `public_profiles`) sin tocar el backend. |
| **Conservar como ventaja propia de WorkIn** | Identidad visual *Obsidian & Emerald Trust*, modelo híbrido (Servicios Fijos + Proyectos Abiertos con propuestas por hitos), comisiones bajas **5% + 5%** (vs. 20% de Fiverr), multimoneda **BOB/USD**, pagos locales (**QR Simple Bolivia**, Tarjeta, **Solana USDC**, Billetera interna) y verificación de identidad obligatoria para freelancers. | Diferenciadores reales de WorkIn para el mercado boliviano e internacional. |
| **Descartar de Fiverr** | Colores/tipografía de Fiverr, pop-ups agresivos de upsell antes del checkout, algoritmos opacos de "niveles de vendedor" ficticios, y categorías vacías sin soporte real en BD. | Evita fricción innecesaria y cumple la regla de no inventar métricas ni datos ficticios. |
