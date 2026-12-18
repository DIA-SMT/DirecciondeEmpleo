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
- `index.html`: la página completa en **un solo archivo** (HTML + CSS + JS, sin build). El logo de la Muni va embebido en base64 (webp). Los datos vienen del servidor: abierta como archivo suelto no tiene cursos ni cuentas.
- `demo/index.html`: la versión anterior, con 312 personas inventadas y datos en el navegador, para mostrar. Se ve en `/demo/`. No se actualiza.
- `propuesta/index.html`: página con la propuesta (diagnóstico, brechas, módulos, indicadores, próximos pasos).
- `servidor/`: servidor en Node con PostgreSQL: cuentas, datos, permisos y Migue. Ver su `README.md`.
- `README.md`: descripción para humanos.

## Cómo está armado `index.html`
- **Página pública** (sin sesión), ordenada según lo que pidió Marco: menú fijo; carrusel de 3 slides (inscripciones, CV, empresas), cada una con un dibujo y sin CV de ejemplo ni montos (decisión de Mariana); cursos con filtros (Oficios, Emprender, Tecnología (COPIT), Orientación laboral) y requisitos de inscripción; cómo funciona; "Del curso al trabajo" (resultados: cuántos consiguieron, rubros donde entraron y oficios que más piden las empresas); franja de empresas con formulario **"Publicar una búsqueda"** (pedido para sumarse al convenio, llega a la oficina) y **seguimiento del pedido con un código** `EMP-0000`, donde la empresa ve su estado, los candidatos derivados y avisa si contrató; programas de empleo (Fomentar, Entrenamiento para el Trabajo, PIL); oficina municipal.
- Se sacaron a propósito, por redundantes o ajenos a la oficina municipal: "¿Qué necesitás?", la sección suelta de KPIs, Seguro por desempleo (lo tramita ANSES) Novedades (noticias de la Provincia), la slide del 41 % (repetía "Del curso al trabajo"), y la oficina y los WhatsApp provinciales.
- **Login solo para personas que buscan empleo**: correo + contraseña. "Crear cuenta" tiene 2 pasos: (1) correo y contraseña, (2) nombre completo, DNI, celular, fecha de nacimiento (18 o más), barrio, y las casillas de residencia y de uso de datos (texto a validar con Legales). Un DNI tiene una sola cuenta; si ya está en el registro, no se puede crear otra y hay que ir a la oficina. La contraseña olvidada la restablece la oficina, con el DNI a la vista.
- **Acceso del equipo escondido**: link chico "Acceso institucional" en el pie, o la ruta `#equipo`. No mostrarlo en el menú ni en el login principal (decisión de Mariana).
- **Vista persona** (`#cursos`, `#cv`, `#ofertas`, `#entrevista`, `#recorrido`): inscripción con cupos y lista de espera, CV armado paso a paso con Migue, ofertas de empresas con convenio, línea de tiempo del recorrido.
- **Práctica de entrevista con Migue Empleo** (`#entrevista`, objeto `E`): 4 preguntas cortas y directas, como una entrevista real (pedido de Mariana), respuesta con audio o por escrito y devolución final. Es un Migue aparte de los de Ambiente y Turismo, que no se tocan.
  - **Apariencia de Migue Empleo**: es el Migue 3D de la Ciudad; **la cara no se cambia ni se redibuja** (decisión de Mariana). Cada proyecto lo viste distinto: en Empleo va de amarillo y hay **dos, a propósito distintos** (pedido de Mariana): en el CV, con buzo y un CV (`hola`, `normal`, `piensa`, `feliz`; originales de Ferias recoloreados); en la entrevista, con suéter, camisa, lapicera y cuadernos (`entrevista`, y `entrevistaC` de cerca; original del Migue docente recoloreado). Están embebidos en `MIGUE`. `marco(pose, tamaño)` lo muestra y `gesto()` marca que está hablando. En la charla va uno solo, grande, arriba (sin carita en cada mensaje).
  - **Sigue el hilo** (pedido de Mariana): `preguntar()` recibe la charla como conversación (pregunta de Migue, respuesta de la persona), retoma algo puntual de lo que le dijeron y repregunta sobre eso. Si la persona no entendió, preguntó algo ("¿cuánto pagan?") o se fue de tema, Migue aclara y esa vuelta no cuenta (`cuenta: false`, en la charla `x`); se permiten `APARTES` aclaraciones. La práctica termina cuando contestó las 4 (`fin`).
  - Sin servidor o sin clave usa las preguntas fijas de `GUION` y lo avisa. Hace falta tener cuenta. La clave va solo en el `.env`.
  - **Voz** (`decir()`): la arma el servidor con `hablar()` de `ia.mjs`, por OpenRouter; `ACENTO` es lo que la hace sonar argentina, no sacarlo. Si falla, lee la voz del dispositivo. Es opcional (decisión de Mariana): habla solo al tocar "Escuchar la pregunta", nunca por su cuenta. Para que no tarde, `prevoz()` la prepara en silencio apenas aparece cada pregunta.
  - Toda la IA (preguntas, audio a texto, voz y CV) usa la misma clave de OpenRouter.
  - `medir()` calcula duración, pausas, entonación y volumen en el navegador. No evaluar emociones, personalidad ni tonada, y no poner puntajes.
  - La charla y los audios quedan solo en memoria: no guardarlos en `S` ni mostrarlos a la oficina o a las empresas.
  - Publicado para pruebas en https://empleo.195-35-42-168.sslip.io. Se sube con `servidor/desplegar.sh`; en ese servidor no tocar los otros proyectos.
  - A la IA no se mandan nombre, DNI, celular ni barrio.
