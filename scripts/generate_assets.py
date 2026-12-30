#!/usr/bin/env python3
"""Generate crisp original pixel-art PNG icons and splash screen for Temple Gems (stdlib only)."""

import os
import struct
import zlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def write_png(path, width, height, pixels):
    """Write RGBA bytearray (row-major) as a standard PNG file."""
    os.makedirs(os.path.dirname(path), exist_ok=True)
    raw = bytearray()
    stride = width * 4
    for y in range(height):
        raw.append(0)  # filter type 0 (None)
        raw.extend(pixels[y * stride : (y + 1) * stride])

    def chunk(ctype, data):
        crc = zlib.crc32(ctype + data) & 0xFFFFFFFF
        return struct.pack(">I", len(data)) + ctype + data + struct.pack(">I", crc)

    ihdr = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)
    idat = zlib.compress(bytes(raw), 9)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", idat) + chunk(b"IEND", b"")
    with open(path, "wb") as f:
        f.write(png)


def hex_rgba(h, a=255):
    h = h.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)


def fill_rect(buf, w, h, x, y, rw, rh, col):
    r, g, b, a = col
    x0 = max(0, x)
    y0 = max(0, y)
    x1 = min(w, x + rw)
    y1 = min(h, y + rh)
    for py in range(y0, y1):
        base = (py * w + x0) * 4
        for px in range(x0, x1):
            buf[base] = r
            buf[base + 1] = g
            buf[base + 2] = b
            buf[base + 3] = a
            base += 4


def draw_icon(size, maskable=False):
    # Draw on a crisp 32x32 pixel-art grid, then nearest-neighbor upscale
    grid_n = 32
    g = bytearray(grid_n * grid_n * 4)

    bg_dark = hex_rgba("#19130e")
    bg_mid = hex_rgba("#292018")
    brass = hex_rgba("#b88e4e")
    brass_hi = hex_rgba("#e2be78")
    brass_dk = hex_rgba("#6e5128")
    stone = hex_rgba("#4c4338")
    stone_hi = hex_rgba("#6d6152")
    stone_dk = hex_rgba("#312a23")
    moss = hex_rgba("#4f7a43")
    moss_hi = hex_rgba("#76aa5d")

    ol = hex_rgba("#0d302c")
    gem_hi = hex_rgba("#9effef")
    gem_bright = hex_rgba("#4ae3cf")
    gem_mid = hex_rgba("#23a89a")
    gem_dark = hex_rgba("#136b61")
    spark = hex_rgba("#fff6c4")

    # Background fill
    fill_rect(g, grid_n, grid_n, 0, 0, grid_n, grid_n, bg_dark)
    fill_rect(g, grid_n, grid_n, 0, 0, grid_n, 16, bg_mid)

    # Outer carved temple border (leave extra safe zone for maskable icon)
    pad = 4 if maskable else 1
    bw = grid_n - pad * 2
    fill_rect(g, grid_n, grid_n, pad, pad, bw, bw, brass)
    fill_rect(g, grid_n, grid_n, pad, pad, bw, 1, brass_hi)
    fill_rect(g, grid_n, grid_n, pad, pad + bw - 1, bw, 1, brass_dk)
    fill_rect(g, grid_n, grid_n, pad + 1, pad + 1, bw - 2, bw - 2, stone_dk)

    # Recessed temple stone chamber
    fill_rect(g, grid_n, grid_n, pad + 2, pad + 2, bw - 4, bw - 4, bg_dark)
    # Stone archway columns
    fill_rect(g, grid_n, grid_n, pad + 2, pad + 2, 3, bw - 4, stone)
    fill_rect(g, grid_n, grid_n, pad + bw - 5, pad + 2, 3, bw - 4, stone)
    fill_rect(g, grid_n, grid_n, pad + 2, pad + 2, bw - 4, 3, stone_hi)
    fill_rect(g, grid_n, grid_n, pad + 2, pad + 4, bw - 4, 1, stone_dk)
    # Little moss tufts on top lintel
    fill_rect(g, grid_n, grid_n, pad + 4, pad + 2, 4, 2, moss)
    fill_rect(g, grid_n, grid_n, pad + 5, pad + 2, 2, 1, moss_hi)
    fill_rect(g, grid_n, grid_n, pad + bw - 9, pad + 2, 3, 2, moss)

    # Sandstone pedestal at bottom
    py_base = pad + bw - 6
    fill_rect(g, grid_n, grid_n, 10, py_base, 12, 2, stone_hi)
    fill_rect(g, grid_n, grid_n, 8, py_base + 2, 16, 2, stone)

    # Giant centered emerald-turquoise pixel gem
    oy = 0 if not maskable else 0
    rows = [
        (13, 6, ol),
        (11, 10, ol),
        (9, 14, ol),
        (8, 16, ol),
        (7, 18, ol),
        (7, 18, ol),
        (8, 16, ol),
        (9, 14, ol),
        (10, 12, ol),
        (11, 10, ol),
        (12, 8, ol),
        (13, 6, ol),
        (14, 4, ol),
        (15, 2, ol),
    ]
    start_y = 9 + oy
    for i, (rx, rw, col) in enumerate(rows):
        fill_rect(g, grid_n, grid_n, rx, start_y + i, rw, 1, col)

    # Gem interior facets
    fill_rect(g, grid_n, grid_n, 12, start_y + 1, 8, 2, gem_bright)
    fill_rect(g, grid_n, grid_n, 10, start_y + 3, 12, 2, gem_bright)
    fill_rect(g, grid_n, grid_n, 9, start_y + 5, 14, 2, gem_mid)
    fill_rect(g, grid_n, grid_n, 10, start_y + 7, 12, 2, gem_mid)
    fill_rect(g, grid_n, grid_n, 12, start_y + 9, 8, 2, gem_dark)
    fill_rect(g, grid_n, grid_n, 14, start_y + 11, 4, 1, gem_dark)

    # Bright specular highlights
    fill_rect(g, grid_n, grid_n, 11, start_y + 2, 4, 2, gem_hi)
    fill_rect(g, grid_n, grid_n, 10, start_y + 4, 3, 2, gem_hi)
    fill_rect(g, grid_n, grid_n, 13, start_y + 3, 2, 2, spark)
    # Dark underside facet
    fill_rect(g, grid_n, grid_n, 17, start_y + 6, 4, 3, gem_dark)

    # Sparkle cross at top-right
    fill_rect(g, grid_n, grid_n, 23, start_y + 1, 1, 3, spark)
    fill_rect(g, grid_n, grid_n, 22, start_y + 2, 3, 1, spark)
    # Small dot sparkle left
    fill_rect(g, grid_n, grid_n, 7, start_y + 1, 1, 1, spark)

    # Nearest-neighbor upscale to target PNG size
    out = bytearray(size * size * 4)
    for y in range(size):
        sy = (y * grid_n) // size
        for x in range(size):
            sx = (x * grid_n) // size
            si = (sy * grid_n + sx) * 4
            di = (y * size + x) * 4
            out[di : di + 4] = g[si : si + 4]
    return out


