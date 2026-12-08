"""The testing room: a penetration tester's night desk, a rack and an evidence wall."""
from kit import Room, mat, glow, area_light, DEG


def build():
    r = Room(w=5.8, d=4.4, wall='#4a4660', wall_left='#3b3a52', floor='#4b4550', skirt='#14171b')
    r.rug(0.5, 0.5, 3.4, 2.4, '#2b2636', edge='#3ddba3')
    r.table(0.55, r.y1 - 0.55, w=2.3, d=0.9, top='#2a2f35', panel=True)
    r.station(0.55, r.y1 - 0.58, second=True)
    r.papers(1.55, r.y1 - 0.82, 0.76, ix='drawer', rz=14)
    r.mug(-0.5, r.y1 - 0.32, 0.76, '#3b3f58')
    r.chair(0.55, r.y1 - 1.45, rz=6, colour='#5b3f8f')
    r.window(-1.7, 1.2, h=1.1, z=1.8)
    r.board('left', 0.55, w=1.9, h=1.15, face='#23242f', notes=('#ff86c8', '#48d0ff', '#f6c453'), ix='whiteboard')
    r.door(-1.5, side='left', colour='#2f2c40')
    r.rack(r.x1 - 0.42, r.y1 - 0.42, ix='printer')
    r.rack(-2.45, r.y1 - 0.4, h=1.1, seed=11)
    r.tv('back', 1.75, z=2.15, w=0.9, h=0.5, face='#07140f', bars=('#3ddba3', '#3ddba3', '#f6c453'))
    r.poster('back', -0.55, z=1.9, w=0.45, h=0.62, colour='#7a2f6b')
    r.shelves('left', -0.55, w=0.8, z=1.55, tiers=2, gap=0.34, items=('#2a2f35', '#5b3f8f', '#1f8f6a', '#c9ced3'), board='#2a2f35', depth=0.26)
    r.box_stack(r.x0 + 0.45, -0.5, colours=('#6a5a48', '#56493c'), n=2)
    r.plant(r.x0 + 0.4, r.y1 - 1.2, kind='potted_plant_04', h=0.5)
    # Strip lights behind the desk and along the wall: the room is lit by its screens and these.
    r.panel('back', 0.55, 0.62, 2.2, 0.02, '#a35bff', lit=14.0)
    r.panel('left', 0.55, 2.3, 1.9, 0.025, '#3ddba3', lit=10.0)
    area_light('violet', (0.5, r.y1 - 0.2, 1.7), 2.0, 45, rgb=(0.62, 0.4, 1.0), size_y=0.4, rot=(-90 * DEG, 0, 0))
    r.ceiling(110, colour=(0.82, 0.8, 1.0))
    return r.finish(exposure=-0.35, world='#0b0a18', fill=60)
