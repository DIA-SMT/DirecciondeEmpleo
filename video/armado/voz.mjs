import { hablar } from '/srv/empleo/servidor/ia.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
const g = JSON.parse(readFileSync('/tmp/video-empleo/guion.json', 'utf8')); let usd = 0;
for (const [i, t] of g.entries()) { const r = await hablar(t); usd += r.usd; writeFileSync(`/tmp/video-empleo/v${i + 1}.wav`, Buffer.from(r.audio, 'base64')); }
console.log('listo', g.length, 'frases, US$', usd.toFixed(4));
