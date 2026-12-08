"""A home office: the spare room with a desk by the window, a sofa and shelves."""
from kit import Room, mat


def build():
    r = Room(w=5.6, d=4.4, wall='#e8e2d6', wall_left='#9db3a8', floor='#b98d5f', floor_tex='wool_boucle', floor_tile=0.9, skirt='#f2f3f4')
    r.rug(-0.5, -0.5, 2.6, 1.8, '#c9693f', edge='#e8d3b0')
    r.window(0.75, 1.9, h=1.3, z=1.65, bars=2, frame='#f2f3f4')
    r.table(0.75, r.y1 - 0.55, w=2.1, d=0.85, top='#c99a66', legs='#2a2f35')
    r.station(0.75, r.y1 - 0.58, laptop=True)
    r.mug(1.2, r.y1 - 0.4, 0.76, '#c9693f')
    r.chair(0.75, r.y1 - 1.4, rz=-8, colour='#3f6b62')
    r.shelves('left', 0.95, w=1.3, z=0.1, tiers=4, gap=0.4)
    r.sofa(r.x0 + 0.55, -0.85, w=1.7, colour='#3d5a80', rz=90)
    r.round_table(-1.0, -0.85, r=0.34, z=0.44, top='#8a5a34')
    r.mug(-1.0, -0.85, 0.46)
    r.lamp(-1.5, r.y1 - 0.35, h=1.55)
    r.poster('back', -0.95, z=1.75, w=0.55, h=0.75, colour='#3f6b62', accent='#e8d3b0')
    r.poster('back', -1.75, z=1.55, w=0.45, h=0.55, colour='#c9693f', accent='#f5f4ee')
    r.cabinet(2.4, r.y1 - 0.3, w=0.75, colour='#c99a66')
    r.plant(2.4, r.y1 - 0.3, 0.75, kind='potted_plant_04', h=0.34)
    r.tree(r.x0 + 0.4, r.y1 - 0.4, h=1.25)
    r.badge(1.55, r.y1 - 0.82, 0.76)
    r.clock('left', -0.5)
    r.ceiling(170, colour=(1.0, 0.93, 0.84))
    return r.finish(exposure=-0.8, world='#1a2236', fill=120)
