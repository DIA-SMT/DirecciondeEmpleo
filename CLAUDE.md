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
- **Página pública** (sin sesión), ordenada según lo que pidió Marco: menú fijo; carrusel de 3 slides (inscripciones, CV, empresas); cursos con filtros (Oficios, Emprender, Tecnología (COPIT), Orientación laboral) y requisitos de inscripción; cómo funciona; "Del curso al trabajo" (resultados: cuántos consiguieron, rubros donde entraron y oficios que más piden las empresas); franja de empresas con formulario **"Publicar una búsqueda"** (pedido para sumarse al convenio, llega a la oficina) y **seguimiento del pedido con un código** `EMP-0000`, donde la empresa ve su estado, los candidatos derivados y avisa si contrató; programas de empleo (Fomentar, Entrenamiento para el Trabajo, PIL); oficina municipal.
- Se sacaron a propósito, por redundantes o ajenos a la oficina municipal: "¿Qué necesitás?", la sección suelta de KPIs, Seguro por desempleo (lo tramita ANSES) Novedades (noticias de la Provincia), la slide del 41 % (repetía "Del curso al trabajo"), y la oficina y los WhatsApp provinciales.
- **Login solo para personas que buscan empleo**: correo + contraseña. "Crear cuenta" tiene 2 pasos: (1) correo y contraseña, (2) nombre completo, DNI, celular, fecha de nacimiento (18 o más), barrio, y las casillas de residencia y de uso de datos (texto a validar con Legales). Un DNI tiene una sola cuenta; si ya está en el registro, se vincula solo si coincide el celular (en la versión real hay que verificar la identidad).
- **Acceso del equipo escondido**: link chico "Acceso institucional" en el pie, o la ruta `#equipo`. No mostrarlo en el menú ni en el login principal (decisión de Mariana).
- **Vista persona** (`#cursos`, `#cv`, `#ofertas`, `#recorrido`): inscripción con cupos y lista de espera, CV guiado con vista previa, ofertas de empresas con convenio, línea de tiempo del recorrido.
- **Vista oficina** (`#panel`, `#personas`, `#cursos-of`, `#empresas`, `#oficios`, `#seguimiento`): embudo de inserción, inserción por curso, rubros y empresas que más contrataron; registro único por persona; cursos; empresas (pedidos desde la web, vacantes, padrón y derivación); demanda de oficios (con sugerencia según vacantes, gente capacitada sin derivar y lugares libres); controles a 3, 6 y 12 meses. Criterio de Mariana: no repetir el mismo dato en número y en barra.
- **Registro único**: hay **una sola ficha por persona** en `S.pers` y la usan la web y la oficina. `yo()` devuelve la ficha de quien entró; `S.acc` solo guarda correo → id. No crear copias de los datos de la persona.
  - `cs` son sus cursos: `{id, st, t, ed}` con `st` = `insc`, `esp` (espera), `fin` (terminó) o `no` (no terminó). `ed:'2026'` marca el ciclo ya cerrado. Los cupos y la espera **se cuentan desde las personas** (`lib()`, `enCurso()`, `enEspera()`); al liberarse un lugar entra la primera en espera (`subirEspera()`).
  - `et` solo dice la situación laboral: 0, 3 derivada, 4 consiguió trabajo, 5 sigue a los 6 meses; `baja` = dejó el trabajo. El estado que se muestra sale de `est()`.
  - La empresa y los puestos cubiertos cambian **solo** con `derivar()`, `contratar()`, `noQuedo()` y `descubrir()`. Para registrar un trabajo hay que decir dónde: empresa con convenio u "Otra empresa, sin convenio" (`otra`).
  - `hist` guarda el historial con fecha; `fd` y `fh` son las fechas de derivación y de ingreso. Los controles vencen a los 3, 6 y 12 meses de `fh`.
- **Empresas y oficios sin repetidos**: `canonO()` unifica oficios ("electricistas" = "Electricista") y `empIgual()` reconoce a una empresa que ya tiene convenio. Los pedidos (`S.sol`, `st`: `rec`, `pub`, `no`) se aprueban con "Sumar al convenio" o "Publicar búsqueda"; los pendientes se avisan en `#oficios`.
- **Cómo se mide (`stats()`)**: el dato principal es cuántos consiguieron trabajo **de quienes terminaron un curso**; al lado va el porcentaje sobre todos los inscriptos. Quien espera que termine su curso todavía no cuenta.
- **Actualización automática**: un evento `storage` pone al día las otras pestañas del mismo navegador sin recargar (si hay algo escrito sin guardar, avisa "Hay datos nuevos" en vez de pisarlo). `#personas` muestra primero el último movimiento. Entre computadoras distintas hace falta el backend.
- **Sin alta en el mostrador**: Mariana pidió sacarla; las personas se registran desde la web. Lista de inscriptos, espera y "Terminaron todos": `#cursos-of`, "Ver lista".
- **Cursos (oficina)**: días de lunes a viernes (la Dirección cierra los fines de semana), horario y fecha con opciones; eliminar archiva el curso en `S.elim` para no perder el historial; "Reabrir curso" crea otra comisión con los mismos datos y pasa a la gente en espera.
- **Modo claro y nocturno**: botón sol/luna; atributo `data-mode` en `<html>` y `color-scheme` inline; se guarda en `localStorage` (`empleo-mode`). Por defecto, nocturno.
- Datos: arrays `CURSOS`, `EMP`, `VAC` y `genPersonas()` (312 personas generadas con semilla). Estado en `localStorage` con la clave `empleo-proto-v4` (subir el número cuando cambien los datos base). Vistas en los objetos `V` (HTML) y `A` (eventos), ruteo por `location.hash`.
- El botón **"Mejorar redacción con IA"** usa `claude.use('sample')`, que solo existe cuando la página corre como artifact en claude.ai. Fuera de Claude se oculta.
- La **descarga del CV en PDF** funciona en cualquier navegador: jsPDF 2.5.1 va incluido (minificado) en el último `<script>` del archivo; no editarlo. Dentro de Claude el guardado pasa por `claude.use('downloads')`.

