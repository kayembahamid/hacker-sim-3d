"""An operations room: rows of consoles facing the wall of screens."""
from kit import Room, mat, glow, area_light


def build():
    r = Room(w=6.8, d=4.8, wall='#3d4b52', wall_left='#2f4a44', floor='#4a525a', skirt='#14171b')
    r.table(0.7, -0.55, w=2.8, d=0.85, top='#c7ccd1', legs='#3a4148', panel=True)
    r.station(0.7, -0.57, second=True)
    r.chair(0.7, -1.4, rz=0, colour='#1f5c56')
    r.table(0.7, 0.9, w=2.8, d=0.7, top='#c7ccd1', legs='#3a4148', panel=True)
    for x in (-0.2, 0.7, 1.6):
        r.chair(x, 0.3, rz=0, colour='#1f5c56')
        r.panel('back', x, 1.9, 0.82, 0.55, '#0b2030', frame='#14171b')
        r.panel('back', x, 1.98, 0.55, 0.05, '#48d0ff', depth=0.028, lit=2.5)
        r.panel('back', x - 0.1, 1.82, 0.35, 0.05, '#3ddba3', depth=0.028, lit=2.5)
    r.tv('back', -2.0, z=1.85, w=1.4, h=0.85, face='#0b1a2c', bars=('#3ddba3', '#f6c453', '#ff5a72'))
    r.board('left', 0.85, w=1.7, h=1.0, ix='whiteboard')
    r.door(-1.3, side='left', colour='#3f6b62')
    r.clock('back', 2.75, z=2.3)
    r.rack(r.x1 - 0.4, r.y1 - 0.42)
    r.cabinet(-2.7, 0.2, w=0.8, d=0.45, h=1.3, colour='#c7ccd1', rz=90)
    r.papers(1.9, -0.8, 0.76, ix='drawer')
    r.plant(r.x0 + 0.4, r.y1 - 0.4, h=0.8)
    area_light('wall_wash', (0.0, r.y1 - 0.4, 2.7), 4.0, 70, rgb=(0.6, 0.8, 1.0), size_y=0.3)
    r.ceiling(190, colour=(0.85, 0.92, 1.0))
    return r.finish(exposure=-0.55, world='#0b1020')
