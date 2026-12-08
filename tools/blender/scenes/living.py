"""A living room in the evening: the sofa, the television and a laptop on the table."""
from kit import Room, mat


def build():
    r = Room(w=6.0, d=4.6, wall='#e9e2d4', wall_left='#a8bfae', floor='#c2a06e', floor_tex='wool_boucle', floor_tile=0.7, skirt='#f2f3f4')
    r.rug(0.1, -0.35, 3.0, 2.2, '#e8d3b0', edge='#3f6b62')
    r.table(0.2, -0.85, w=1.9, d=0.75, z=0.55, top='#a87a4a', legs='#3b2a1e')
    r.station(0.2, -0.85, z=0.55, laptop=True)
    r.mug(-0.2, -0.6, 0.55, '#3f6b62')
    r.sofa(0.2, 0.35, w=2.2, colour='#5a8f84')
    r.sofa(2.35, -0.75, w=1.0, colour='#c9693f', rz=-90)
    r.tv('left', 0.1, z=1.55, w=1.5, h=0.86)
    r.cabinet(r.x0 + 0.28, 0.1, w=1.7, d=0.4, h=0.55, colour='#a87a4a', rz=90, doors=3)
    r.door(-1.5, side='left', colour='#3f6b62')
    r.window(1.3, 1.5, h=1.3, z=1.65, bars=1, frame='#f2f3f4')
    r.shelves('back', -1.1, w=1.3, z=0.1, tiers=4, gap=0.42, board='#a87a4a')
    r.lamp(-2.3, r.y1 - 0.4, h=1.6)
    r.poster('back', 0.0, z=1.9, w=0.6, h=0.46, colour='#c9693f', accent='#f5f4ee')
    r.tree(r.x1 - 0.4, r.y1 - 0.4, h=1.3)
    r.plant(r.x0 + 0.3, 0.75, 0.55, kind='potted_plant_04', h=0.3)
    r.ceiling(150, colour=(1.0, 0.9, 0.78))
    return r.finish(exposure=-0.65, world='#141c33')
