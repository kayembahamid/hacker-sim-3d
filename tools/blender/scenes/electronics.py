"""An electronics lab: benches, instruments, parts drawers and an antenna rig."""
from kit import Room, mat, glow, box, cylinder, torus, sphere, deco


def build():
    r = Room(w=6.4, d=4.6, wall='#e6e4da', wall_left='#d6d9c9', floor='#6d757d')
    r.table(0.6, r.y1 - 0.55, w=2.6, d=0.9, top='#c99a66', legs='#3a4148', panel=True)
    r.station(0.5, r.y1 - 0.58, second=True)
    r.usb(1.5, r.y1 - 0.82, 0.76)
    r.chair(0.5, r.y1 - 1.4, rz=0, colour='#3a4148')
    # Instruments on a second bench.
    r.table(-1.5, -0.35, w=1.8, d=0.8, top='#c99a66', legs='#3a4148')
    for x, c in ((-2.05, '#c9ced3'), (-1.45, '#2f5d7c')):
        deco([box('scope', (0.45, 0.3, 0.26), (x, -0.2, 0.89), mat(c, 0.4), bevel=0.012),
              box('scope_screen', (0.24, 0.008, 0.16), (x - 0.07, -0.354, 0.91), glow('#3ddba3', 2.2), bevel=0.001),
              cylinder('knob', 0.025, 0.02, (x + 0.14, -0.36, 0.94), mat('#1b1f23', 0.4), rot=(1.5708, 0, 0))])
    deco([box('pcb', (0.34, 0.24, 0.012), (-1.05, -0.55, 0.766), mat('#1f6b45', 0.4), bevel=0.002)] +
         [box('chip', (0.05, 0.05, 0.014), (-1.15 + i * 0.07, -0.55 + (i % 2) * 0.06, 0.779), mat('#14171b', 0.4), bevel=0.002) for i in range(4)])
    r.shelves('left', 0.7, w=1.8, z=0.9, tiers=4, gap=0.3, items=('#d9a441', '#3d6ca8', '#c0533f', '#e9e5da', '#2a2f35'), board='#6d757d', depth=0.24)
    r.board('back', -1.6, w=1.4, h=0.95, ix='whiteboard')
    r.window(1.5, 2.2, h=1.0, z=1.85, bars=3)
    r.door(-1.35, side='left', colour='#d9a441')
    # The antenna rig in the corner.
    alu = mat('#b8bec5', 0.25, 0.9)
    deco([cylinder('mast', 0.025, 2.2, (2.75, -0.6, 1.1), alu),
          sphere('dish', 0.3, (2.75, -0.6, 2.0), mat('#e9ebee', 0.4), scale=(0.35, 1, 1))] +
         [cylinder('arm', 0.008, 0.6 - i * 0.12, (2.75, -0.6, 1.2 + i * 0.18), alu, rot=(1.5708, 0, 0)) for i in range(3)])
    r.panel('back', 0.6, 2.62, 1.2, 0.05, '#fff2cc', lit=5.0)
    r.box_stack(r.x0 + 0.4, r.y1 - 0.4, n=3)
    r.plant(r.x1 - 0.4, r.y1 - 0.35, h=0.7)
    r.ceiling(270)
    return r.finish(exposure=-0.85)
