"""A shop counter: the till, the stock shelves and the back door."""
from kit import Room, mat, box, deco, glow


def build():
    r = Room(w=6.0, d=4.6, wall='#e8b98a', wall_left='#e9dcc6', floor='#b98d5f', floor_tex='wool_boucle', floor_tile=0.8, skirt='#5a3a26')
    r.counter(0.5, -0.15, w=2.5, d=0.8, h=0.95, body='#2f6f6a', top='#e6d5bd')
    r.station(0.5, -0.15, z=0.95)
    r.usb(1.35, -0.4, 0.95)
    r.chair(0.5, 0.75, rz=180, colour='#2f6f6a')
    r.shelves('back', -0.9, w=1.7, z=0.1, tiers=5, gap=0.42)
    r.shelves('back', 0.95, w=1.5, z=0.9, tiers=3, gap=0.42, jars=True, seed=9)
    r.window(2.35, 0.9, h=1.2, z=1.55, bars=1, frame='#5a3a26')
    r.door(-1.2, side='left', colour='#2f6f6a')
    r.door(1.35, side='left', colour='#c9693f', glazed=True)
    r.box_stack(-2.5, r.y1 - 0.45, n=4)
    r.box_stack(-2.0, r.y1 - 0.7, n=2)
    r.round_table(-1.55, -0.5, r=0.42, z=0.7, top='#e6d5bd')
    for i, c in enumerate(('#c0533f', '#d9a441', '#3d6ca8')):
        r.mug(-1.7 + i * 0.15, -0.5 + (i % 2) * 0.1, 0.72, c)
    r.cabinet(2.4, -1.2, w=0.9, d=0.45, h=0.8, colour='#c99a66', rz=-90)
    r.clock('left', 0.1)
    r.tree(r.x1 - 0.35, r.y1 - 1.0, h=1.0)
    r.ceiling(220, colour=(1.0, 0.93, 0.82))
    return r.finish(exposure=-0.75, world='#2a2230')
