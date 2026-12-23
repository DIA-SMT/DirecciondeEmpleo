import { abrir, dormir } from './cdp.mjs';
const { c, ev, cerrar } = await abrir({ puerto: 9336, args: ['--window-size=1920,1080'] });
await c('Page.enable'); await c('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
await c('Page.navigate', { url: 'http://127.0.0.1:8140/escena.html' }); await dormir(2500);
console.log(JSON.stringify(await ev(process.argv[2] || 'grabar()')));
cerrar();
