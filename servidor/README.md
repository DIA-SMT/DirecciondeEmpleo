# Servidor de Empleo

Sirve la página, guarda los datos en PostgreSQL, maneja las cuentas y conecta la práctica de entrevista de Migue Empleo con la IA (OpenRouter). Es independiente de los Migue de Ambiente y de Turismo.

## Usarlo en una computadora
Hace falta Node 22.9 o superior. En esta carpeta:

1. `npm install`
2. Crear `.env` a partir de `.env.example`, con `BASE_LOCAL=.base-local` para que los datos queden guardados. La clave de OpenRouter es opcional: sin ella Migue usa preguntas fijas.
3. Crear un usuario de la oficina: `node --env-file=.env usuario.mjs correo@ejemplo.com "Nombre"`
4. `npm start`, y abrir http://localhost:8130

No hay que instalar PostgreSQL: en desarrollo usa PGlite, que es el mismo motor guardado en una carpeta. Con el servidor prendido no se puede crear usuarios: la carpeta la usa un programa por vez.

Pruebas, sin gastar ni tocar datos: `npm test`

## En el servidor
Está en https://empleo.195-35-42-168.sslip.io (VPS de la Muni), en `/srv/empleo`. Tiene usuario, servicio y base propios, los tres llamados `empleo`, y el puerto interno 3035.

- **Subir cambios:** `bash servidor/desplegar.sh`. Corre las pruebas, sube y reinicia solo Empleo. No toca los datos.
- **Usuario de la oficina, nuevo o con contraseña olvidada:** `ssh vps-ambiente "cd /srv/empleo/servidor && sudo -u empleo env BASE_PG=1 node usuario.mjs correo 'Nombre'"`. Muestra una contraseña provisoria.
- **Clave de la IA:** `ssh -t vps-ambiente bash /srv/empleo/poner-clave.sh`
- **Registro:** `journalctl -u empleo -n 50`
- **Copia diaria:** a las 3:30, en `/srv/respaldos/empleo`, con 14 días guardados. Cómo se restaura: al principio de `respaldo-empleo.sh`. No hay copia fuera del servidor.

## Archivos
| Archivo | Qué hace |
|---|---|
| `servidor.mjs` | Pedidos, cuentas, sesiones y límites |
| `reglas.mjs` | Cupos, espera, derivaciones, contrataciones y qué ve cada uno |
| `base.mjs`, `esquema.sql` | Conexión con la base y tablas |
| `cursos.mjs` | Cursos reales de 2026, se cargan una vez |
| `ia.mjs` | Migue: audio a texto, preguntas y devolución |
| `usuario.mjs` | Crea usuarios de la oficina |
| `oficios.mjs` | Oficios para elegir en empresas, vacantes y cursos, tomados del [catálogo del INET](https://catalogo-inet.educacion.gob.ar/titulos-formacion-profesional), con el certificado del que sale cada uno |

Los datos se leen al arrancar y cada cambio se guarda en la base antes de contestar. Por eso tiene que haber **un solo servidor prendido por base**, y si se edita la base a mano hay que reiniciarlo.

## Migue
| Pedido | Qué hace | Modelo |
|---|---|---|
| `GET /api/entrevista/estado` | Dice si hay IA | |
| `POST /api/entrevista/escuchar` | Pasa el audio a texto | `google/gemini-3.5-flash-lite` |
| `POST /api/entrevista/pregunta` | Próxima pregunta o repregunta | `anthropic/claude-haiku-5.5` |
| `POST /api/entrevista/cierre` | Devolución final | `anthropic/claude-haiku-5.5` |
| `POST /api/entrevista/voz` | Lee la pregunta con la voz de Migue (unos US$ 0,002) | `google/gemini-3.8-flash-lite-tts` |
| `POST /api/cv/mejorar` | Escribe el perfil del CV y mejora las tareas | `anthropic/claude-haiku-5.5` |
| `POST /api/ayuda` | Chat de ayuda de la página, sin cuenta. Usa `ayuda.mjs` y los cursos de la base | `anthropic/claude-haiku-5.5` |
| `GET /mp/…` | Archivos de MediaPipe para la entrevista con cámara (la cara se analiza en el navegador). Comprimidos, con caché de 30 días. |
| `GET /datos/escuelas.json` | Escuelas, institutos y facultades de Tucumán para el CV. Sale del [padrón oficial de establecimientos educativos](https://www.argentina.gob.ar/node/246613) (9/12/2026). En `esc`, cada fila es nombre, localidad (posición en `loc`) y niveles sumados: 1 primario, 2 secundario, 4 terciario, 8 formación profesional. |
| `GET /videos/migue-escucha.mp4`, `/videos/migue-habla.mp4` | Clips de Migue para la entrevista, servidos por partes (Safari lo necesita). |

| `GET /api/oficios` | La lista de `oficios.mjs`: oficio y sector. |
La velocidad, las pausas, la entonación y el volumen se miden en el dispositivo de la persona (`medir()` en `index.html`), no los opina la IA.

## Cuidados
- **No guarda nada**: ni audios, ni respuestas, ni devoluciones. Las últimas 30 frases habladas quedan solo en memoria, para no pagarlas dos veces. El registro solo tiene hora, pedido, estado y costo.
- Del CV se mandan puesto buscado, perfil, estudios, cursos, habilidades, disponibilidad y tareas. Nunca nombre, DNI, celular ni barrio.
- Pide a OpenRouter solo proveedores que no guarden ni usen los datos para entrenar (`data_collection: deny`).
- No evalúa emociones, personalidad ni tonada, y no pone puntaje.
- Gasto: tope diario (`TOPE_USD_DIA`) y límite de pedidos por persona. Se reinician si se reinicia el programa; el tope firme es el mensual de la clave en OpenRouter.

## Antes de abrirlo al público
- Que Legales revise el consentimiento y el aviso sobre el uso de la voz.
- Verificar el correo al crear la cuenta: hoy alguien podría registrarse con un DNI ajeno.
- Sumar una copia de los datos fuera del servidor.
