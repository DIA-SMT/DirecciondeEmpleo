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
Está en https://empleo.195-35-42-168.nip.io (VPS de la Muni) (el enlace anterior, con `sslip.io`, lleva a este), en `/srv/empleo`. Tiene usuario, servicio y base propios, los tres llamados `empleo`, y el puerto interno 3035.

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
| `correo.mjs` | Avisos por correo y enlace para crear una contraseña nueva |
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
| `GET /migue/*.webp`, `GET /js/jspdf.min.js` | Imágenes de Migue (`migue/`) y jsPDF 2.5.1 (`jspdf.min.js`). Van aparte de `index.html` para que la portada cargue rápido: la página las pide recién cuando hacen falta. Se guardan 30 días en el navegador. |
| `GET /videos/migue-escucha.mp4`, `/videos/migue-habla.mp4` | Clips de Migue para la entrevista, servidos por partes (Safari lo necesita). |
| `GET /api/oficios` | La lista de `oficios.mjs`: oficio y sector. |

La velocidad, las pausas, la entonación y el volumen se miden en el dispositivo de la persona (`medir()` en `index.html`), no los opina la IA.

## Correos
Sin configurar, no se manda nada y la página dice que la contraseña olvidada se pide en la oficina. Se activan con dos datos en el `.env` (en el servidor, `/srv/empleo/servidor/.env`):

- `CORREO_SMTP`: dirección del servidor de correo con usuario y contraseña, por ejemplo `smtps://usuario%40gmail.com:CONTRASEÑA-DE-APLICACION@smtp.gmail.com:465` (la `@` del usuario va como `%40`). Con `prueba` no manda nada y los muestra en el registro.
- `CORREO_DE`: remitente, por ejemplo `"Empleo · Municipalidad de San Miguel de Tucumán" <usuario@gmail.com>`.

Después de cambiarlos: `ssh vps-ambiente "sudo systemctl restart empleo"`. El registro dice al arrancar si los correos están activados.

| Aviso | Cuándo sale |
|---|---|
| Lugar confirmado | Pasa de la lista de espera al curso |
| Curso terminado | La oficina marca que terminó |
| Curso cancelado | La oficina elimina un curso en el que estaba |
| Derivación | La oficina la deriva a una búsqueda (con el enlace para practicar la entrevista) |
| Consiguió el puesto / No quedó | Responde la empresa o la oficina |
| Contraseña nueva | `POST /api/cuenta/olvide`: enlace que vence en 1 hora y sirve una sola vez (`POST /api/cuenta/clave-nueva`). Se guarda solo su huella, en la tabla `recuperos`. Al usarlo se cierran las otras sesiones. |

Los avisos salen después de guardar el cambio y si el correo falla no frenan nada; en el registro queda solo el tipo, nunca la dirección. Pedir el enlace siempre contesta lo mismo, haya cuenta o no, y tiene límite por conexión y por correo.

## Uso de Migue para el tablero
La oficina ve cuántas veces se usa Migue. Se guarda por día y por tipo (`uso`): `entrevista` (al contestar la primera pregunta), `entrevista-escrito`, `entrevista-oral`, `entrevista-camara`, `entrevista-fin`, `cv` y `ayuda`. En `uso_personas` queda qué persona usó cada cosa alguna vez, solo para contar personas distintas: la página recibe el total, nunca quién. No se guarda nada de lo dicho. Llega en `/api/datos` y en las respuestas de la oficina (`uso`), y no a las personas.

## Verificación de empresas
El pedido de una empresa se aprueba recién con los controles completos (`caso()` en `reglas.mjs`). En `empresas` quedan `cuit` (no se repite), `razon_social` y `verificada` (fecha, quién y teléfono confirmado); en `pedidos`, `controles`. ARCA se consulta a mano desde el enlace: el servidor no la consulta.

## Cuidados
- **No guarda nada**: ni audios, ni respuestas, ni devoluciones. Las últimas 30 frases habladas quedan solo en memoria, para no pagarlas dos veces. El registro solo tiene hora, pedido, estado y costo.
- Del CV se mandan puesto buscado, perfil, estudios, cursos, habilidades, disponibilidad y tareas. Nunca nombre, DNI, celular ni barrio.
- Pide a OpenRouter solo proveedores que no guarden ni usen los datos para entrenar (`data_collection: deny`).
- No evalúa emociones, personalidad ni tonada, y no pone puntaje.
- Gasto: tope diario (`TOPE_USD_DIA`) y límite de pedidos por persona. Se reinician si se reinicia el programa; el tope firme es el mensual de la clave en OpenRouter.

## Antes de abrirlo al público
- Que Legales revise el consentimiento y el aviso sobre el uso de la voz.
- Verificar el correo al crear la cuenta: hoy alguien podría registrarse con un DNI ajeno.
- Configurar los correos con una cuenta institucional, y que Legales revise los avisos.
- Sumar una copia de los datos fuera del servidor.
