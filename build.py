#!/usr/bin/env python3
"""Buduje kamera-card.js z src/kamera-card.src.js (znaki spoza ASCII -> \\uXXXX)."""
import pathlib
root = pathlib.Path(__file__).parent
s = (root / 'src' / 'kamera-card.src.js').read_text(encoding='utf-8')
(root / 'kamera-card.js').write_text(''.join(c if ord(c) < 128 else '\\u%04x' % ord(c) for c in s))
print('kamera-card.js zbudowany')