- **Chat de ayuda con Migue** (pedido de Mariana, como el de Ferias): botón redondo abajo a la derecha (`#mcb`) que abre `#mch`. Está en la portada y en la cuenta de la persona, no en la oficina ni en `#cv` y `#entrevista`, que ya tienen su Migue (`verChat()`). Responde con `POST /api/ayuda` (sin cuenta, con límite por conexión y el mismo tope diario) usando solo `servidor/ayuda.mjs` (datos confirmados de la página: si cambian en la página, cambiarlos ahí) y los cursos de la base. Puede sugerir una sección (`ir`), que se muestra como botón. No da teléfono ni montos, no ve cuentas ni hace trámites. La charla queda solo en memoria y se borra al cambiar de cuenta.
- **Vista oficina** (`#panel`, `#personas`, `#cursos-of`, `#empresas`, `#oficios`, `#seguimiento`): embudo de inserción, inserción por curso, rubros y empresas que más contrataron; registro único por persona; cursos; empresas (pedidos desde la web, vacantes, padrón y derivación); demanda de oficios (con sugerencia según vacantes, gente capacitada sin derivar y lugares libres); controles a 3, 6 y 12 meses. Criterio de Mariana: no repetir el mismo dato en número y en barra.
- **Dónde se guardan los datos**: en PostgreSQL, a través de `servidor/`. **Las reglas viven solo en `servidor/reglas.mjs`** (cupos, espera, derivar, contratar, qué ve cada uno); la página no cambia datos por su cuenta: llama a `accion('nombre', {...})` y redibuja con lo que vuelve. `S` es una copia de lo que el servidor deja ver: una persona recibe solo su ficha; la oficina, todo; sin sesión, solo cursos y resultados generales.
- **Campos de los formularios**: `data-f` (`dni`, `tel`, `nombre`, `contacto`, `mail`, `telmail`, `cod`, `nac`) limita lo que se puede escribir (`FORMA`) y `FALTA` tiene el aviso, que sale debajo del campo con `aviso()`. DNI: 7 u 8 números. Celular: 10 números con característica, se guarda como `381 555 0000`. El servidor repite los controles en `util.mjs`. Dentro de una plantilla con acentos graves, las barras de `pattern` van dobles.
- **Registro único**: hay **una sola ficha por persona** en `S.pers` y la usan la web y la oficina. `yo()` devuelve la ficha de quien entró. No crear copias de los datos de la persona.
  - `cs` son sus cursos: `{id, st, t}` con `st` = `insc`, `esp` (espera), `fin` (terminó) o `no` (no terminó). **Curso sin cupo cargado (`cupo: null`)**: quien se anota queda en `esp` y pasa a `insc`, por orden de llegada, cuando la oficina carga el cupo. Los cupos y la espera **se cuentan desde las personas** (`lib()`, `enCurso()`, `enEspera()`); al liberarse un lugar entra la primera en espera (`subirEspera()`).
  - `et` solo dice la situación laboral: 0, 3 derivada, 4 consiguió trabajo, 5 sigue a los 6 meses; `baja` = dejó el trabajo. El estado que se muestra sale de `est()`.
  - La empresa y los puestos cubiertos cambian **solo** con `derivar()`, `contratar()`, `noQuedo()` y `descubrir()`. Para registrar un trabajo hay que decir dónde: empresa con convenio u "Otra empresa, sin convenio" (`otra`).
  - `hist` guarda el historial con fecha; `fd` y `fh` son las fechas de derivación y de ingreso. Los controles vencen a los 3, 6 y 12 meses de `fh`.
