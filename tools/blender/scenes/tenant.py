"""A tenant services office: the front counter, key cabinet, files and the screen wall."""
from kit import Room, mat, glow, box, deco


def build():
    r = Room(w=6.4, d=4.6, wall='#ece7de', wall_left='#8a4f7d', floor='#a89c8c')
    r.table(0.6, 0.1, w=2.3, d=0.8, top='#e9e5da', legs='#3a4148', panel=True)
    r.station(0.6, 0.08, second=True)
    r.chair(0.6, 0.9, rz=180, colour='#8a4f7d')
    r.counter(0.6, -0.75, w=3.0, d=0.3, h=1.0, body='#c99a66', top='#e9e5da')
    r.papers(-0.5, -0.75, 1.0, ix='drawer', band='#8a4f7d')
    r.shelves('left', 0.8, w=1.5, z=0.1, tiers=5, gap=0.4, items=('#8a4f7d', '#3d6ca8', '#d9a441', '#e9e5da', '#3f7d6b'), board='#e9e5da', depth=0.32)
    r.tv('left', -0.7, z=1.75, w=1.0, h=0.6)
    r.door(1.95, side='back', colour='#8a4f7d', glazed=True)
    r.window(-0.1, 1.7, h=1.15, z=1.75, bars=2, frame='#f2f3f4')
    # The key cabinet.
    deco([box('keys_box', (0.7, 0.07, 0.6), (-1.75, r.y1 - 0.035, 1.55), mat('#6d757d', 0.35, 0.7), bevel=0.008)] +
         [box('key_tag', (0.05, 0.012, 0.09), (-2.0 + (i % 5) * 0.12, r.y1 - 0.076, 1.74 - (i // 5) * 0.16), mat(('#c0533f', '#3ddba3', '#f6c453')[i % 3], 0.5), bevel=0.004) for i in range(15)])
    r.cabinet(-2.55, r.y1 - 0.32, w=0.6, d=0.5, h=1.35, colour='#9ea6ad', doors=1)
    for y in (-1.55, -0.9):
        r.chair(r.x0 + 0.4, y, rz=-90, colour='#8a4f7d', legs='#b8bec5')
    r.plant(r.x1 - 0.4, -1.8, h=0.8)
    r.clock('back', 1.05, z=2.5)
    r.ceiling(260)
    return r.finish(exposure=-0.9)
