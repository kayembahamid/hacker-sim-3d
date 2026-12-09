"""A lender branch: a loan officer's desk, the vault door, a rates board and a waiting area."""
from kit import Room, mat, glow, box, cylinder, torus, deco


def build():
    r = Room(w=6.4, d=4.7, wall='#efe9dc', wall_left='#1f3a5f', floor='#cfc9bd', floor_tile=2.0)
    # The loan officer's desk, with two chairs for the people being served.
    r.table(0.7, 0.3, w=2.4, d=0.85, top='#e9e2d2', legs='#3a4148')
    r.station(0.7, 0.3, second=True)
    r.chair(0.7, 1.1, rz=180, colour='#1f3a5f')
    r.chair(0.3, -0.75, rz=0, colour='#c9a24a')
    r.chair(1.1, -0.75, rz=0, colour='#c9a24a')
    r.usb(1.65, 0.02, 0.76)
    # Loan files on a small side table.
    r.table(2.4, -0.9, w=0.8, d=0.6, top='#e9e2d2', legs='#6d757d')
    r.papers(2.4, -0.9, 0.76, ix='drawer', band='#c9a24a')
    # The vault door: a round steel door with a wheel, set into the back wall.
    steel = mat('#aab3bb', 0.3, 0.8)
    dark = mat('#4b5560', 0.4, 0.7)
    gold = mat('#c9a24a', 0.35, 0.8)
    parts = [cylinder('vault_slab', 0.78, 0.12, (0, -0.07, 0), dark, rot=(1.5708, 0, 0), verts=48),
             cylinder('vault_door', 0.68, 0.1, (0, -0.15, 0), steel, rot=(1.5708, 0, 0), verts=48),
             torus('vault_ring', 0.52, 0.04, (0, -0.21, 0), gold, rot=(1.5708, 0, 0), seg=40, ring=8),
             cylinder('vault_hub', 0.13, 0.1, (0, -0.24, 0), gold, rot=(1.5708, 0, 0), verts=24),
             box('vault_spoke_a', (0.62, 0.035, 0.05), (0, -0.28, 0), gold, bevel=0.01),
             box('vault_spoke_b', (0.05, 0.035, 0.62), (0, -0.28, 0), gold, bevel=0.01)]
    r.on_wall('back', parts, -1.85, 1.2)
    deco(parts, 'furniture')
    # A window above the desk and the rates board beside it.
    r.window(0.1, 1.4, h=1.0, z=1.75, bars=1)
    r.tv('back', 2.3, z=1.75, w=1.1, h=0.62, face='#0b2238', bars=('#e0b45a', '#48d0ff', '#3ddba3'))
    # The sign by the door and the door itself.
    r.panel('left', 0.7, 2.1, 1.7, 0.34, '#c9a24a', depth=0.03, lit=1.3)
    r.door(-1.4, side='left', colour='#31507a', glazed=True)
    # Waiting area.
    r.sofa(r.x0 + 0.55, 0.9, w=1.6, colour='#31507a', rz=90)
    r.round_table(-1.5, 0.9, r=0.3, z=0.46, top='#e9e2d2')
    r.cabinet(2.7, r.y1 - 0.3, w=0.9, h=1.3, colour='#6d757d')
    r.plant(2.7, r.y1 - 0.3, 1.3, kind='potted_plant_04', h=0.3)
    r.tree(r.x0 + 0.4, r.y1 - 0.4, h=1.55)
    r.clock('back', -0.75, z=2.4)
    r.ceiling(270)
    return r.finish(exposure=-0.95)
