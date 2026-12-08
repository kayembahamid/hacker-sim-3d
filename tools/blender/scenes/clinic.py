"""A clinic front desk: reception, waiting chairs and the consulting door."""
from kit import Room, mat, box, deco


def build():
    r = Room(w=6.4, d=4.6, wall='#e9eeef', wall_left='#cfdadd', floor='#aab8ba')
    r.table(0.5, 0.15, w=2.3, d=0.8, top='#e9e5da', legs='#6d757d')
    r.station(0.5, 0.15, second=True)
    r.chair(0.5, 0.95, rz=180, colour='#2f8f9a')
    r.counter(0.5, -0.5, w=2.4, d=0.2, h=0.9, body='#b98a5a', top='#e9e5da')
    r.panel('back', -1.7, 1.3, 1.7, 2.6, '#2f8f9a')
    r.door(-1.7, side='back', colour='#9fd0d4', glazed=True)
    r.window(1.9, 1.5, h=1.2, z=1.65, bars=2, frame='#f2f3f4')
    for y in (-1.6, -0.95, -0.3, 0.35):
        r.chair(r.x0 + 0.4, y, rz=-90, colour='#2f8f9a', legs='#b8bec5')
    r.shelves('back', 0.1, w=1.1, z=0.9, tiers=3, gap=0.36, items=('#e9e5da', '#2f8f9a', '#c9d6d8', '#3d6ca8'), board='#e9e5da')
    r.papers(1.45, -0.05, 0.76, ix='drawer', band='#2f8f9a')
    r.tv('left', 1.3, z=2.0, w=0.8, h=0.46)
    r.poster('left', -0.8, z=1.85, w=0.5, h=0.65, colour='#2f8f9a')
    r.cabinet(2.7, r.y1 - 0.3, w=0.8, h=1.1)
    r.plant(2.7, r.y1 - 0.3, 1.1, kind='potted_plant_04', h=0.3)
    r.plant(r.x0 + 0.35, r.y1 - 0.35, h=0.85)
    r.clock('back', 0.1, z=2.45)
    r.ceiling(260)
    return r.finish(exposure=-0.95)