def draw_splash(width, height):
    # Rich dark warm temple backdrop with centered pixel-art gem emblem
    buf = bytearray(width * height * 4)
    bg_center = (43, 33, 24)
    bg_edge = (21, 17, 13)
    cx, cy = width / 2.0, height / 2.0
    max_d = (cx * cx + cy * cy) ** 0.5
    for y in range(height):
        dy = y - cy
        row = y * width * 4
        for x in range(width):
            dx = x - cx
            t = min(1.0, ((dx * dx + dy * dy) ** 0.5) / max_d)
            r = int(bg_center[0] * (1 - t) + bg_edge[0] * t)
            g = int(bg_center[1] * (1 - t) + bg_edge[1] * t)
            b = int(bg_center[2] * (1 - t) + bg_edge[2] * t)
            idx = row + x * 4
            buf[idx] = r
            buf[idx + 1] = g
            buf[idx + 2] = b
            buf[idx + 3] = 255

    # Stamp the crisp pixel-art icon in the center
    icon_size = min(width, height) // 3
    icon_buf = draw_icon(icon_size, maskable=False)
    ox = (width - icon_size) // 2
    oy = (height - icon_size) // 2
    for y in range(icon_size):
        for x in range(icon_size):
            si = (y * icon_size + x) * 4
            di = ((oy + y) * width + (ox + x)) * 4
            buf[di : di + 4] = icon_buf[si : si + 4]
    return buf


def main():
    write_png(os.path.join(ROOT, "www/icons/icon-192.png"), 192, 192, draw_icon(192, False))
    write_png(os.path.join(ROOT, "www/icons/icon-512.png"), 512, 512, draw_icon(512, False))
    write_png(os.path.join(ROOT, "www/icons/icon-maskable-512.png"), 512, 512, draw_icon(512, True))
    # Source assets for Android mipmap / drawable generation
    write_png(os.path.join(ROOT, "assets/icon-512.png"), 512, 512, draw_icon(512, False))
    write_png(os.path.join(ROOT, "assets/icon-fg-432.png"), 432, 432, draw_icon(432, True))
    write_png(os.path.join(ROOT, "assets/splash-1080x1920.png"), 1080, 1920, draw_splash(1080, 1920))
    print("Generated pixel-art PWA & Android assets successfully!")


if __name__ == "__main__":
    main()