- **Empresas y oficios sin repetidos**: `canonO()` unifica oficios ("electricistas" = "Electricista") y `empIgual()` reconoce a una empresa que ya tiene convenio. Los pedidos (`S.sol`, `st`: `rec`, `pub`, `no`) se aprueban con "Sumar al convenio" o "Publicar búsqueda"; los pendientes se avisan en `#oficios`.
- **Cómo se mide (`stats()`)**: el dato principal es cuántos consiguieron trabajo **de quienes terminaron un curso**; al lado va el porcentaje sobre todos los inscriptos. Quien espera que termine su curso todavía no cuenta.
- **Actualización automática**: `alDia()` pregunta cada 8 segundos si cambió la versión de los datos y redibuja, también entre computadoras distintas. Si hay algo escrito sin guardar avisa "Hay datos nuevos" en vez de pisarlo, y no interrumpe la práctica de entrevista. `#personas` muestra primero el último movimiento.
- **Sin alta en el mostrador**: Mariana pidió sacarla; las personas se registran desde la web. Lista de inscriptos, espera y "Terminaron todos": `#cursos-of`, "Ver lista".
- **Cursos (oficina)**: días de lunes a viernes (la Dirección cierra los fines de semana), horario y fecha con opciones; eliminar archiva el curso en `S.elim` para no perder el historial; "Reabrir curso" crea otra comisión con los mismos datos y pasa a la gente en espera.
- **Modo claro y nocturno**: botón sol/luna; atributo `data-mode` en `<html>` y `color-scheme` inline; se guarda en `localStorage` (`empleo-mode`). Por defecto, nocturno.
- Vistas en los objetos `V` (HTML) y `A` (eventos), ruteo por `location.hash`. En `localStorage` queda solo el modo claro o nocturno.
- **Mi CV con Migue** (`#cv`, objeto `K`, pasos en `CVP`): primero pregunta a qué puesto se quiere postular (pedido de Mariana) y sigue con estudios, experiencia, habilidades y disponibilidad; al final `armarCv()` escribe el perfil y las tareas con `POST /api/cv/mejorar`, y la persona revisa, cambia y guarda. Sin IA usa `perfilSimple()`. Nunca pisar el texto propio sin dejar "Volver a mi texto".
  - Datos en `p.cv`: `pu` puesto, `est` estudios, `exp`, `hab`, `disp`, `car` carnet, `dice` sus palabras, `perfil`. `cvDe()` completa los CV viejos que no tienen todo. `opPuestos()` es la misma lista en el CV y en la entrevista.
  - Cada pregunta aparece solo si corresponde (`pide()`): el título solo en carreras y cursos, el año solo si terminó, los trabajos solo si respondió que sí (`tr`: `si` o `no`). `faltaCv()` marca lo mínimo para seguir; lo demás dice "opcional".
  - "Empezar de cero" arma otro en `K.nuevo` y el guardado queda igual hasta tocar "Guardar"; "Eliminar CV" usa la acción `borrarCv`.
  - Pantalla final en dos recuadros: el CV con sus acciones debajo, y "Editar el CV" con Guardar. El CV usa los colores de la página; blanco es solo el PDF (pedido de Mariana).
  - Tono formal y en segunda persona: nada de "changas" ni "como te salga". Si falta algo, `aviso()` muestra "Campo incompleto" debajo del campo.
  - La indicación a la IA pide lenguaje neutro, no inventar ni exagerar, y no nombrar hijos, edad ni salud.
- La **descarga del CV en PDF** funciona en cualquier navegador: jsPDF 2.5.1 va incluido (minificado) en el último `<script>` del archivo; no editarlo. Dentro de Claude el guardado pasa por `claude.use('downloads')`.

