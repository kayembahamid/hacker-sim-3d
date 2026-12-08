"""An airport gate: rows of seats, the big window and a charging bar."""
from kit import Room, mat, glow, box, deco


def build():
    r = Room(w=7.0, d=4.8, wall='#cfd6dc', wall_left='#2f4f6f', floor='#8e969f', floor_tile=1.2)
    r.window(0.0, 5.4, h=1.75, z=1.55, bars=5, frame='#6d757d')
    # The charging bar where you work.
    r.table(0.7, -0.9, w=2.2, d=0.7, z=0.95, top='#e7e9ec', legs='#6d757d')
    r.station(0.7, -0.9, z=0.95, laptop=True)
    r.usb(1.1, -1.16, 0.95)
    for x in (0.1, 0.7, 1.3):
        r.stool(x, -1.55, colour='#2f4f6f', z=0.64)
    # Seat rows.
    for y in (0.35, 1.45):
        for i in range(6):
            r.chair(-1.9 + i * 0.56, y, rz=180 if y < 1 else 0, colour='#3a4148' if i % 4 else '#c9a15a', legs='#b8bec5')
        deco([box('beam', (3.3, 0.06, 0.05), (-0.5, y, 0.3), mat('#b8bec5', 0.3, 0.8), bevel=0.008)], 'furniture')
    r.counter(2.65, 0.9, w=1.0, h=1.1, body='#2f4f6f', top='#e7e9ec', rz=-90, slats=False)
    r.tv('left', 0.7, z=2.0, w=1.5, h=0.65, face='#08121f', bars=('#f6c453', '#f6c453', '#eef1f7'))
    r.door(-1.2, side='left', colour='#8aa0b4', w=1.2, glazed=True)
    r.box_stack(-2.7, -0.4, colours=('#7a2f3a', '#2f3a52'), n=2, size=(0.5, 0.28, 0.34))
    r.box_stack(1.85, -1.55, colours=('#2f5d4b',), n=1, size=(0.34, 0.24, 0.55))
    r.cabinet(r.x1 - 0.4, r.y1 - 0.3, w=0.7, d=0.55, h=1.8, colour='#1d4fb8', doors=1)
    r.panel('back', 2.75, 2.55, 0.9, 0.24, '#f6c453', lit=2.5)
    r.plant(r.x0 + 0.35, r.y1 - 0.35, h=0.8)
    r.ceiling(300, colour=(0.9, 0.95, 1.0))
    return r.finish(exposure=-0.8, world='#25405f', world_strength=0.5)
