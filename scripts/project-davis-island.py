"""Fit the City of Tampa GIS Davis Islands outline to the classic game map.
Input is the documented Nightshift projection (shore ring and selected centerlines).
Downtown grid, scale, and driving physics remain classic, not navigational.
"""
import json,sys
from shapely import constrained_delaunay_triangles
from shapely.geometry import Polygon,LineString
def p(x,z):return [round(24+.46*x,2),round(116+.26*z,2)]
src=json.load(open(sys.argv[1]))
poly=Polygon([p(*x) for x in src['ring']]).simplify(.55)
roads=[]
for _,name,pts in src['roads']:
    l=LineString([p(x,z) for x,z,h in pts]).simplify(.84)
    if l.length>1: roads.append([name,list(l.coords)])
def emit(n,x): print('export const '+n+'='+json.dumps(x,separators=(',',':')))
print('// City of Tampa GIS outline and selected streets, simplified and fit onto the classic circuit.')
emit('DAVIS_LAND',list(poly.exterior.coords))
emit('DAVIS_TRIANGLES',[[xy for pt in list(t.exterior.coords)[:3] for xy in pt] for t in constrained_delaunay_triangles(poly).geoms])
emit('DAVIS_ROADS',roads)