## Estilo visual (seguirlo)
Inspirado en las páginas municipales https://appplazas.smt.gob.ar/ y https://feria.smt.gob.ar/:
Además sigue el **manual de marca de la Ciudad (junio 2025)**:
- Colores de marca: azul `#0066ff`, celeste `#2eb1ff`, amarillo `#f4dc00`, gris `#333333`. Fondo nocturno azul marino `#0b1a2e`, tarjetas `#11243d`, bordes `#1f3554`.
- Tipografía **Poppins** (títulos en 700, subtítulos en 600). Bordes redondeados grandes (20–30 px), botones tipo píldora.
- **Logo oficial** (`.marca`, variables `--neg` para fondo oscuro y `--pos` para claro): no rearmarlo con texto, recolorearlo, rotarlo, animarlo ni ponerle sombra. Al lado va una línea fina y el nombre del área (`.area`).
- `.hoja` (dos esquinas redondas y dos rectas, como los pétalos del símbolo) para íconos y números; `.agua` pone el símbolo de fondo, en un solo color y muy suave.
- Cada oficio tiene siempre el mismo color (`colC()`).
- **Animaciones**: `entrada()` corre solo al entrar a una pantalla; al guardar o al actualizarse sola, `rerender()` redibuja sin animar (`quieto`). En la portada los bloques aparecen al bajar (`.espera`). Con "reducir movimiento" en el dispositivo (o los efectos de Windows apagados) `<html>` lleva `data-calmo` y no se mueve nada, salvo que la persona toque "Activar animaciones" en el pie.
- **Lenguaje neutro** al hablar de una persona concreta: "Consiguió el puesto", "Derivación en curso", nunca "La contrataron" ni "Derivado". No deducir el género por el nombre.
- **Sin huecos vacíos** (criterio de Mariana): no poner al lado dos tarjetas con listas de largo distinto. Las listas usan `rg()` o `conMas()`, que reparten las filas en columnas, y `.g3`/`.g4` estiran la última fila.
- Textos cortos, en segunda persona ("Inscribite", "Armá tu CV").

## Datos reales y de ejemplo
- **Reales** (de empleotucuman.gob.ar, diciembre 2026; la página no dice desde cuándo rigen los montos): programas Fomentar Empleo, Entrenamiento para el Trabajo ($190.000/mes, 3 a 6 meses, 20 h semanales), Programa de Inserción Laboral ($13.000 a $52.000/mes hasta 12 meses), Seguro por desempleo; oficinas, teléfonos y WhatsApp (Formación Profesional 381 544-2347, Intermediación 381 571-4747, Mesa de ayuda 381 539-4552).
- **Cursos reales** (`servidor/cursos.mjs`, se cargan una sola vez, con la base vacía; después los edita la oficina): los que dio la Dirección municipal en 2026 según notas de prensa, con sus horarios y última edición (`ed`); los de tecnología, con el COPIT. Donde la prensa no da el horario dice "Horario a confirmar". No sumar cursos que no estén confirmados. Las fechas del próximo ciclo no existen todavía: `inicio` vacío se muestra como "Próximo ciclo: fecha a confirmar". Todos en Av. Juan B. Justo 951, salvo los virtuales.
- **Requisitos reales de inscripción**: mayor de 18 años, vivir en San Miguel de Tucumán, copia del DNI, celular y correo electrónico.
- **Nada inventado en `index.html`**: personas, empresas, vacantes, cupos y resultados arrancan vacíos y los cargan la gente y la oficina. Los resultados públicos aparecen recién cuando 10 personas terminaron un curso. Los datos de ejemplo están solo en `demo/`. Para probar, usar nombres y correos claramente falsos (`@example.com`) y borrarlos después.
- **Todavía es versión de prueba**: no cargar datos de personas reales hasta que Legales revise el consentimiento.
- **A confirmar con la oficina** (no publicarlo como cierto): los montos de los programas (Mariana pidió sacarlos de la página), el teléfono (la web provincial publica `381 203896`, que tiene un dígito menos), si los cursos dan certificado, si los del COPIT son gratuitos y los cupos de cada curso.
- **No prometer en la página lo que todavía no existe**: avisos automáticos por WhatsApp ni armado del CV con Migue.

## Próximos pasos
1. Verificar el correo al crear la cuenta y permitir recuperar la contraseña por correo (hoy la restablece la oficina). Guardar una copia diaria fuera del servidor.
2. Consentimiento y protección de datos personales (Ley 25.326).
3. Validar todo con el equipo de Luis Chalín antes de construir la versión real.
