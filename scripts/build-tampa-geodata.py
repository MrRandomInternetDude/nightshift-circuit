"""Build offline North-up Tampa tile from City of Tampa public GIS GeoJSON.
Usage: python build-tampa-geodata.py roads.geojson boundary.geojson > assets/tampa-geodata-v2.mjs
Requires Shapely 2.2. Neither input list nor any network request ships at runtime.
"""
import json, math, sys
from shapely import constrained_delaunay_triangles
from shapely.geometry import box, shape, Point, LineString
from shapely.ops import transform, unary_union

def project(x,y,z=None): return (x+82.454)*17500,(27.94-y)*19800
xmin,zmin,xmax,zmax=-250,-420,225,568
clip=box(xmin,zmin,xmax,zmax)
roads=json.load(open(sys.argv[1]))["features"]
shore=json.load(open(sys.argv[2]))["features"]
land=unary_union([transform(project,shape(r["geometry"])).buffer(0) for r in shore]).intersection(clip).simplify(.9,preserve_topology=True)
def polygons(g):
    if g.geom_type=="Polygon":
        if g.area>5: yield g
    elif hasattr(g,"geoms"):
        for ge in g.geoms: yield from polygons(ge)
ps=list(polygons(land))
land=unary_union(ps)
def paths(g):
    if g.geom_type=="LineString":
        if g.length>1: yield g
    elif hasattr(g,"geoms"):
        for ge in g.geoms: yield from paths(ge)
def smooth(v):
    v=max(0,min(1,v))
    return v*v*(3-2*v)
def q(x): return round(x,2)
def ring(p): return [[q(x),q(z)] for x,z in p.coords]
lanes=[]
for f in roads:
    name=(f["properties"].get("FULLNAME") or "").strip()
    u=name.upper()
    if not name or any(x in u for x in ('ALLEY',' WALK','I275','I-275','SERVICE RD','PRIVATE')): continue
    if "RAMP" in u and not any(x in u for x in ("DAVIS","SELMON")): continue
    kind=4 if ("SELMON EXPY" in u or "EXPRESS LANES" in u) else 3 if "SELMON" in u and "RAMP" in u else 2 if "RAMP" in u and "DAVIS" in u else 1 if any(x in u for x in ("KENNEDY","BROREIN","PLATT","CASS ST","LAUREL","DAVIS BLVD","BAYSHORE","COLUMBIA","ASHLEY DR","CHANNELSIDE","BENEFiCIAL".upper(),"TAMPA GENERAL")) else 0
    g=transform(project,shape(f["geometry"])).intersection(clip).simplify(.44,preserve_topology=False)
    for line in paths(g): lanes.append((kind,name,line))
freeway=unary_union([l for k,n,l in lanes if k==4])
def zheight(kind,pos):
    if kind==4: return 7.45
    if kind==3: return 7.45*smooth(1-freeway.distance(pos)/20)
    dist=land.distance(pos)
    landdepth=land.boundary.distance(pos) if dist<.001 else 0
    if kind==2:
        return 1.8+3.3*smooth((dist-landdepth+.5)/15) if landdepth<8 else 1.8*smooth((30-landdepth)/22)
    if dist or landdepth < 9:
        return 4.2*smooth((dist+9-landdepth)/29)
    return 0
street_ends={tuple(map(q,p)) for k,n,line in lanes if k<2 for p in (line.coords[0],line.coords[-1])}
out=[]
for kind,name,l in lanes:
    pts=list(l.coords)
    if kind>=2 or l.distance(land.boundary)<10 or l.intersection(land).length+1<l.length:
        expanded=[pts[0]]
        for a,b in zip(pts,pts[1:]):
            length=math.dist(a,b);count=math.ceil(length/5)
            for j in range(1,count+1):expanded.append(tuple(a[i]+(b[i]-a[i])*j/count for i in (0,1)))
        pts=expanded
    typ=kind
    if kind==3:
        ends=[freeway.distance(Point(pts[0])),freeway.distance(Point(pts[-1]))]
        high=0 if ends[0]<ends[1] else 1
        known_link=ends[high]<5
        travelled=[0]
        for a,b in zip(pts,pts[1:]):travelled.append(travelled[-1]+math.dist(a,b))
        heights=[7.45*smooth((1-d/travelled[-1]) if not high else d/travelled[-1])
                 if known_link else zheight(kind,Point(p)) for p,d in zip(pts,travelled)]
    else:
        heights=[zheight(kind,Point(p)) for p in pts]
    if kind==2:
        for end in (0,-1):
            anchor=pts[end]
            if tuple(map(q,anchor)) not in street_ends:continue
            adjust=zheight(1,Point(anchor))-heights[end]
            heights=[h+adjust*smooth(1-math.dist(p,anchor)/13) for p,h in zip(pts,heights)]
    if typ<=1 and max(heights)>1.5:typ=1
    out.append([typ,name,[[q(x),q(z),q(h)] for (x,z),h in zip(pts,heights)]])
print('// Geometry: City of Tampa GIS Road Centerline and Tampa Boundary, Dec 2026; simplified and cropped.')
print('// Road widths, scenery and deck grades are gameplay approximations, not surveyed elevations.')
print('export const GEO_BOUNDS='+json.dumps([xmin,zmin,xmax,zmax],separators=(',',':')))
print('export const GEO_LAND='+json.dumps([[ring(p.exterior),*[ring(h) for h in p.interiors]] for p in ps],separators=(',',':')))
print('export const GEO_LAND_TRIANGLES='+json.dumps([[q(n) for xy in list(t.exterior.coords)[:3] for n in xy] for p in ps for t in constrained_delaunay_triangles(p).geoms],separators=(',',':')))
print('export const GEO_ROADS='+json.dumps(out,separators=(',',':')))
