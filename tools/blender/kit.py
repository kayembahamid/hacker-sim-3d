"""
The room kit: the shell, the furniture and the working devices every room
other than the office is built from. A scene file (scenes/<id>.py) only says
where things go and what colour they are.

Every room has the same three working devices (computer, mobile phone, desk
phone), so almost any drill can be played in any of them. Extra clickable
things are made with `mark(parts, '<id>')`.

Coordinates: x right, y towards the back wall, z up. The camera looks in from
the front right, so the back wall (+y) and left wall (-x) are the two that
show.
"""
import math

import bpy
from mathutils import Vector, Euler

import hb
from hb import (DEG, box, cylinder, sphere, torus, plane, soft, paint, textured, hexrgb,
                import_model, put, fit, tag, emissive, glass, area_light, point_light,
                world_color, dollhouse_camera)

T = 0.14
LIP = 0.06


def rgb(h):
    return hexrgb(h)


def mat(h, rough=0.7, metal=0.0, tex=None, amount=0.35, tile=1.0):
    """A colour by its hex, shared by name."""
    key = f'k_{h}_{int(rough * 100)}_{int(metal * 100)}_{tex or "x"}'
    return paint(key, rgb(h), tex, amount=amount, tile=tile, rough=rough, metal=metal)


def glow(h, strength=3.0):
    return emissive(f'g_{h}', rgb(h), strength)


def place(parts, x, y, z=0.0, rz=0.0, **tags):
    """Move a group built around the origin: turn it about Z, then shift it."""
    rot = Euler((0, 0, rz * DEG))
    for p in parts:
        off = p.location.copy()
        off.rotate(rot)
        p.location = Vector((x, y, z)) + off
        e = p.rotation_euler
        p.rotation_euler = (e[0], e[1], e[2] + rz * DEG)
        if tags:
            tag(p, **tags)
    return parts


def mark(parts, ix):
    """Make a group one clickable object."""
    for p in parts:
        tag(p, bake=f'ix_{ix}', ix=ix)
    return parts


def deco(parts, group='decor'):
    for p in parts:
        tag(p, bake=group)
    return parts


