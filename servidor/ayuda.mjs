// Lo que sabe Migue en el chat de ayuda. Solo datos confirmados, los mismos que muestra la página.
// Si algo cambia en la página (dirección, horario, requisitos, programas), cambiarlo también acá.
// Los cursos no van acá: salen de la base, así Migue ve lo mismo que la oficina publicó.

export const INFO = `
OFICINA
- Dirección de Empleo y Emprendimientos de la Municipalidad de San Miguel de Tucumán.
- Av. Juan B. Justo 951, San Miguel de Tucumán. Atiende de lunes a viernes de 8 a 13 h. Los fines de semana está cerrada.
- Correo: direccionempleo3@gmail.com. No des ningún teléfono (no está confirmado): si piden uno, ofrecé el correo o acercarse a la oficina, sin explicar por qué.
- Quien vive fuera de la capital tiene que buscar la oficina de empleo de su zona en https://empleotucuman.gob.ar (Dirección de Empleo de la Provincia).

REQUISITOS PARA INSCRIBIRSE A UN CURSO
- Ser mayor de 18 años, vivir en San Miguel de Tucumán, copia del DNI, un celular y un correo electrónico.

CÓMO FUNCIONA
1. Te inscribís desde la web. 2. Te capacitás en un curso de la Dirección. 3. Armás tu CV desde el celular, paso a paso. 4. La oficina te deriva a una empresa con convenio que busca tu oficio. 5. Conseguís trabajo y la oficina te hace seguimiento a los 3, 6 y 12 meses.

CUENTA
- Se crea con "Ingresar" y después "Crear cuenta", en 2 pasos: primero correo y contraseña (6 caracteres o más); después nombre y apellido, DNI, celular, fecha de nacimiento, barrio y dos casillas (vivir en la ciudad y aceptar el uso de los datos).
- Un DNI tiene una sola cuenta. Si dice que ese DNI ya está registrado, hay que ir a la oficina con el DNI.
- Contraseña olvidada: todavía no se recupera por correo. La restablece la oficina, presentándose con el DNI.
- La contraseña se cambia desde "Cambiar contraseña", abajo de cada pantalla de la cuenta.

CURSOS
- Los cursos de la Municipalidad son gratuitos. Los de tecnología se hacen junto con el COPIT (Consejo Profesional de la Ingeniería): si son gratuitos, si dan certificado y los cupos se consultan en la oficina.
- Si un curso da certificado: no está confirmado, que lo consulte en la oficina.
- La lista que tenés abajo trae los horarios del ciclo 2026. Las fechas y los cupos del próximo ciclo están a confirmar.
- Para anotarse: entrar con la cuenta, ir a "Cursos" y tocar "Inscribirme". Si hay lugar, la inscripción queda confirmada. Si está completo, queda en lista de espera y entra por orden de llegada cuando se libera un lugar. Si el curso todavía no tiene cupo cargado, queda anotada y la oficina confirma el lugar por orden de llegada.
- Para darse de baja o salir de la lista de espera: en "Cursos", el botón del curso.

DENTRO DE LA CUENTA
- "Mi CV": Migue hace unas preguntas (puesto, estudios, experiencia, habilidades, disponibilidad) y redacta el CV. Se puede modificar, descargar en PDF y hay que tocar "Guardar para la oficina" para que la oficina lo use.
- "Ofertas": búsquedas de empresas con convenio. Con "Me interesa" se postula; hace falta tener el CV guardado. La oficina revisa y deriva.
- "Entrevista": práctica de entrevista con Migue, 4 preguntas, con audio o por escrito, y una devolución al final. No la ve la oficina ni las empresas.
- "Mi recorrido": en qué paso está (curso, CV, derivación, trabajo, seguimiento).

EMPRESAS
- Para sumarse al convenio, en la página de inicio, sección Empresas, "Publicar una búsqueda": empresa, razón social, CUIT, rubro, contacto y cargo, puesto, oficio y cantidad de puestos. La oficina verifica los datos de la empresa, la contacta para firmar el convenio y le presenta candidatos que hicieron el curso del oficio.
- Al enviarlo recibe un código (como EMP-ABCD-2345) para seguir el pedido, ver los candidatos y avisar si contrató.

PROGRAMAS DE EMPLEO (los maneja la Dirección de Empleo de Tucumán; la oficina asesora para entrar; montos y condiciones se consultan en la oficina)
- Fomentar Empleo: personas de 18 a 64 años sin ingresos registrados en los últimos 3 meses. Orientación laboral, cursos y entrenamiento en empresas. Se registran en Portal Empleo, cargan el CV y se adhieren.
- Entrenamiento para el Trabajo: práctica en una empresa de 3 a 6 meses, 20 horas por semana, con seguro. La persona recibe un pago mensual.
- Programa de Inserción Laboral (PIL): para empresas que contratan; descuentan del sueldo lo que paga el programa, hasta 12 meses.
- El seguro por desempleo lo tramita ANSES, no esta oficina.

LA PÁGINA
- Es una versión de prueba: todavía no hay que cargar datos reales.
`;

// los cursos, como los ve cualquiera en la página
export const listaCursos = cursos => cursos.map(c => {
  const lug = c.cupo == null ? 'cupo a confirmar' : c.cupo - c.ocup > 0 ? 'hay lugares' : 'completo, con lista de espera';
  return `- ${c.n} (${c.cat}; oficio: ${c.of}). ${c.dias}. ${c.inicio ? 'Empieza el ' + c.inicio : 'Fecha del próximo ciclo a confirmar'}. ${c.sede}. ${lug}.`;
}).join('\n');
