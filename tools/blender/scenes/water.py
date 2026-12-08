"""A water treatment control room: consoles, the process mimic and a window onto the tanks."""
from kit import Room, mat, glow, box, cylinder, sphere, deco


def build():
    r = Room(w=6.6, d=4.7, wall='#dfe6e8', wall_left='#cfdde2', floor='#7f8a92')
    r.table(0.6, -0.1, w=2.8, d=0.85, top='#c7ccd1', legs='#3a4148', panel=True)
    r.station(0.6, -0.12, second=True)
    r.usb(1.75, -0.38, 0.76)
    r.badge(-0.45, -0.38, 0.76)
    r.chair(0.6, -1.0, rz=0, colour='#2f5d7c')
    r.window(0.7, 3.0, h=0.95, z=1.75, bars=3)
    # The process mimic on the left wall: tanks, pipes and lamps.
    r.panel('left', 0.5, 1.6, 2.3, 1.15, '#243038', frame='#c7ccd1')
    for i, y in enumerate((-0.25, 0.4, 1.05)):
        r.panel('left', y, 1.72, 0.38, 0.5, '#2f7fa8', depth=0.03, lit=0.9)
        r.panel('left', y, 1.25, 0.09, 0.09, '#3ddba3' if i else '#f6c453', depth=0.034, lit=5.0)
        r.panel('left', y + 0.32, 1.62, 0.28, 0.04, '#48d0ff', depth=0.032, lit=1.5)
    r.door(-1.45, side='left', colour='#2f8f9a', glazed=True)
    # Pipework and a pump set.
    steel = mat('#2f7fa8', 0.35, 0.6)
    deco([cylinder('pipe_run', 0.09, 2.2, (-2.2, r.y1 - 0.18, 2.35), steel, rot=(0, 1.5708, 0)),
          cylinder('pipe_down', 0.09, 2.35, (-1.15, r.y1 - 0.18, 1.17), steel),
          cylinder('tank', 0.45, 1.5, (-2.45, r.y1 - 0.6, 0.75), mat('#e9ebee', 0.3, 0.4), verts=40),
          sphere('tank_dome', 0.45, (-2.45, r.y1 - 0.6, 1.5), mat('#e9ebee', 0.3, 0.4), scale=(1, 1, 0.35)),
          torus_wheel(steel, (-1.15, r.y1 - 0.3, 1.1))], 'furniture')
    r.table(2.4, -1.25, w=0.9, d=0.7, top='#f2f3f4', legs='#6d757d')
    r.papers(2.4, -1.25, 0.76, ix='drawer', band='#2f7fa8')
    r.cabinet(2.8, r.y1 - 0.35, w=0.8, d=0.45, h=1.5, colour='#6d757d')
    r.clock('back', -0.2, z=2.55)
    r.tree(r.x1 - 0.35, 0.3, h=1.0)
    r.ceiling(260)
    return r.finish(exposure=-0.9)


def torus_wheel(m, loc):
    from kit import torus
    return torus('valve', 0.16, 0.022, loc, m, rot=(1.5708, 0, 0), seg=28, ring=8)
