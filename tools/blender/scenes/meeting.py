"""A meeting room: the long table, the wall screen and the whiteboard."""
from kit import Room, mat


def build():
    r = Room(w=6.2, d=4.6, wall='#dfe3e6', wall_left='#2c4a6e', floor='#9aa1a8')
    r.table(0.35, -0.1, w=3.4, d=1.15, top='#7a5236', legs='#2a2f35')
    r.station(0.35, -0.35, laptop=True)
    for x in (-0.85, 0.35, 1.55):
        r.chair(x, 0.85, rz=180, colour='#3a4148')
    for x in (-0.55, 1.25):
        r.chair(x, -1.05, rz=0, colour='#3a4148')
    r.tv('left', 0.35, z=1.6, w=1.7, h=0.95)
    r.board('back', -1.2, w=1.9, h=1.05, ix='whiteboard')
    r.door(1.55, side='back', colour='#b98a5a', glazed=True)
    r.cabinet(r.x0 + 0.3, -1.6, w=1.0, d=0.4, colour='#7a5236', rz=90)
    r.mug(-0.55, 0.15, 0.76)
    r.mug(1.35, 0.2, 0.76)
    r.clock('back', 0.35)
    r.tree(r.x0 + 0.4, r.y1 - 0.4, h=1.4)
    r.plant(r.x1 - 0.4, r.y1 - 0.4, kind='potted_plant_02', h=0.8)
    r.ceiling(260)
    return r.finish(exposure=-0.9)