class Room:
    def __init__(self, w=6.0, d=4.6, h=2.9, wall='#e4e7e9', wall_left=None, floor='#8b8f94',
                 floor_tex='smooth_concrete_floor', floor_tile=2.4, skirt='#343a41',
                 front_edge='#1a2124'):
        hb.reset()
        self.w, self.d, self.h = w, d, h
        self.x0, self.x1, self.y0, self.y1 = -w / 2, w / 2, -d / 2, d / 2
        self.wall = mat(wall, 0.92, tex='painted_plaster_wall', amount=0.2, tile=1.8)
        self.wall_left = mat(wall_left or wall, 0.91, tex='painted_plaster_wall', amount=0.22, tile=1.8)
        floor_mat = mat(floor, 0.55, tex=floor_tex, amount=0.45, tile=floor_tile)
        slab = mat(front_edge, 0.9)
        x0, x1, y0, y1 = self.x0, self.x1, self.y0, self.y1
        deco([box('slab', (w + T + LIP, d + T + LIP, 0.2), ((x0 - T + x1 + LIP) / 2, (y0 - LIP + y1 + T) / 2, -0.13), slab, bevel=0.01),
              box('floor', (w + LIP, d + LIP, 0.03), ((x0 + x1 + LIP) / 2, (y0 - LIP + y1) / 2, -0.015), floor_mat, bevel=0.003),
              box('wall_back', (w + T + LIP, T, h + 0.03), ((x0 - T + x1 + LIP) / 2, y1 + T / 2, h / 2 - 0.015), self.wall, bevel=0.004),
              box('wall_left', (T, d + LIP, h + 0.03), (x0 - T / 2, (y0 - LIP + y1) / 2, h / 2 - 0.015), self.wall_left, bevel=0.004),
              box('skirt_back', (w, 0.014, 0.08), (0, y1 - 0.007, 0.04), mat(skirt, 0.6), bevel=0.002),
              box('skirt_left', (0.014, d, 0.08), (x0 + 0.007, 0, 0.04), mat(skirt, 0.6), bevel=0.002)], 'shell')
        # The walls and ceiling you never see close the room for the bake.
        for name, size, loc in (
            ('hide_front', (w + 2 * T + LIP, T, h + 0.2), (0, y0 - LIP - T / 2, h / 2)),
            ('hide_right', (T, d + 2 * T + LIP, h + 0.2), (x1 + LIP + T / 2, 0, h / 2)),
            ('hide_ceiling', (w + 2 * T + LIP, d + 2 * T + LIP, T), (0, 0, h + T / 2)),
        ):
            o = box(name, size, loc, self.wall, bevel=0)
            o.visible_camera = False
            tag(o, export=False)

    # ---------------------------------------------------------------- walls
    # side 'back' takes an x position along the back wall, 'left' a y position
    # along the left wall. Everything is built facing into the room.
    def on_wall(self, side, parts, pos, z, off=0.0):
        """Parts built facing -y around the origin, hung on a wall."""
        if side == 'back':
            return place(parts, pos, self.y1 - off, z, 0)
        return place(parts, self.x0 + off, pos, z, 90)

    def panel(self, side, pos, z, w, h, colour, depth=0.02, group='decor', frame=None, lit=0.0):
        face = glow(colour, lit) if lit else mat(colour, 0.6)
        parts = [box('panel', (w, depth, h), (0, -depth / 2, 0), face, bevel=0.003)]
        if frame:
            parts.append(box('panel_frame', (w + 0.05, depth / 2, h + 0.05), (0, -depth / 4, 0), mat(frame, 0.4), bevel=0.003))
        self.on_wall(side, parts, pos, z)
        return deco(parts, group)

    def window(self, pos, w, h=1.4, z=1.55, side='back', bars=1, frame='#3a4148'):
        """A window the game paints its sky on."""
        f = mat(frame, 0.35, 0.6)
        fw = 0.06
        parts = [box('win_top', (w + fw, 0.05, fw), (0, -0.025, h / 2), f, bevel=0.004),
                 box('win_bot', (w + fw, 0.05, fw), (0, -0.025, -h / 2), f, bevel=0.004),
                 box('win_l', (fw, 0.05, h), (-w / 2, -0.025, 0), f, bevel=0.004),
                 box('win_r', (fw, 0.05, h), (w / 2, -0.025, 0), f, bevel=0.004),
                 box('win_sill', (w + 0.12, 0.14, 0.03), (0, -0.07, -h / 2 - 0.04), mat('#f2f3f4', 0.5), bevel=0.005)]
        for i in range(bars):
            parts.append(box('win_bar', (0.04, 0.04, h), (-w / 2 + (i + 1) * w / (bars + 1), -0.02, 0), f, bevel=0.003))
        self.on_wall(side, parts, pos, z)
        deco(parts, 'shell')
        sky = plane('window_sky', w, h, (0, 0, 0), glass('window_glass'))
        self.on_wall(side, [sky], pos, z, off=0.006)
        tag(sky, export=True, sky=True)

    def door(self, pos, side='left', colour='#cfc7b8', w=0.92, h=2.1, glazed=False):
        f = mat('#3a4148', 0.35, 0.6)
        parts = [box('door_leaf', (w, 0.04, h), (0, -0.02, h / 2), mat(colour, 0.45), bevel=0.005),
                 box('door_top', (w + 0.12, 0.05, 0.06), (0, -0.025, h + 0.03), f, bevel=0.004),
                 box('door_l', (0.06, 0.05, h), (-w / 2 - 0.03, -0.025, h / 2), f, bevel=0.004),
                 box('door_r', (0.06, 0.05, h), (w / 2 + 0.03, -0.025, h / 2), f, bevel=0.004),
                 box('door_lever', (0.14, 0.025, 0.025), (w / 2 - 0.16, -0.07, 1.02), mat('#b8bec5', 0.25, 0.9), bevel=0.006)]
        if glazed:
            parts.append(box('door_glass', (w * 0.6, 0.045, h * 0.45), (0, -0.023, h * 0.68), mat('#27323a', 0.1), bevel=0.004))
        self.on_wall(side, parts, pos, 0)
        return deco(parts, 'furniture')

    def clock(self, side, pos, z=2.35):
        parts = [cylinder('clock_rim', 0.17, 0.035, (0, -0.018, 0), mat('#2c333b', 0.4), rot=(90 * DEG, 0, 0), verts=36),
                 cylinder('clock_face', 0.15, 0.037, (0, -0.02, 0), mat('#f5f4ee', 0.6), rot=(90 * DEG, 0, 0), verts=36),
                 box('clock_h', (0.012, 0.006, 0.08), (0.0, -0.042, 0.035), mat('#1b1f23'), bevel=0),
                 box('clock_m', (0.11, 0.006, 0.008), (0.05, -0.042, 0), mat('#1b1f23'), bevel=0)]
        self.on_wall(side, parts, pos, z)
        deco(parts)

    def poster(self, side, pos, z=1.6, w=0.5, h=0.7, colour='#2f6f8f', accent='#f2f3f4'):
        parts = [box('poster', (w, 0.012, h), (0, -0.006, 0), mat(colour, 0.7), bevel=0.003),
                 box('poster_head', (w * 0.7, 0.014, h * 0.1), (0, -0.008, h * 0.3), mat(accent, 0.7), bevel=0.001)]
        for i in range(3):
            parts.append(box('poster_line', (w * (0.7 - i * 0.12), 0.014, h * 0.03), (-w * i * 0.06, -0.008, -h * (0.02 + i * 0.1)), mat(accent, 0.7), bevel=0))
        self.on_wall(side, parts, pos, z)
        deco(parts)

    def board(self, side, pos, z=1.55, w=1.6, h=1.0, face='#f7f8f8', notes=('#1d4fb8', '#d12e2e', '#178a4c'), ix=None, seed=3):
        """A whiteboard or pin board with scribbles or notes on it."""
        parts = [box('board_back', (w + 0.05, 0.02, h + 0.05), (0, -0.01, 0), mat('#c7ccd1', 0.3, 0.7), bevel=0.004),
                 box('board_face', (w, 0.024, h), (0, -0.012, 0), mat(face, 0.4), bevel=0.001)]
        n = seed
        for col in range(3):
            for row in range(4):
                n = (n * 31 + 17) % 97
                length = 0.12 + (n % 20) / 100
                parts.append(box('scribble', (length, 0.004, 0.025), (-w / 2 + 0.12 + col * (w - 0.1) / 3 + length / 2 - 0.06, -0.026, h / 2 - 0.16 - row * (h - 0.25) / 4), mat(notes[(col + row) % len(notes)], 0.8), bevel=0))
        self.on_wall(side, parts, pos, z)
        return mark(parts, ix) if ix else deco(parts)

    def tv(self, side, pos, z=1.7, w=1.2, h=0.7, face='#0c1a2a', bars=('#48d0ff', '#3ddba3', '#f6c453'), lit=True, ix=None):
        parts = [box('tv_body', (w + 0.04, 0.05, h + 0.04), (0, -0.025, 0), mat('#121517', 0.3), bevel=0.006),
                 box('tv_face', (w, 0.055, h), (0, -0.028, 0), glow(face, 0.8) if lit else mat(face, 0.2), bevel=0.001)]
        for i, c in enumerate(bars):
            parts.append(box('tv_bar', (w * (0.6 - i * 0.13), 0.006, h * 0.08), (-w * 0.15 + i * 0.05, -0.058, h * (0.2 - i * 0.2)), glow(c, 2.0), bevel=0))
        self.on_wall(side, parts, pos, z)
        return mark(parts, ix) if ix else deco(parts)

    # ------------------------------------------------------------ furniture
    def rug(self, x, y, w, d, colour, edge=None):
        deco([box('rug', (w, d, 0.012), (x, y, 0.006), mat(colour, 0.98, tex='wool_boucle', amount=0.4, tile=0.4), bevel=0.002)], 'shell')
        if edge:
            deco([box('rug_edge', (w + 0.1, d + 0.1, 0.008), (x, y, 0.004), mat(edge, 0.98), bevel=0.002)], 'shell')

    def table(self, x, y, w=1.9, d=0.85, z=0.76, top='#d9d4c8', legs='#3a4148', rz=0, panel=False):
        parts = [box('table_top', (w, d, 0.04), (0, 0, z - 0.02), mat(top, 0.4), bevel=0.008)]
        for sx in (-1, 1):
            for sy in (-1, 1):
                parts.append(box('table_leg', (0.05, 0.05, z - 0.04), (sx * (w / 2 - 0.08), sy * (d / 2 - 0.08), (z - 0.04) / 2), mat(legs, 0.4, 0.5), bevel=0.006))
        if panel:
            parts.append(box('table_modesty', (w - 0.2, 0.025, z * 0.55), (0, d / 2 - 0.1, z * 0.62), mat(top, 0.5), bevel=0.004))
        place(parts, x, y, 0, rz)
        return deco(parts, 'furniture')

    def round_table(self, x, y, r=0.4, z=0.74, top='#8a5a34'):
        parts = [cylinder('rt_top', r, 0.035, (x, y, z), mat(top, 0.35), verts=40),
                 cylinder('rt_post', 0.035, z - 0.03, (x, y, z / 2), mat('#2a2f35', 0.4, 0.7)),
                 cylinder('rt_foot', r * 0.6, 0.03, (x, y, 0.015), mat('#2a2f35', 0.4, 0.7), verts=32)]
        return deco(parts, 'furniture')

    def chair(self, x, y, rz=0, colour='#2a3036', legs='#2a2f35'):
        """Seat faces +y before rz."""
        f = mat(colour, 0.9, tex='jersey_melange', amount=0.4, tile=0.3)
        parts = [soft(box('chair_seat', (0.46, 0.44, 0.07), (0, 0, 0.46), f, bevel=0), level=1, bevel=0.025, segments=3),
                 soft(box('chair_back', (0.44, 0.055, 0.44), (0, -0.22, 0.76), f, bevel=0), level=1, bevel=0.022, segments=3)]
        for sx in (-0.18, 0.18):
            parts.append(box('chair_post', (0.03, 0.03, 0.34), (sx, -0.22, 0.52), mat(legs, 0.4, 0.5), bevel=0.005))
            for sy in (-0.18, 0.18):
                parts.append(box('chair_leg', (0.035, 0.035, 0.43), (sx, sy, 0.215), mat(legs, 0.4, 0.5), bevel=0.005))
        place(parts, x, y, 0, rz)
        return deco(parts, 'furniture')

    def stool(self, x, y, colour='#8a5a34', z=0.68):
        parts = [cylinder('stool_top', 0.17, 0.05, (x, y, z), mat(colour, 0.5), verts=28),
                 cylinder('stool_post', 0.025, z, (x, y, z / 2), mat('#2a2f35', 0.3, 0.8)),
                 cylinder('stool_foot', 0.19, 0.025, (x, y, 0.012), mat('#2a2f35', 0.3, 0.8), verts=28)]
        return deco(parts, 'furniture')

    def sofa(self, x, y, w=1.7, colour='#3f6b62', rz=0):
        """Faces -y before rz."""
        f = mat(colour, 0.95, tex='wool_boucle', amount=0.4, tile=0.4)
        parts = [soft(box('sofa_base', (w, 0.82, 0.24), (0, 0, 0.22), f, bevel=0), level=1, bevel=0.05, segments=3),
                 soft(box('sofa_back', (w, 0.2, 0.5), (0, 0.32, 0.55), f, bevel=0), level=1, bevel=0.07, segments=3)]
        for sx in (-1, 1):
            parts.append(soft(box('sofa_arm', (0.17, 0.82, 0.32), (sx * (w / 2 - 0.085), 0, 0.46), f, bevel=0), level=1, bevel=0.06, segments=3))
            parts.append(box('sofa_foot', (0.06, 0.06, 0.1), (sx * (w / 2 - 0.1), -0.33, 0.05), mat('#8a5a34', 0.4), bevel=0.006))
        n = max(1, int((w - 0.34) / 0.6))
        cw = (w - 0.34) / n
        for i in range(n):
            parts.append(soft(box('sofa_cush', (cw - 0.02, 0.6, 0.12), (-w / 2 + 0.17 + cw * (i + 0.5), -0.07, 0.4), f, bevel=0), level=1, bevel=0.045, segments=3))
        place(parts, x, y, 0, rz)
        return deco(parts, 'furniture')

    def bed(self, x, y, rz=0, sheet='#e9ebee', throw='#2f5d7c', head='#7a5236'):
        """Head at +y before rz."""
        parts = [box('bed_frame', (1.6, 2.05, 0.28), (0, 0, 0.18), mat(head, 0.5), bevel=0.01),
                 soft(box('bed_mattress', (1.52, 1.98, 0.24), (0, 0, 0.42), mat(sheet, 0.95), bevel=0), level=1, bevel=0.06, segments=3),
                 box('bed_head', (1.7, 0.09, 1.1), (0, 1.07, 0.55), mat(head, 0.5), bevel=0.02),
                 soft(box('bed_throw', (1.56, 0.55, 0.06), (0, -0.6, 0.55), mat(throw, 0.95), bevel=0), level=1, bevel=0.02, segments=2)]
        for sx in (-0.38, 0.38):
            parts.append(soft(box('pillow', (0.6, 0.34, 0.13), (sx, 0.72, 0.6), mat('#ffffff', 0.95), bevel=0), level=2, bevel=0.06, segments=3))
        place(parts, x, y, 0, rz)
        return deco(parts, 'furniture')

    def counter(self, x, y, w=2.4, d=0.65, h=1.05, body='#8a5a34', top='#d9d4c8', rz=0, slats=True):
        parts = [box('counter_body', (w, d, h - 0.05), (0, 0, (h - 0.05) / 2), mat(body, 0.55), bevel=0.01),
                 box('counter_top', (w + 0.08, d + 0.1, 0.05), (0, 0, h - 0.025), mat(top, 0.25), bevel=0.008)]
        if slats:
            for i in range(int(w / 0.14)):
                parts.append(box('counter_slat', (0.03, 0.015, h - 0.2), (-w / 2 + 0.08 + i * 0.14, -d / 2 - 0.007, h / 2 - 0.03), mat(top, 0.5), bevel=0.003))
        place(parts, x, y, 0, rz)
        return deco(parts, 'furniture')

    def shelves(self, side, pos, w=1.4, z=0.2, tiers=4, gap=0.42, items=('#c0533f', '#3f7d6b', '#d9a441', '#3d6ca8', '#e9e5da'), depth=0.3, board='#8a5a34', seed=5, jars=False):
        parts = []
        h = tiers * gap
        for sx in (-w / 2, w / 2):
            parts.append(box('shelf_side', (0.035, depth, h + 0.04), (sx, -depth / 2, h / 2), mat(board, 0.5), bevel=0.004))
        n = seed
        for t in range(tiers + 1):
            parts.append(box('shelf', (w, depth, 0.03), (0, -depth / 2, t * gap), mat(board, 0.5), bevel=0.003))
            if t == tiers:
                break
            x = -w / 2 + 0.06
            while x < w / 2 - 0.14:
                n = (n * 37 + 11) % 101
                iw = 0.05 + (n % 9) / 100
                ih = gap * (0.45 + (n % 30) / 100)
                c = mat(items[n % len(items)], 0.7)
                if jars:
                    parts.append(cylinder('jar', iw * 0.6, ih * 0.7, (x + iw / 2, -depth / 2, t * gap + 0.015 + ih * 0.35), c, verts=18))
                else:
                    parts.append(box('item', (iw, depth * 0.7, ih), (x + iw / 2, -depth / 2, t * gap + 0.015 + ih / 2), c, bevel=0.004))
                x += iw + 0.03 + (0.12 if n % 7 == 0 else 0)
        self.on_wall(side, parts, pos, z)
        return deco(parts, 'furniture')

    def cabinet(self, x, y, w=0.9, d=0.5, h=0.75, colour='#e7e9ec', rz=0, doors=2):
        parts = [box('cab', (w, d, h), (0, 0, h / 2), mat(colour, 0.5), bevel=0.01)]
        for i in range(doors):
            dw = w / doors
            parts.append(box('cab_door', (dw - 0.03, 0.012, h - 0.08), (-w / 2 + dw * (i + 0.5), -d / 2 - 0.006, h / 2), mat(colour, 0.45), bevel=0.004))
            parts.append(box('cab_pull', (0.012, 0.016, 0.12), (-w / 2 + dw * (i + 0.5) + dw * 0.32, -d / 2 - 0.016, h * 0.6), mat('#b8bec5', 0.25, 0.9), bevel=0.003))
        place(parts, x, y, 0, rz)
        return deco(parts, 'furniture')

    def rack(self, x, y, rz=0, h=1.9, leds=('#4fe08a', '#6fb6ff', '#ffb547'), ix=None, seed=7):
        parts = [box('rack_body', (0.6, 0.62, h), (0, 0, h / 2), mat('#14171b', 0.4, 0.5), bevel=0.012),
                 box('rack_face', (0.52, 0.012, h - 0.14), (0, -0.316, h / 2), mat('#0b0d10', 0.2, 0.6), bevel=0.002)]
        n = seed
        for u in range(int((h - 0.3) / 0.12)):
            z = 0.18 + u * 0.12
            parts.append(box('unit', (0.5, 0.014, 0.085), (0, -0.324, z), mat('#2a2f35', 0.45, 0.6), bevel=0.003))
            for k in range(5):
                n = (n * 29 + 13) % 89
                if n % 3:
                    parts.append(box('led', (0.012, 0.006, 0.012), (-0.2 + k * 0.035, -0.334, z), glow(leds[n % len(leds)], 7.0), bevel=0))
        place(parts, x, y, 0, rz)
        return mark(parts, ix) if ix else deco(parts, 'furniture')

    def plant(self, x, y, z=0.0, kind='potted_plant_02', h=0.7, rz=0):
        p = import_model(kind, name=f'plant_{kind}', decimate=0.18)
        fit(p, height=h)
        put(p, x, y, z, rz=rz)
        tag(p, bake='decor')
        return p

    def tree(self, x, y, h=1.5, rz=20):
        p = import_model('pachira_aquatica_01', pick=['pachira_aquatica_01_bark_a', 'pachira_aquatica_01_leaves_a'], name='tree', decimate=0.18)
        fit(p, height=h)
        put(p, x, y, 0, rz=rz)
        tag(p, bake='decor')

    def box_stack(self, x, y, colours=('#b98a5a', '#a97a4c'), n=3, size=(0.45, 0.4, 0.3), rz=8):
        parts = []
        for i in range(n):
            parts.append(box('carton', size, (0.03 * (i % 2), 0, size[2] / 2 + i * size[2]), mat(colours[i % len(colours)], 0.9), bevel=0.008, rot=(0, 0, (rz if i % 2 else -rz) * DEG)))
        place(parts, x, y)
        return deco(parts, 'furniture')

    def mug(self, x, y, z, colour='#f2f2ef'):
        deco([cylinder('mug', 0.04, 0.095, (x, y, z + 0.047), mat(colour, 0.3), verts=24),
              cylinder('mug_coffee', 0.036, 0.004, (x, y, z + 0.093), mat('#3b2415', 0.2), verts=24),
              torus('mug_handle', 0.025, 0.007, (x + 0.045, y, z + 0.05), mat(colour, 0.3), rot=(90 * DEG, 0, 0), arc=200, seg=12, ring=8)])

    def lamp(self, x, y, z=0.0, h=1.5, shade='#f1d9a8', lit=True):
        deco([cylinder('lamp_foot', 0.14, 0.025, (x, y, z + 0.012), mat('#2a2f35', 0.4, 0.7), verts=28),
              cylinder('lamp_post', 0.012, h, (x, y, z + h / 2), mat('#2a2f35', 0.4, 0.7)),
              cylinder('lamp_shade', 0.17, 0.24, (x, y, z + h), glow(shade, 1.3) if lit else mat(shade, 0.9), verts=32)])
        if lit:
            point_light('lamp_light', (x, y, z + h - 0.2), 30, rgb=(1.0, 0.78, 0.52), radius=0.12)

    # -------------------------------------------------------------- devices
    def station(self, x, y, z=0.76, rz=0, laptop=False, second=False, notebook=True):
        """The three working devices on a surface centred at (x, y), facing
        -y before rz. Needs about 1.8 m by 0.7 m."""
        self._computer(x, y, z, rz, laptop, second)
        self._mobile(*self._at(x, y, rz, 0.66, -0.12), z, rz - 18)
        self._deskphone(*self._at(x, y, rz, -0.66, 0.0), z, rz + 16)
        if notebook:
            self._notebook(*self._at(x, y, rz, -0.42, -0.24), z, rz - 10)

    @staticmethod
    def _at(x, y, rz, dx, dy):
        v = Vector((dx, dy, 0))
        v.rotate(Euler((0, 0, rz * DEG)))
        return x + v.x, y + v.y

    def _computer(self, x, y, z, rz, laptop, second):
        black, graphite = mat('#1b1f23', 0.45), mat('#343a41', 0.5)
        keycap = mat('#2c3136', 0.5)
        parts, screens = [], []
        if laptop:
            sw, sh, tilt = 0.5, 0.31, 12 * DEG
            body = mat('#8f969e', 0.3, 0.8)
            parts.append(box('lap_base', (sw + 0.02, 0.28, 0.018), (0, -0.1, z + 0.009), body, bevel=0.006))
            lid_c = Vector((0, 0.045 + math.sin(tilt) * sh / 2, z + 0.02 + math.cos(tilt) * sh / 2))
            parts.append(box('lap_lid', (sw + 0.02, 0.012, sh + 0.02), tuple(lid_c), body, bevel=0.006, rot=(-tilt, 0, 0)))
            normal = Vector((0, -math.cos(tilt), math.sin(tilt)))
            scr = plane('screen_computer', sw, sh, tuple(lid_c + normal * 0.0068), glow('#c6d8ff', 2.0), rot=(-tilt, 0, 0))
            screens.append(('computer', scr))
            for r in range(4):
                for c in range(13):
                    parts.append(box('key', (0.028, 0.026, 0.006), (-0.21 + c * 0.035, -0.07 - r * 0.033, z + 0.021), keycap, bevel=0.001, segments=1))
        else:
            sw, sh = 0.62, 0.36
            zc = z + 0.14 + sh / 2
            layout = (('computer', -0.33, 10), ('second', 0.36, -14)) if second else (('computer', 0.0, 0),)
            for sid, mx, turn in layout:
                mon = [box('mon_base', (0.24, 0.17, 0.012), (0, 0.03, z + 0.006), graphite, bevel=0.004),
                       box('mon_neck', (0.05, 0.03, 0.2), (0, 0.06, z + 0.11), graphite, bevel=0.006),
                       box('mon_bezel', (sw, 0.026, sh), (0, 0, zc), black, bevel=0.005),
                       box('mon_back', (0.36, 0.03, 0.22), (0, 0.025, zc), graphite, bevel=0.02)]
                scr = plane(f'screen_{sid}', sw - 0.022, sh - 0.022, (0, -0.0135, zc), glow('#c6d8ff', 2.0))
                place(mon, mx, 0.12, 0, turn)
                place([scr], mx, 0.12, 0, turn)
                parts += mon
                screens.append((sid, scr))
            parts.append(box('kb', (0.44, 0.14, 0.016), (0, -0.2, z + 0.008), graphite, bevel=0.004))
            for r in range(4):
                for c in range(13):
                    parts.append(box('key', (0.027, 0.024, 0.006), (-0.192 + c * 0.032, -0.248 + r * 0.032, z + 0.019), keycap, bevel=0.001, segments=1))
            parts.append(sphere('mouse', 0.036, (0.32, -0.2, z + 0.014), black, scale=(0.8, 1.3, 0.45)))
        place(parts, x, y, 0, rz, bake='ix_computer', ix='computer')
        for sid, scr in screens:
            place([scr], x, y, 0, rz, export=True, screen=sid)

    def _mobile(self, x, y, z, rz):
        tilt = 18 * DEG
        graphite = mat('#343a41', 0.5)
        parts = [box('stand_base', (0.09, 0.085, 0.008), (0, 0.01, z + 0.004), graphite, bevel=0.003),
                 box('stand_back', (0.07, 0.008, 0.11), (0, 0.035, z + 0.055), graphite, bevel=0.003, rot=(-tilt, 0, 0)),
                 box('stand_lip', (0.08, 0.018, 0.012), (0, -0.022, z + 0.014), graphite, bevel=0.003),
                 box('phone_body', (0.075, 0.009, 0.158), (0, 0.012, z + 0.098), mat('#1e2227', 0.3, 0.4), bevel=0.008, segments=3, rot=(-tilt, 0, 0))]
        normal = Vector((0, -math.cos(tilt), math.sin(tilt)))
        centre = Vector((0, 0.012, z + 0.098)) + normal * 0.0052
        scr = plane('screen_phone', 0.068, 0.148, tuple(centre), glow('#cfe0ff', 1.2), rot=(-tilt, 0, 0))
        place(parts, x, y, 0, rz, bake='ix_phone', ix='phone')
        place([scr], x, y, 0, rz, export=True, screen='phone')

    def _deskphone(self, x, y, z, rz):
        w, d, hf, hk = 0.2, 0.2, 0.03, 0.1
        slope = math.atan2(hk - hf, d)
        graphite, black = mat('#343a41', 0.5), mat('#1b1f23', 0.45)
        body = _wedge('dp_body', w, d, hf, hk, graphite)
        body.location = (0.03, 0, z)
        parts = [body,
                 soft(box('dp_handset', (0.05, 0.19, 0.03), (-0.1, 0.0, z + 0.075), black, bevel=0), level=1, bevel=0.012, segments=2),
                 box('dp_cradle', (0.055, 0.2, 0.05), (-0.1, 0.0, z + 0.025), graphite, bevel=0.008)]
        for sy in (-0.07, 0.07):
            parts.append(sphere('dp_end', 0.026, (-0.1, sy, z + 0.07), black, scale=(1.0, 1.25, 0.75)))
        normal = Vector((0, -math.sin(slope), math.cos(slope)))
        centre = Vector((0.03, 0.0, z + (hf + hk) / 2)) + normal * 0.003
        scr = plane('screen_deskphone', w - 0.03, (d / math.cos(slope)) - 0.03, tuple(centre), glow('#d8f5e8', 0.8), rot=(-(90 * DEG - slope), 0, 0))
        place(parts, x, y, 0, rz, bake='ix_deskphone', ix='deskphone')
        place([scr], x, y, 0, rz, export=True, screen='deskphone')

    def _notebook(self, x, y, z, rz):
        cover = mat('#1d2a30', 0.6)
        parts = [box('nb_pages', (0.14, 0.2, 0.014), (0.004, 0, z + 0.009), mat('#f5f4ee', 0.9), bevel=0.002),
                 box('nb_top', (0.148, 0.21, 0.003), (0, 0, z + 0.0175), cover, bevel=0.001),
                 box('nb_spine', (0.006, 0.21, 0.019), (-0.074, 0, z + 0.0095), cover, bevel=0.002),
                 box('nb_band', (0.006, 0.212, 0.0195), (0.055, 0, z + 0.0098), mat('#1f8f6a', 0.7), bevel=0)]
        place(parts, x, y, 0, rz)
        mark(parts, 'notebook')

    def papers(self, x, y, z, ix=None, rz=-8, band='#d12e2e'):
        """A signed document or a clipboard lying flat."""
        parts = [box('doc_board', (0.24, 0.32, 0.008), (0, 0, z + 0.004), mat('#8a5a34', 0.6), bevel=0.004),
                 box('doc_sheet', (0.21, 0.29, 0.003), (0, -0.006, z + 0.0095), mat('#f5f4ee', 0.9), bevel=0),
                 box('doc_clip', (0.08, 0.03, 0.014), (0, 0.15, z + 0.015), mat('#b8bec5', 0.25, 0.9), bevel=0.003),
                 box('doc_band', (0.16, 0.025, 0.001), (0, 0.09, z + 0.0115), mat(band, 0.8), bevel=0)]
        for i in range(6):
            parts.append(box('doc_line', (0.16 - (i % 3) * 0.02, 0.007, 0.001), (-(i % 3) * 0.01, 0.04 - i * 0.028, z + 0.0115), mat('#7c848c', 0.8), bevel=0))
        place(parts, x, y, 0, rz)
        return mark(parts, ix) if ix else deco(parts)

    def usb(self, x, y, z, rz=24):
        parts = [box('usb_body', (0.09, 0.032, 0.014), (0, 0, z + 0.007), mat('#d12e2e', 0.35), bevel=0.004),
                 box('usb_plug', (0.022, 0.018, 0.008), (0.055, 0, z + 0.007), mat('#c9ced3', 0.2, 0.9), bevel=0.001)]
        place(parts, x, y, 0, rz)
        mark(parts, 'usb')

    def badge(self, x, y, z, rz=18):
        parts = [box('badge_card', (0.07, 0.11, 0.006), (0, 0, z + 0.003), mat('#f2f3f4', 0.4), bevel=0.002),
                 box('badge_band', (0.07, 0.025, 0.002), (0, 0.03, z + 0.0065), mat('#1f8f6a', 0.5), bevel=0),
                 box('badge_photo', (0.03, 0.036, 0.002), (-0.012, -0.012, z + 0.0065), mat('#7c848c', 0.5), bevel=0),
                 torus('badge_lanyard', 0.09, 0.005, (0, 0.13, z + 0.004), mat('#1f8f6a', 0.7), seg=32, ring=4)]
        place(parts, x, y, 0, rz)
        mark(parts, 'badge')

    # --------------------------------------------------------------- finish
    def ceiling(self, energy=300, colour=(0.95, 0.97, 1.0), spots=None):
        for i, (x, y) in enumerate(spots or ((-self.w * 0.22, 0.2), (self.w * 0.22, 0.4))):
            area_light(f'ceil_{i}', (x, y, self.h - 0.03), 1.2, energy, rgb=colour, size_y=1.2)

    def finish(self, exposure=-0.6, world='#0a1220', world_strength=0.25, fill=110, ortho=None, target=(0.0, 0.1, 1.1)):
        world_color(rgb(world), world_strength)
        hb.aim(area_light('fill', (self.x1 - 0.8, self.y0 + 0.2, 2.2), 1.6, fill, rgb=(1.0, 0.97, 0.94)), (-0.4, 0.8, 0.7))
        direction = (1.0, -1.06, 1.02)
        dollhouse_camera(target=target, direction=direction, ortho_scale=ortho or (self.w + self.d) * 0.92)
        hb.uv_cube(list(bpy.context.scene.objects))
        sizes = {}
        for o in bpy.context.scene.objects:
            g = o.get('bake')
            if not g:
                continue
            sizes[g] = {'shell': 1024, 'furniture': 2048, 'decor': 1024, 'ix_computer': 1024}.get(g, 512 if g not in ('ix_notebook', 'ix_usb', 'ix_badge') else 256)
        views = [direction, (0, -1, 0.1), (0.7, -0.7, 0.2), (0, 0, 1), (1, -0.5, 0.1), (1, 0, 0.3), (0.3, -0.6, 1)]
        return {'bake': sizes, 'exposure': exposure, 'views': views}


def _wedge(name, w, d, h_front, h_back, material):
    import bmesh
    bm = bmesh.new()
    x0, x1, y0, y1 = -w / 2, w / 2, -d / 2, d / 2
    v = [bm.verts.new(c) for c in (
        (x0, y0, 0), (x1, y0, 0), (x1, y1, 0), (x0, y1, 0),
        (x0, y0, h_front), (x1, y0, h_front), (x1, y1, h_back), (x0, y1, h_back))]
    for f in ((0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)):
        bm.faces.new([v[i] for i in f])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    obj = hb._obj_from_bmesh(name, bm, material)
    mod = obj.modifiers.new('bevel', 'BEVEL')
    mod.width = 0.006
    mod.segments = 2
    return obj
