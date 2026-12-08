"""A college classroom: the teacher's desk, rows of student desks and the projector screen."""
from kit import Room, mat, box, deco


def build():
    r = Room(w=6.6, d=4.8, wall='#e9e7de', wall_left='#e0b64f', floor='#8e969f')
    r.table(0.55, 1.15, w=2.2, d=0.8, top='#c99a66', legs='#3a4148', panel=True)
    r.station(0.55, 1.13, laptop=True)
    r.usb(1.4, 0.9, 0.76)
    r.chair(0.55, 1.9, rz=180, colour='#2f5d7c')
    for x in (-1.5, -0.15, 1.2, 2.5):
        for y in (-0.25, -1.4):
            r.table(x, y, w=0.8, d=0.5, z=0.72, top='#f2f3f4', legs='#6d757d')
            r.chair(x, y - 0.42, rz=0, colour='#d9a441', legs='#6d757d')
    r.board('back', -1.4, w=2.0, h=1.05, ix='whiteboard')
    r.panel('back', 1.3, 1.7, 1.5, 1.0, '#f7f8f8', frame='#2a2f35', lit=0.5)
    r.panel('back', 1.15, 1.9, 0.9, 0.08, '#1d4fb8', depth=0.028)
    r.door(1.2, side='left', colour='#2f5d7c', glazed=True)
    r.board('left', -0.7, z=1.55, w=1.2, h=0.8, face='#b98a5a', notes=('#f5f4ee', '#f6c453', '#9fd8c0'))
    r.clock('back', 0.0, z=2.45)
    r.plant(r.x0 + 0.35, r.y1 - 0.35, h=0.85)
    r.shelves('back', 2.85, w=0.7, z=0.1, tiers=4, gap=0.38, board='#c99a66')
    r.ceiling(270)
    return r.finish(exposure=-0.9)
