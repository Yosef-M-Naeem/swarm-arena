"""Draws the app icon (16x16 pixel art: the arena, a ball, your lime ship) and writes a Windows .ico. No dependencies."""
import struct, sys, zlib
ART = """
................
....BBPPPPRR....
...BffffffffR...
..BffffffffffR..
.BfffffWWfffffR.
.CffffWwwwffffO.
.CffffwwwsffffO.
.CfffffssfffffO.
.CffffffffffffO.
.CffffffffffffO.
.CfffffGGfffffO.
.TffffGWWGffffY.
..TfGGGGGGGGfY..
...TgGGggGGgY...
....GGGGGGGG....
................
""".split()
PAL = {'.': (0, 0, 0, 0), 'f': (30, 34, 52, 255), 'B': (152, 88, 255, 255), 'P': (255, 60, 172, 255), 'R': (255, 74, 74, 255),
       'C': (44, 164, 255, 255), 'O': (255, 166, 38, 255), 'T': (20, 240, 220, 255), 'Y': (255, 232, 92, 255), 'W': (255, 255, 255, 255),
       'w': (220, 222, 234, 255), 's': (140, 144, 168, 255), 'G': (184, 255, 44, 255), 'g': (106, 156, 24, 255)}
assert len(ART) == 16 and all(len(r) == 16 for r in ART)

def pixel(x, y, n):  # nearest neighbour keeps the pixels square at every multiple of 16
    return PAL[ART[y * 16 // n][x * 16 // n]]

def png(n):
    raw = b''.join(b'\0' + b''.join(bytes(pixel(x, y, n)) for x in range(n)) for y in range(n))
    chunk = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d))
    return b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', n, n, 8, 6, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(raw, 9)) + chunk(b'IEND', b'')

def dib(n):
    px = b''.join(struct.pack('4B', p[2], p[1], p[0], p[3]) for y in reversed(range(n)) for p in (pixel(x, y, n) for x in range(n)))
    return struct.pack('<IiiHHIIiiII', 40, n, n * 2, 1, 32, 0, len(px), 0, 0, 0, 0) + px + bytes((n + 31) // 32 * 4 * n)

if __name__ == '__main__':
    imgs = [(n, png(n) if n == 256 else dib(n)) for n in (16, 24, 32, 48, 64, 128, 256)]
    head, off = struct.pack('<HHH', 0, 1, len(imgs)), 6 + 16 * len(imgs)
    for n, d in imgs:
        head += struct.pack('<BBBBHHII', n % 256, n % 256, 0, 0, 1, 32, len(d), off)
        off += len(d)
    open(sys.argv[1], 'wb').write(head + b''.join(d for _, d in imgs))
