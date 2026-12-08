# Nightshift Circuit map data

The public Nightshift Circuit map is a game adaptation, not a navigational or surveyed model. Source road centerlines and land outline: City of Tampa GIS, snapshot December 8, 2026, from these public ArcGIS services:

- Road Centerline: https://arcgis.tampagov.net/arcgis/rest/services/OpenData/StreetsandAddresses/MapServer/2
- Tampa Boundary: https://arcgis.tampagov.net/arcgis/rest/services/AdministrativeArea/TampaBoundary/FeatureServer/0
- Data terms: https://www.tampa.gov/about-us/tampagov/conditions-and-use

The bounded snapshot was requested as WGS84 GeoJSON using envelope `-82.471,27.914,-82.441,27.967` and simplified offline. Generate with Python 3 and Shapely 2.2 using `python scripts/build-tampa-geodata.py roads.geojson boundary.geojson > assets/tampa-geodata-v2.mjs`. No live maps, location requests, or external tiles are used at runtime. Road widths, building silhouettes, and bridge and ramp elevations are modeled for gameplay. Public references: https://www.tgh.org/patients-visitors/campus-map and https://www.tampa.gov/neighborhoods/davis-islands.
