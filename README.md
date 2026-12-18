# DirecciondeEmpleo

Prototipo de la plataforma de empleo para la **Dirección de Empleo y Emprendimientos** de la Municipalidad de San Miguel de Tucumán, hecho por el área de Inteligencia Artificial.

## Qué hay en este repositorio

| Archivo | Qué es |
|---|---|
| `index.html` | La plataforma: inicio público (cursos, empresas que publican búsquedas, programas y oficina); cuenta para personas que buscan empleo (cursos, CV, ofertas, práctica de entrevista, recorrido); y panel de la oficina (personas con su CV, cursos, empresas, demanda de oficios y seguimiento). |
| `demo/index.html` | La versión anterior, con datos inventados, para mostrar cómo se ve con mucha gente cargada. |
| `servidor/` | El programa que guarda los datos (PostgreSQL), maneja las cuentas y permisos, y conecta a Migue Empleo con la IA. Se usa según su `README.md`. |
| `propuesta/index.html` | Página con la propuesta: diagnóstico de la oficina, brechas, módulos, indicadores y próximos pasos. |

## Cómo verlo

- Publicada para pruebas: https://empleo.195-35-42-168.sslip.io. La demo está en `/demo/`.
- En una computadora: seguí los pasos de `servidor/README.md`.
- Para el acceso del equipo de la oficina, agregá `#equipo` al final de la dirección.
- Hay modo claro y nocturno (botón con sol o luna).

## Importante

- **Versión de prueba:** no cargar datos de personas reales hasta que Legales revise el consentimiento (Ley 25.326).
- **Sin datos inventados:** personas, empresas, vacantes, cupos y resultados arrancan vacíos. Los inventados están solo en la demo.
- **Cursos reales:** son los que dio la Dirección municipal en 2026, según notas de prensa, con los horarios de ese ciclo. La fecha y los cupos del próximo ciclo los carga la oficina.
- **Datos reales:** programas de empleo (sin montos, falta confirmarlos) y dirección de la oficina salen de [empleotucuman.gob.ar](https://empleotucuman.gob.ar/) (diciembre de 2026).
- **Cuentas:** cada persona ve solo lo suyo. Las contraseñas se guardan cifradas.
- **PDF del CV:** se descarga desde cualquier navegador, sin conexión a internet (usa jsPDF, incluido en `index.html`).
- **Práctica de entrevista:** sin la clave de IA, Migue hace preguntas fijas y comenta cómo se habló, no lo que se dijo. Los audios y las respuestas no se guardan.
- **CV con Migue:** pregunta el puesto, los estudios, la experiencia, las habilidades y la disponibilidad, y con eso escribe el CV. Usa la misma clave de IA; sin clave arma un perfil simple con las respuestas. No manda nombre, DNI ni celular.

## Próximos pasos para producción

1. Consentimiento y protección de datos personales, revisados por Legales.
2. Que la oficina cargue cupos, fechas, empresas con convenio y vacantes.
3. Verificar el correo al registrarse y recuperar la contraseña por correo.
4. Integración con Migue (WhatsApp) para avisos y armado de CV.
