"""A field post: a timber-lined dugout with a rugged laptop, radios and a mast."""
from kit import Room, mat, glow, box, cylinder, deco, point_light


def build():
    r = Room(w=5.6, d=4.2, h=2.4, wall='#7a5a3c', wall_left='#6b4d33', floor='#8a6a48', floor_tex='wool_boucle', floor_tile=0.5, skirt='#4a3524', front_edge='#4d3a29')
    # Timber planking and posts.
    for i in range(6):
        deco([box('plank_b', (r.w, 0.012, 0.025), (0, r.y1 - 0.007, 0.35 + i * 0.35), mat('#4a3524', 0.9), bevel=0.002),
              box('plank_l', (0.012, r.d, 0.025), (r.x0 + 0.007, 0, 0.35 + i * 0.35), mat('#4a3524', 0.9), bevel=0.002)], 'shell')
    for x in (-2.7, -0.9, 0.9, 2.65):
        deco([box('post', (0.14, 0.12, r.h), (x, r.y1 - 0.07, r.h / 2), mat('#9a7448', 0.8), bevel=0.015)])
    # Turf over the walls.
    deco([box('turf_b', (r.w + 0.3, 0.42, 0.12), (-0.05, r.y1 + 0.1, r.h + 0.08), mat('#4f7a3a', 0.98), bevel=0.04),
          box('turf_l', (0.42, r.d, 0.12), (r.x0 - 0.1, -0.05, r.h + 0.08), mat('#4f7a3a', 0.98), bevel=0.04)])
    r.table(0.5, r.y1 - 0.6, w=2.2, d=0.8, top='#9a7448', legs='#4a3524')
    r.station(0.5, r.y1 - 0.62, laptop=True)
    r.usb(1.35, r.y1 - 0.85, 0.76)
    r.stool(0.5, r.y1 - 1.35, colour='#566240', z=0.5)
    for i, (x, z) in enumerate(((-1.9, 0.62), (-1.9, 0.98), (-1.35, 0.62))):
        deco([box('radio', (0.5, 0.34, 0.32), (x, r.y1 - 0.4, z + 0.02), mat('#566240', 0.6), bevel=0.02),
              box('dial', (0.18, 0.008, 0.09), (x - 0.08, r.y1 - 0.575, z + 0.08), glow('#f6c453', 1.8), bevel=0.001),
              cylinder('whip', 0.005, 0.5, (x + 0.2, r.y1 - 0.3, z + 0.42), mat('#1b1f23', 0.4))])
    r.table(-1.65, r.y1 - 0.4, w=1.3, d=0.55, z=0.46, top='#9a7448', legs='#4a3524')
    r.board('left', 0.2, z=1.4, w=1.6, h=1.0, face='#b9c4a0', notes=('#4f6a3a', '#7a2f2a', '#2a3036'), ix='whiteboard')
    for i in range(3):
        r.box_stack(r.x0 + 0.45 + i * 0.05, -1.5 + i * 0.5, colours=('#566240', '#4a5436'), n=2 - (i % 2), size=(0.5, 0.36, 0.24))
    # Steps up and out.
    for i in range(6):
        deco([box('step', (0.8, 0.26, 0.16 + i * 0.16), (r.x1 - 0.42, -1.1 + i * 0.27, (0.16 + i * 0.16) / 2), mat('#9a7448', 0.85), bevel=0.008)], 'furniture')
    deco([cylinder('mast', 0.025, 1.4, (r.x0 - 0.05, r.y1 + 0.1, r.h + 0.7), mat('#6d757d', 0.3, 0.8))] +
         [cylinder('yagi', 0.01, 0.55 - i * 0.1, (r.x0 - 0.05, r.y1 + 0.1, r.h + 0.8 + i * 0.22), mat('#b8bec5', 0.3, 0.8), rot=(0, 1.5708, 0)) for i in range(3)])
    deco([cylinder('lantern', 0.07, 0.14, (-0.5, r.y1 - 0.4, 1.7), glow('#ffcc77', 6.0))])
    point_light('lantern_light', (-0.5, r.y1 - 0.6, 1.65), 45, rgb=(1.0, 0.72, 0.42), radius=0.1)
    r.ceiling(130, colour=(1.0, 0.9, 0.74))
    return r.finish(exposure=-0.45, world='#18243a', world_strength=0.5, target=(0.0, 0.1, 1.3), ortho=9.6)
