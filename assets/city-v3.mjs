// One coordinate system shared by the minimap, 3D scene and driving boundaries.
export const CITY_LIMIT = 108
export const CITY_GROUND = CITY_LIMIT + 1
export const MAP_EDGE = CITY_LIMIT + 4
export const ROAD_SPACING = 32
export const ROAD_LINES = Object.freeze([-96, -64, -32, 0, 32, 64, 96])
export const LOT_CENTERS = Object.freeze(ROAD_LINES.slice(1).map(x => x - ROAD_SPACING / 2))

export const NEW_STOPS = [
  {
    id: 'mern', name: 'MERN Motorworks', label: 'FULL-STACK', color: '#64f7be', x: 64, z: 72,
    meta: 'JavaScript across the stack', title: 'MERN: from browser to database',
    summary: 'My MERN experience spans React interfaces, Express and Node.js services, and data in MongoDB. I’ve also worked with Next.js for React-based web applications.',
    tags: ['MongoDB', 'Express', 'React', 'Node.js', 'Next.js']
  },
  {
    id: 'lamp', name: 'LAMP Foundry', label: 'WEB ENGINEERING', color: '#ffb76e', x: -96, z: 36,
    meta: 'Server-side web development', title: 'LAMP: a different route to full-stack',
    summary: 'I’ve also worked across the LAMP stack: Linux and Apache on the server, PHP for application logic, and MySQL for relational data.',
    tags: ['Linux', 'Apache', 'MySQL', 'PHP']
  },
  {
    id: 'identity', name: 'Identity Gate', label: 'ACCESS INFRASTRUCTURE', color: '#e0acff', x: 96, z: 0,
    meta: 'Enterprise identity and access', title: 'Identity infrastructure with Ping',
    summary: 'I’ve built infrastructure using PingAccess and PingFederate, working across access management and identity federation.',
    tags: ['PingAccess', 'PingFederate', 'Identity & access']
  },
  {
    id: 'grafana', name: 'Grafana Lookout', label: 'OBSERVABILITY', color: '#ff9d79', x: 64, z: -84,
    meta: 'Infrastructure observability', title: 'Seeing what systems are doing',
    summary: 'I’ve used Grafana in infrastructure work to make system behavior more visible through dashboards.',
    tags: ['Grafana', 'Observability', 'Dashboards']
  },
  {
    id: 'hcm', name: 'HCM Exchange', label: 'ENTERPRISE SYSTEMS', color: '#ff88a0', x: -96, z: -36,
    meta: 'Enterprise platform experience', title: 'Working with Oracle HCM',
    summary: 'My enterprise technology experience includes working with Oracle HCM, in addition to building web applications and infrastructure.',
    tags: ['Oracle HCM', 'Enterprise software']
  },
  {
    id: 'recovery', name: 'Recovery Depot', label: 'ENGINEERING TOOLS', color: '#a5c2ff', x: -32, z: 82,
    meta: 'DTCC · Internal engineering tools', title: 'Disaster-recovery readiness',
    summary: 'I built Angular interfaces and Python services for internal engineering teams, including a dashboard for disaster-recovery readiness.',
    tags: ['Angular', 'TypeScript', 'Python', 'Disaster recovery']
  },
  {
    id: 'chester', name: 'Chester Workshop', label: 'SIDE PROJECT', color: '#f7ca89', x: 96, z: -64,
    meta: 'Personal project · Private prototype', title: 'Chester, an AI assistant',
    summary: 'I’m building a Bedrock-powered assistant with mobile-friendly chat and testing how tools and connected accounts can work without exposing one user’s data to another.',
    tags: ['Amazon Bedrock', 'AWS', 'AI assistant']
  },
  {
    id: 'minted', name: 'Minted Motor Pool', label: 'SIDE PROJECT', color: '#78f8d8', x: -64, z: -96,
    meta: 'Independent engineering project', title: 'Minted Ops Dashboard',
    summary: 'I’ve been building an operations dashboard for a detailing business, with customer and job workflows and an estimate of how many jobs remain before the monthly goal.',
    tags: ['Business software', 'Operations dashboard', 'Customer workflows']
  }
]
