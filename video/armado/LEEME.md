# Cómo se armó el video de presentación

`../presentacion-empleo.mp4`: 1920 × 1080, 47 segundos, con la voz de Migue.

1. **Guion** en `guion.json` (una frase por escena). La voz (`v1.wav` … `v7.wav`) se hizo una sola vez con `hablar()` de `servidor/ia.mjs`, en el servidor de Empleo y con su clave (`voz.mjs`, US$ 0,01). Si se cambia una frase, hay que volver a hacer su audio.
2. **Pantallas**: con el servidor local y datos de prueba (`@example.com`), `node captura.mjs` y `node captura2.mjs` sacan las capturas con Chrome sin ventana.
3. **Video**: `node servir.mjs` (puerto 8140) y después `node grabar.mjs "exportar()"`: dibuja cada cuadro en `escena.html` y Chrome lo codifica (H.264 y AAC). Sale `salida.bin`; `python crear.py salida.bin final.mp4` arma el MP4.

Necesita Chrome y Node. No usa ffmpeg ni instala nada. Las capturas muestran datos de prueba y en el video lo dice.