## Estilo visual (seguirlo)
Inspirado en las páginas municipales https://appplazas.smt.gob.ar/ y https://feria.smt.gob.ar/:
- Fondo azul marino `#0b1a2e`, tarjetas `#11243d`, bordes `#1f3554`; azul principal `#0567f2`, celeste `#8ec2fc`, amarillo `#f6c90e`.
- Tipografía **Inter** (títulos en 800). Bordes redondeados grandes (20–26 px), botones tipo píldora.
- **Lenguaje neutro** al hablar de una persona concreta: "Consiguió el puesto", "Derivación en curso", nunca "La contrataron" ni "Derivado". No deducir el género por el nombre.
- **Sin huecos vacíos** (criterio de Mariana): no poner al lado dos tarjetas con listas de largo distinto. Las listas usan `rg()` o `conMas()`, que reparten las filas en columnas, y `.g3`/`.g4` estiran la última fila.
- Textos cortos, en segunda persona ("Inscribite", "Armá tu CV").

## Datos reales y de ejemplo
- **Reales** (de empleotucuman.gob.ar, diciembre 2026; la página no dice desde cuándo rigen los montos): programas Fomentar Empleo, Entrenamiento para el Trabajo ($190.000/mes, 3 a 6 meses, 20 h semanales), Programa de Inserción Laboral ($13.000 a $52.000/mes hasta 12 meses), Seguro por desempleo; oficinas, teléfonos y WhatsApp (Formación Profesional 381 544-2347, Intermediación 381 571-4747, Mesa de ayuda 381 539-4552).
- **Cursos reales** (array `CURSOS`): los que dio la Dirección municipal en 2026 según notas de prensa, con sus horarios y última edición (`ed`); los de tecnología, con el COPIT. Donde la prensa no da el horario dice "Horario a confirmar". No sumar cursos que no estén confirmados. Las fechas del próximo ciclo no existen todavía: `inicio` vacío se muestra como "Próximo ciclo: fecha a confirmar". Todos en Av. Juan B. Justo 951, salvo los virtuales.
- **Requisitos reales de inscripción**: mayor de 18 años, vivir en San Miguel de Tucumán, copia del DNI, celular y correo electrónico.
- Los oficios de `VAC`, `RUB`, `ICO` y los pesos de `genPersonas()` dependen de `CURSOS`: si cambia uno, revisar todos. Las comisiones comparten la base del id (`elec`, `elec-2`).
- **De ejemplo** (marcarlo siempre en la página): personas, empresas, vacantes, cupos y resultados (312 inscriptos, 57 % de quienes terminaron, etc.). Las empresas llevan "Demo" en el nombre para no coincidir con comercios reales. No usar nombres de personas reales en los datos de ejemplo.
- El login es de demo: no valida ni guarda contraseñas.
- **A confirmar con la oficina** (no publicarlo como cierto): el teléfono (la web provincial publica `381 203896`, que tiene un dígito menos), si los cursos dan certificado y si los del COPIT son gratuitos.
- **No prometer en la página lo que todavía no existe**: avisos automáticos por WhatsApp ni armado del CV con Migue.

## Próximos pasos
1. **IA del CV fuera de Claude**: crear un endpoint en el backend (idealmente el de **Migue**, el chatbot de WhatsApp de la Muni) tipo `POST /api/cv/mejorar` que reciba `{perfil, experiencias, cursos}` y devuelva `{perfil, tareas[]}` con el mismo prompt que usa `improve()` en `index.html`. La web llama a ese endpoint; Migue lo usa por WhatsApp. La clave de la API nunca va en el HTML.
2. Backend real con base de datos y autenticación (contraseñas cifradas), carga de cursos, empresas y vacantes por la oficina.
3. Consentimiento y protección de datos personales (Ley 25.326).
4. Validar todo con el equipo de Luis Chalín antes de construir la versión real.
