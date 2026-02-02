#!/usr/bin/env python3
"""Genera íconos PNG simples para la extensión Sticky Notes."""

import struct
import zlib
import os

def create_png(width, height, color_func):
    """Crea un PNG simple con los colores especificados."""
    
    def png_chunk(chunk_type, data):
        chunk_len = struct.pack('>I', len(data))
        chunk_crc = struct.pack('>I', zlib.crc32(chunk_type + data) & 0xffffffff)
        return chunk_len + chunk_type + data + chunk_crc
    
    # PNG signature
    signature = b'\x89PNG\r\n\x1a\n'
    
    # IHDR chunk
    ihdr_data = struct.pack('>IIBBBBB', width, height, 8, 6, 0, 0, 0)
    ihdr = png_chunk(b'IHDR', ihdr_data)
    
    # IDAT chunk (image data)
    raw_data = b''
    for y in range(height):
        raw_data += b'\x00'  # Filter byte
        for x in range(width):
            r, g, b, a = color_func(x, y, width, height)
            raw_data += bytes([r, g, b, a])
    
    compressed = zlib.compress(raw_data, 9)
    idat = png_chunk(b'IDAT', compressed)
    
    # IEND chunk
    iend = png_chunk(b'IEND', b'')
    
    return signature + ihdr + idat + iend

def sticky_note_icon(x, y, width, height):
    """Genera colores para un ícono de nota adhesiva."""
    padding = width * 0.1
    
    # Fuera del área de la nota
    if x < padding or x >= width - padding or y < padding or y >= height - padding:
        return (0, 0, 0, 0)  # Transparente
    
    # Área de la nota (amarillo con gradiente)
    note_x = (x - padding) / (width - 2 * padding)
    note_y = (y - padding) / (height - 2 * padding)
    
    # Gradiente amarillo
    base_r = 255
    base_g = int(253 - note_x * 8 - note_y * 8)
    base_b = int(231 - note_x * 30 - note_y * 30)
    
    # Líneas de texto (gris)
    line_positions = [0.3, 0.5, 0.7]
    for line_y in line_positions:
        if abs(note_y - line_y) < 0.06:
            line_end = 0.9 if line_y < 0.7 else 0.6
            if 0.15 < note_x < line_end:
                return (180, 180, 180, 255)
    
    # Badge azul (solo para íconos grandes)
    if width >= 48:
        badge_center_x = 0.82
        badge_center_y = 0.82
        badge_radius = 0.15
        dist = ((note_x - badge_center_x) ** 2 + (note_y - badge_center_y) ** 2) ** 0.5
        if dist < badge_radius:
            # Dentro del badge azul
            return (102, 126, 234, 255)
    
    return (base_r, base_g, base_b, 255)

def main():
    icons_dir = os.path.dirname(os.path.abspath(__file__))
    icons_dir = os.path.join(icons_dir, 'icons')
    
    sizes = [16, 48, 128]
    
    for size in sizes:
        png_data = create_png(size, size, sticky_note_icon)
        filepath = os.path.join(icons_dir, f'icon{size}.png')
        with open(filepath, 'wb') as f:
            f.write(png_data)
        print(f'Creado: icon{size}.png')
    
    print('\n¡Íconos creados exitosamente!')

if __name__ == '__main__':
    main()
