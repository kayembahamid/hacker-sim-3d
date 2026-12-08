"""A hotel room on a work trip: the small desk, the bed and an open suitcase."""
from kit import Room, mat, box, deco


def build():
    r = Room(w=6.0, d=4.6, wall='#d9c7ae', wall_left='#7a5a44', floor='#7d6a5c', floor_tex='wool_boucle', floor_tile=0.6, skirt='#3b2a1e')
    r.window(1.1, 1.8, h=1.35, z=1.7, bars=2, frame='#3b2a1e')
    r.table(1.1, r.y1 - 0.5, w=2.0, d=0.75, top='#8a5a34', legs='#3b2a1e')
    r.station(1.1, r.y1 - 0.52, laptop=True)
    r.usb(1.9, r.y1 - 0.8, 0.76)
    r.chair(1.1, r.y1 - 1.3, rz=6, colour='#2f5d7c', legs='#3b2a1e')
    r.bed(-1.65, -0.25, rz=90)
    for y in (0.85, -1.35):
        r.cabinet(r.x0 + 0.3, y, w=0.45, d=0.4, h=0.5, colour='#7a5236', rz=90, doors=1)
        r.lamp(r.x0 + 0.3, y, z=0.5, h=0.38)
    r.door(1.6, side='left', colour='#8a5a34')
    r.shelves('back', -2.2, w=0.9, z=0.1, tiers=3, gap=0.6, items=('#3b3f58', '#e9e5da', '#7a2f3a'), board='#5a3a26', depth=0.45)
    r.box_stack(0.0, -1.35, colours=('#2f3a52',), n=1, size=(0.7, 0.45, 0.22), rz=18)
    r.tv('back', -0.75, z=1.65, w=0.95, h=0.55, lit=False, bars=())
    r.poster('left', -0.35, z=2.1, w=0.6, h=0.42, colour='#2f5d7c', accent='#e8d3b0')
    r.cabinet(r.x1 - 0.4, r.y1 - 0.35, w=0.6, d=0.55, h=0.9, colour='#e7e9ec', doors=1)
    r.tree(r.x1 - 0.35, -1.7, h=1.0)
    r.ceiling(150, colour=(1.0, 0.9, 0.76))
    return r.finish(exposure=-0.6, world='#101a30')
