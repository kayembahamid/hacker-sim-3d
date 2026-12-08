"""A trade-show booth: the demo counter, banners, a truss of lights and the aisle."""
from hb import spot_light
from kit import Room, mat, glow, box, cylinder, deco


def build():
    r = Room(w=6.6, d=4.6, wall='#e9ebee', wall_left='#1d4fb8', floor='#3a4a6b', floor_tex='wool_boucle', floor_tile=0.5)
    deco([box('aisle', (6.66, 0.85, 0.016), (0.03, r.y0 + 0.4, 0.008), mat('#a8453a', 0.9), bevel=0.002)], 'shell')
    r.counter(0.45, -0.35, w=2.3, d=0.75, h=0.95, body='#e9ebee', top='#2a2f35', slats=False)
    r.station(0.45, -0.35, z=0.95, laptop=True)
    r.usb(0.85, -0.61, 0.95)
    r.badge(1.5, -0.5, 0.95)
    r.stool(0.45, 0.45, colour='#1d4fb8', z=0.7)
    r.tv('back', -0.6, z=1.75, w=1.8, h=1.0)
    for i, (x, c) in enumerate(((1.15, '#f6c453'), (1.85, '#3ddba3'), (2.55, '#1d4fb8'))):
        r.panel('back', x, 1.35, 0.55, 2.2, c)
        r.panel('back', x, 1.95, 0.38, 0.1, '#f5f4ee', depth=0.026)
    r.poster('left', 0.9, z=1.5, w=0.9, h=1.7, colour='#f5f4ee', accent='#1d4fb8')
    for x in (-1.9, -2.5):
        r.round_table(x, 0.55, r=0.26, z=1.0, top='#f5f4ee')
        r.stool(x, 0.0, colour='#2a2f35', z=0.72)
    # The lighting truss.
    alu = mat('#b8bec5', 0.25, 0.9)
    deco([cylinder('truss_b', 0.035, r.w, (0, r.y1 - 0.35, 2.72), alu, rot=(0, 1.5708, 0)),
          cylinder('truss_l', 0.035, r.d, (r.x0 + 0.35, 0, 2.72), alu, rot=(1.5708, 0, 0))])
    for x in (-2.0, -0.6, 0.8, 2.2):
        deco([cylinder('can', 0.07, 0.14, (x, r.y1 - 0.4, 2.6), mat('#1b1f23', 0.4))])
        spot_light(f'spot_{x}', (x, r.y1 - 0.55, 2.5), 60, rgb=(1.0, 0.95, 0.85), angle=75)
    r.box_stack(2.8, 0.2, colours=('#2f3a52', '#3b3f58'), n=3)
    r.plant(r.x0 + 0.35, -0.9, h=0.8)
    r.ceiling(220)
    return r.finish(exposure=-0.8)
