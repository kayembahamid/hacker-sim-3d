"""A neighbourhood cafe: your laptop on a window table, the counter behind."""
from kit import Room, mat


def build():
    r = Room(w=6.0, d=4.6, wall='#c9724a', wall_left='#e6d5bd', floor='#a9764c', floor_tex='wool_boucle', floor_tile=0.8, skirt='#5a3a26')
    # Your table, front and centre.
    r.table(0.35, -0.55, w=1.9, d=0.85, top='#8a5a34', legs='#2a2f35')
    r.station(0.35, -0.55, laptop=True)
    r.mug(0.78, -0.35, 0.76, '#c9693f')
    r.usb(0.75, -0.82, 0.76)
    r.chair(0.35, -1.4, rz=0, colour='#3f6b62', legs='#5a3a26')
    r.chair(-0.7, -0.55, rz=-90, colour='#c9a15a', legs='#5a3a26')
    # The counter along the back, with its machine and the menu board.
    r.counter(1.25, r.y1 - 0.75, w=2.8, body='#8a5a34', top='#e6d5bd')
    r.cabinet(0.35, r.y1 - 0.75, w=0.55, d=0.45, h=1.4, colour='#b8bec5', doors=1)
    for i, c in enumerate(('#f2f2ef', '#c9693f', '#3f6b62', '#f2f2ef')):
        r.mug(1.15 + i * 0.16, r.y1 - 0.85, 1.05, c)
    r.shelves('back', 1.9, w=1.6, z=1.55, tiers=2, gap=0.38, jars=True, depth=0.24)
    r.board('back', 0.35, z=2.15, w=1.2, h=0.75, face='#23302b', notes=('#f5f4ee', '#f6c453', '#9fd8c0'), ix='whiteboard')
    r.window(-1.8, 1.6, h=1.35, z=1.55, bars=2, frame='#2f5d4b')
    r.door(-1.45, side='left', colour='#2f5d4b', glazed=True)
    # Other tables.
    for x, y in ((-1.8, r.y1 - 0.95), (-1.9, 0.0)):
        r.round_table(x, y, r=0.38)
        r.chair(x - 0.55, y, rz=-90, colour='#c9693f', legs='#5a3a26')
        r.chair(x + 0.55, y, rz=90, colour='#c9693f', legs='#5a3a26')
        r.mug(x, y, 0.76)
    r.poster('left', 0.4, z=1.65, w=0.7, h=0.5, colour='#2f5d4b', accent='#e6d5bd')
    r.plant(r.x0 + 0.4, r.y1 - 0.35, kind='potted_plant_02', h=0.8)
    r.tree(r.x1 - 0.35, -1.7, h=1.1)
    r.ceiling(190, colour=(1.0, 0.9, 0.76))
    return r.finish(exposure=-0.6, world='#2a2230', fill=140)
