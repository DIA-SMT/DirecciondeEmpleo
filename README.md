# DirecciondeEmpleo

Prototipo de la plataforma de empleo para la **Dirección de Empleo y Emprendimientos** de la Municipalidad de San Miguel de Tucumán, hecho por el área de Inteligencia Artificial.

## Qué hay en este repositorio

| Archivo | Qué es |
|---|---|
| `index.html` | Prototipo navegable de la plataforma: inicio público (cursos, resultados, empresas que publican búsquedas, programas y oficinas); cuenta para personas que buscan empleo (cursos, CV, ofertas, recorrido); y panel de la oficina (recorrido del curso al trabajo, personas con su CV, cursos con lista de inscriptos, empresas, demanda de oficios y seguimiento), todo conectado con un registro único por persona. |
| `propuesta/index.html` | Página con la propuesta: diagnóstico de la oficina, brechas, módulos, indicadores y próximos pasos. |

Son páginas HTML autocontenidas: se abren directamente en el navegador, sin instalar nada.

## Cómo verlo

- Abrí `index.html` en el navegador.
- Para el acceso del equipo de la oficina, agregá `#equipo` al final de la dirección.
- Hay modo claro y nocturno (botón con sol o luna).

## Importante

- **Datos de ejemplo:** personas, empresas, cupos y resultados (312 inscriptos, 57 % de quienes terminaron consiguió trabajo, etc.) son inventados para la demo.
- **Cursos reales:** son los que dio la Dirección municipal en 2026, según notas de prensa, con los horarios de ese ciclo. La fecha del próximo ciclo está a confirmar y los cupos son de ejemplo.
- **Datos reales:** programas de empleo, montos y dirección de la oficina salen de [empleotucuman.gob.ar](https://empleotucuman.gob.ar/) (diciembre de 2026).
- **Login de prueba:** no valida ni guarda contraseñas. Las cuentas y lo que se carga quedan solo en el navegador (localStorage).
- **PDF del CV:** se descarga desde cualquier navegador, sin conexión a internet (usa jsPDF, incluido en `index.html`).
- **IA del CV:** el botón "Mejorar redacción con IA" usa funciones de Claude y solo aparece cuando la página se abre como artifact en claude.ai. Fuera de Claude se oculta; para producción hay que conectarlo a un backend propio.

## Próximos pasos para producción

1. Backend con base de datos y autenticación real (registro con correo y contraseña cifrada).
2. Integración con Migue (WhatsApp) para avisos y armado de CV.
3. Carga real de cursos, empresas con convenio y vacantes por parte de la oficina.
4. Consentimiento y protección de datos personales (Ley 25.326).
