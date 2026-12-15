# Contexto del proyecto: Plataforma de la Dirección de Empleo

Prototipo hecho por el **área de Inteligencia Artificial de la Municipalidad de San Miguel de Tucumán** (Mariana, con Marco como director del área) para la **Dirección de Empleo y Emprendimientos** municipal. Responder y escribir en **español rioplatense**.

## Qué pidió el director (Marco)
Una plataforma para la oficina de empleo que permita:
1. Armar un CV.
2. Detectar qué oficios hacen falta.
3. Una bolsa de empresas que tengan convenio con la Muni.
4. Inscribirse a los cursos (hoy es solo presencial, con DNI).
5. Medir cuántas personas que se capacitan consiguen trabajo, y dónde.

Hoy la oficina no tiene ningún sistema propio: usa Portal Empleo (Nación) y SIPE (Provincia), y la inscripción y el seguimiento son en papel o planillas.

## La oficina
- **Dirección de Empleo y Emprendimientos (municipal)**: director Luis Chalín, depende de la Secretaría de Gobierno. Av. Juan B. Justo 951, lunes a viernes de 8 a 13 h. Tel. 381 203896, direccionempleo3@gmail.com.
- No confundir con la **Dirección de Empleo de Tucumán (provincial)**: Laprida 55, director Julio Jarma, sitio https://empleotucuman.gob.ar/ (coordina 47 oficinas de empleo, entre ellas la municipal).

## Archivos
- `index.html`: prototipo completo en **un solo archivo** (HTML + CSS + JS, sin build). El logo de la Muni va embebido en base64 (webp).
- `propuesta/index.html`: página con la propuesta (diagnóstico, brechas, módulos, indicadores, próximos pasos).
- `README.md`: descripción para humanos.

## Cómo está armado `index.html`
- **Página pública** (sin sesión), ordenada según lo que pidió Marco: menú fijo; carrusel de 4 slides (inscripciones, 41 % consiguió trabajo, CV con Migue, empresas); cursos con filtros por categoría (inscripción); cómo funciona; "Del curso al trabajo" (resultados: cuántos consiguieron, rubros donde entraron y oficios que más piden las empresas); franja de empresas con formulario **"Publicar una búsqueda"** (pedido para sumarse al convenio, llega a la oficina); programas de empleo (Fomentar, Entrenamiento para el Trabajo, PIL); oficinas.
- Se sacaron a propósito, por redundantes o ajenos a la oficina municipal: "¿Qué necesitás?", la sección suelta de KPIs, Seguro por desempleo (lo tramita ANSES) y Novedades (noticias de la Provincia).
- **Login solo para personas que buscan empleo**: correo + contraseña. "Crear cuenta" tiene 2 pasos: (1) correo y contraseña, (2) nombre completo, DNI y celular.
- **Acceso del equipo escondido**: link chico "Acceso institucional" en el pie, o la ruta `#equipo`. No mostrarlo en el menú ni en el login principal (decisión de Mariana).
- **Vista persona** (`#cursos`, `#cv`, `#ofertas`, `#recorrido`): inscripción con cupos y lista de espera, CV guiado con vista previa, ofertas de empresas con convenio, línea de tiempo del recorrido.
- **Vista oficina** (`#panel`, `#personas`, `#cursos-of`, `#empresas`, `#oficios`, `#seguimiento`): embudo de inserción, inserción por curso, rubros y empresas que más contrataron; registro único por persona; cursos; empresas (pedidos desde la web, vacantes, padrón y derivación); demanda de oficios con cupos de cursos y sugerencia; controles a 3, 6 y 12 meses.
- **Todo está conectado (registro único)**: cuando alguien crea su cuenta, se inscribe, guarda el CV o marca "Me interesa", aparece en `#personas` con la etiqueta "Cuenta web" (función `syncMe()`); en `#empresas` sale primero como "Se postuló" en los candidatos de esa vacante; lo que la oficina cambia (curso terminado, derivado, contratado) se ve en "Mi recorrido". Los pedidos de empresas (`S.sol`) se aprueban con "Sumar al convenio", que crea la empresa (`S.empx`) y publica la vacante.
- **Modo claro y nocturno**: botón sol/luna; atributo `data-mode` en `<html>` y `color-scheme` inline; se guarda en `localStorage` (`empleo-mode`). Por defecto, nocturno.
- Datos: arrays `CURSOS`, `EMP`, `VAC` y `genPersonas()` (312 personas generadas con semilla). Estado en `localStorage` con la clave `empleo-proto-v2`. Vistas en los objetos `V` (HTML) y `A` (eventos), ruteo por `location.hash`.
- El botón **"Mejorar redacción con IA"** y la **descarga del CV en PDF** usan `claude.use('sample')` y `claude.use('downloads')`, que solo existen cuando la página corre como artifact en claude.ai. Fuera de Claude se ocultan.

## Estilo visual (seguirlo)
Inspirado en las páginas municipales https://appplazas.smt.gob.ar/ y https://feria.smt.gob.ar/:
- Fondo azul marino `#0b1a2e`, tarjetas `#11243d`, bordes `#1f3554`; azul principal `#0567f2`, celeste `#8ec2fc`, amarillo `#f6c90e`.
- Tipografía **Inter** (títulos en 800). Bordes redondeados grandes (20–26 px), botones tipo píldora.
- Textos cortos, en segunda persona ("Inscribite", "Armá tu CV").

## Datos reales y de ejemplo
- **Reales** (de empleotucuman.gob.ar, diciembre 2026): programas Fomentar Empleo, Entrenamiento para el Trabajo ($190.000/mes, 3 a 6 meses, 20 h semanales), Programa de Inserción Laboral ($13.000 a $52.000/mes hasta 12 meses), Seguro por desempleo; oficinas, teléfonos y WhatsApp (Formación Profesional 381 544-2347, Intermediación 381 571-4747, Mesa de ayuda 381 539-4552); novedades; líneas de Tucumán Capacita.
- **De ejemplo** (marcarlo siempre en la página): personas, empresas, vacantes, fechas, cupos y resultados (312 inscriptos, 41 %, etc.). No usar nombres de personas reales en los datos de ejemplo.
- El login es de demo: no valida ni guarda contraseñas.

## Próximos pasos
1. **IA del CV fuera de Claude**: crear un endpoint en el backend (idealmente el de **Migue**, el chatbot de WhatsApp de la Muni) tipo `POST /api/cv/mejorar` que reciba `{perfil, experiencias, cursos}` y devuelva `{perfil, tareas[]}` con el mismo prompt que usa `improve()` en `index.html`. La web llama a ese endpoint; Migue lo usa por WhatsApp. La clave de la API nunca va en el HTML.
2. **PDF del CV** sin depender de Claude: descarga normal desde el navegador con jsPDF.
3. Backend real con base de datos y autenticación (contraseñas cifradas), carga de cursos, empresas y vacantes por la oficina.
4. Consentimiento y protección de datos personales (Ley 25.326).
5. Validar todo con el equipo de Luis Chalín antes de construir la versión real.
