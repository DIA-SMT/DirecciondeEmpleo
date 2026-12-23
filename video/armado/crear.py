# Arma el MP4 con lo que codificó Chrome (H.264 + AAC)
import struct, json, sys
b = open(sys.argv[1], 'rb').read(); n = struct.unpack('>I', b[:4])[0]; C = json.loads(b[4:4+n]); p = 4 + n
vs = []; 
for s in C['v']: vs.append((b[p:p+s['n']], s)); p += s['n']
as_ = []
for s in C['a']: as_.append((b[p:p+s['n']], s)); p += s['n']
def caja(t, *x): d = b''.join(x); return struct.pack('>I4s', 8 + len(d), t.encode()) + d
def full(t, v, f, *x): return caja(t, bytes([v]) + f.to_bytes(3, 'big'), *x)
MAT = struct.pack('>9I', 0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000)
def desc(tag, d):
    return bytes([tag, 0x80, 0x80, 0x80, len(d)]) + d
asc = bytes(C['adesc'])
esds = full('esds', 0, 0, desc(3, struct.pack('>HB', 1, 0) + desc(4, bytes([0x40, 0x15]) + b'\0\0\0' + struct.pack('>II', 160000, 160000) + desc(5, asc)) + desc(6, b'\x02')))
avc1 = caja('avc1', b'\0'*6, struct.pack('>H', 1), b'\0'*16, struct.pack('>HH', C['w'], C['h']), struct.pack('>II', 0x480000, 0x480000), b'\0'*4, struct.pack('>H', 1), b'\0'*32, struct.pack('>Hh', 0x18, -1), caja('avcC', bytes(C['vdesc'])))
mp4a = caja('mp4a', b'\0'*6, struct.pack('>H', 1), b'\0'*8, struct.pack('>HHHH', 1, 16, 0, 0), struct.pack('>I', 48000 << 16), esds)
VTS, ATS, MVTS = 30000, 48000, 1000
vdur = [round((vs[i+1][1]['ts'] - vs[i][1]['ts']) * VTS / 1e6) if i + 1 < len(vs) else VTS // C['fps'] for i in range(len(vs))]
adur = [round((s['dur'] or 21333) * ATS / 1e6) for _, s in as_]
def stts(ds):
    e = []
    for d in ds:
        if e and e[-1][1] == d: e[-1][0] += 1
        else: e.append([1, d])
    return full('stts', 0, 0, struct.pack('>I', len(e)), b''.join(struct.pack('>II', *x) for x in e))
datos = b''.join(x for x, _ in vs) + b''.join(x for x, _ in as_)
def armar(base):
    off = base; vo = []; ao = []
    for x, _ in vs: vo.append(off); off += len(x)
    for x, _ in as_: ao.append(off); off += len(x)
    def trak(tid, tipo, ts, ds, muestras, offs, entrada, extra, w=0, h=0):
        dur = sum(ds); dmv = dur * MVTS // ts
        tbl = [full('stsd', 0, 0, struct.pack('>I', 1), entrada), stts(ds), full('stsc', 0, 0, struct.pack('>IIII', 1, 1, 1, 1)),
               full('stsz', 0, 0, struct.pack('>II', 0, len(muestras)), b''.join(struct.pack('>I', len(x)) for x, _ in muestras)),
               full('co64', 0, 0, struct.pack('>I', len(offs)), b''.join(struct.pack('>Q', o) for o in offs))] + extra
        hm = full('vmhd', 0, 1, b'\0'*8) if tipo == 'vide' else full('smhd', 0, 0, b'\0'*4)
        minf = caja('minf', hm, caja('dinf', full('dref', 0, 0, struct.pack('>I', 1), full('url ', 0, 1))), caja('stbl', *tbl))
        mdia = caja('mdia', full('mdhd', 0, 0, struct.pack('>IIII', 0, 0, ts, dur), struct.pack('>HH', 0x55c4, 0)),
                    full('hdlr', 0, 0, b'\0'*4, tipo.encode(), b'\0'*12, (b'VideoHandler' if tipo == 'vide' else b'SoundHandler') + b'\0'), minf)
        tkhd = full('tkhd', 0, 3, struct.pack('>IIIII', 0, 0, tid, 0, dmv), b'\0'*8, struct.pack('>hhhH', 0, 0, 0 if tipo == 'vide' else 0x100, 0), MAT, struct.pack('>II', w << 16, h << 16))
        return caja('trak', tkhd, mdia), dmv
    sync = [i + 1 for i, (_, s) in enumerate(vs) if s['key']]
    tv, dv = trak(1, 'vide', VTS, vdur, vs, vo, avc1, [full('stss', 0, 0, struct.pack('>I', len(sync)), b''.join(struct.pack('>I', s) for s in sync))], C['w'], C['h'])
    ta, da = trak(2, 'soun', ATS, adur, as_, ao, mp4a, [])
    mvhd = full('mvhd', 0, 0, struct.pack('>IIII', 0, 0, MVTS, max(dv, da)), struct.pack('>IH', 0x10000, 0x100), b'\0'*10, MAT, b'\0'*24, struct.pack('>I', 3))
    return caja('moov', mvhd, tv, ta)
ftyp = caja('ftyp', b'isom', struct.pack('>I', 512), b'isomiso2avc1mp41')
m0 = armar(0); base = len(ftyp) + len(m0) + 16; m1 = armar(base)
open(sys.argv[2], 'wb').write(ftyp + m1 + struct.pack('>I4sQ', 1, b'mdat', 16 + len(datos)) + datos)
print('listo', len(vs), 'cuadros', round(sum(vdur) / VTS, 2), 's ·', len(as_), 'bloques de audio', round(sum(adur) / ATS, 2), 's ·', round((len(ftyp) + len(m1) + len(datos)) / 1e6, 1), 'MB · claves', sum(1 for _, s in vs if s['key']))
