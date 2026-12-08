"""The front desk: visitors, the lobby door and the badge reader."""
from kit import Room, mat, glow, box


def build():
    r = Room(w=6.2, d=4.6, wall='#eef0ef', wall_left='#2f6f6a', floor='#c9c5bb', floor_tile=2.0)
    # Reception desk: a working surface with a tall front towards the door.
    r.table(0.8, 0.35, w=2.4, d=0.85, top='#e9e5da', legs='#3a4148')
    r.station(0.8, 0.35, second=True)
    r.chair(0.8, 1.15, rz=180, colour='#2f6f6a')
    r.counter(-0.6, 0.35, w=0.4, d=0.85, h=1.1, body='#b98a5a', top='#e9e5da', slats=False)
    r.badge(-0.6, 0.15, 1.1, rz=30)
    r.usb(1.75, 0.05, 0.76)
    r.papers(-0.6, 0.55, 1.1, ix='drawer')
    r.door(-1.15, side='left', colour='#9fb8c4', w=1.1, glazed=True)
    # The intercom by the door.
    parts = [box('ic_body', (0.14, 0.04, 0.24), (0, -0.02, 0), mat('#e7e9ec', 0.45), bevel=0.008),
             box('ic_screen', (0.1, 0.012, 0.075), (0, -0.045, 0.05), glow('#9fd8c0', 1.6), bevel=0.002),
             box('ic_button', (0.04, 0.016, 0.04), (0, -0.045, -0.055), mat('#b8bec5', 0.25, 0.9), bevel=0.008)]
    r.on_wall('left', parts, -0.28, 1.35)
    for p in parts:
        p['bake'], p['ix'], p['export'] = 'ix_intercom', 'intercom', True
    # The waiting area.
    r.sofa(r.x0 + 0.55, 1.15, w=1.6, colour='#c9a15a', rz=90)
    r.round_table(-1.55, 1.15, r=0.32, z=0.46, top='#e9e5da')
    r.window(1.9, 1.5, h=1.2, z=1.7, bars=1)
    r.panel('back', -0.6, 2.05, 1.7, 0.5, '#123b36', frame='#e9e5da')
    r.panel('back', -0.6, 2.12, 1.1, 0.09, '#3ddba3', depth=0.03, lit=3.0)
    r.cabinet(2.55, r.y1 - 0.3, w=0.8, h=1.2, colour='#e9e5da')
    r.plant(2.55, r.y1 - 0.3, 1.2, kind='potted_plant_04', h=0.3)
    r.tree(r.x0 + 0.4, r.y1 - 0.4, h=1.55)
    r.plant(r.x0 + 0.35, -2.0, kind='potted_plant_02', h=0.75)
    r.clock('back', 0.75, z=2.35)
    r.ceiling(260)
    return r.finish(exposure=-0.95)
