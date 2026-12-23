// Gugu Ice Kart Grand Prix v2 — data: 12 racers, 6 tracks (84 named corners),
// 8 items, 3 cups, 18 feats/medals, cup points for 12 places.
export const RACERS = [
  { id:'gugu',   name:'GUGU',   title:'The Ice King',    color:'#2f9df4', dark:'#1663a8', scarf:'#ffd23f', speed:7, grip:7, boost:7 },
  { id:'pippa',  name:'PIPPA',  title:'Drift Dancer',    color:'#ff5fa2', dark:'#c22b6e', scarf:'#ffffff', speed:6, grip:9, boost:7 },
  { id:'baron',  name:'BARON',  title:'Baron Blizzard',  color:'#7b4fd3', dark:'#4c2a8f', scarf:'#c9b8ff', speed:8, grip:6, boost:8 },
  { id:'waddles',name:'WADDLES',title:'Rocket Rookie',   color:'#ff8a2a', dark:'#c25e0d', scarf:'#2f9df4', speed:7, grip:6, boost:9 },
  { id:'frost',  name:'FROST',  title:'Silent Glacier',  color:'#37d6c8', dark:'#189a90', scarf:'#123a6e', speed:8, grip:8, boost:5 },
  { id:'momo',   name:'MOMO',   title:'Fish Hoarder',    color:'#ffd23f', dark:'#c79a12', scarf:'#ff5fa2', speed:6, grip:8, boost:8 },
  { id:'kodiak', name:'KODIAK', title:'Heavy Hauler',    color:'#e8483f', dark:'#a3261f', scarf:'#ffd23f', speed:9, grip:5, boost:6 },
  { id:'luna',   name:'LUNA',   title:'Aurora Ghost',    color:'#b8c7e8', dark:'#7186b5', scarf:'#7b4fd3', speed:7, grip:9, boost:6 },
  { id:'nova',   name:'NOVA',   title:'Comet Chaser',    color:'#00b7eb', dark:'#0077a8', scarf:'#ff5fa2', speed:8, grip:7, boost:9 },
  { id:'tundra', name:'TUNDRA', title:'Pine Ranger',     color:'#2fbf71', dark:'#177a46', scarf:'#ffd23f', speed:7, grip:8, boost:6 },
  { id:'orca',   name:'ORCA',   title:'Harbour Captain', color:'#3d5a78', dark:'#1c2833', scarf:'#37d6c8', speed:9, grip:6, boost:7 },
  { id:'ruby',   name:'RUBY',   title:'Crystal Duchess', color:'#c2185b', dark:'#7b103e', scarf:'#bfeaff', speed:8, grip:7, boost:8 },
];

// Track control points (world px, closed Catmull-Rom loop). World is 2600x1800.
// Every track has 14 named corners: 6 tracks x 14 = 84 named corners in total.
export const TRACKS = [
  { id:'castle', name:'CASTLE CIRCUIT', sub:'Ice Castle · crystal shortcut',
    laps:3, width:250, theme:{ snow:'#dceeff', ice:'#a8d4f5', edge:'#ffffff', ribbon:'#7fb6e8', bg1:'#eaf4ff', bg2:'#c9e2f8' },
    points:[[520,1420],[420,980],[560,560],[980,380],[1420,470],[1620,760],[1980,700],[2240,980],[2100,1380],[1660,1520],[1280,1320],[900,1500]],
    castle:[1300,900], shortcut:{ a:[1500,620], b:[1860,820] },
    corners:['Crown Hairpin','Banner Bend','Frostgate','King\'s Elbow','Crystal Kink','Aurora Sweep','Turret Turn','Moat Curve','Icicle Alley','Royal Chicane','Throne Bend','Snowbank S','Gugu\'s Gambit','Finish Arch'] },
  { id:'slalom', name:'AURORA SLALOM', sub:'8 aurora gates in order / lap',
    laps:3, width:240, theme:{ snow:'#e2e6ff', ice:'#b3bdf2', edge:'#ffffff', ribbon:'#8d9fe8', bg1:'#e8ecff', bg2:'#c3cbf5' },
    points:[[480,1400],[760,1080],[520,760],[900,480],[1300,700],[1080,1020],[1460,1240],[1820,980],[1620,600],[2040,420],[2280,760],[2060,1280],[1600,1500],[1040,1560]],
    gates:8, castle:[2240,1420],
    corners:['Violet Veil','Gatekeeper','Polar Twist','Comet Curve','Nebula Nose','Starlight S','Ion Bend','Solar Wind','Magnet Turn','Twilight Kink','Halo Hairpin','Orbit Elbow','Prism Sweep','Aurora Arch'] },
  { id:'lake', name:'FROZEN LAKE SPRINT', sub:'Black ice · huge drifts',
    laps:3, width:280, theme:{ snow:'#d4f2f7', ice:'#8fd8e8', edge:'#ffffff', ribbon:'#63bcd6', bg1:'#e2f7fb', bg2:'#b5e6f2' },
    points:[[560,1300],[480,800],[820,460],[1400,420],[1960,560],[2240,940],[1960,1340],[1380,1500],[920,1380]],
    castle:[1300,960], lake:true,
    corners:['Black Ice Bend','Crackle Curve','Mirror Straight','Fishing Hole','Skater\'s Elbow','Deep Freeze','Thin Ice Kink','Glide Turn','Whiteout Sweep','Seal Slide','Pressure Ridge','Meltwater Bend','Glacier Gate','Sprint Arch'] },
  { id:'harbor', name:'LANTERN HARBOR', sub:'Night harbour · lighthouse',
    laps:3, width:250, theme:{ snow:'#cdd8f2', ice:'#93a8d8', edge:'#ffe9a3', ribbon:'#5f7fc0', bg1:'#b9c8ec', bg2:'#8fa5d8' },
    points:[[520,1350],[420,900],[700,620],[1150,760],[1450,480],[1900,520],[2180,820],[1950,1150],[2200,1450],[1650,1560],[1250,1280],[850,1520]],
    decor:'harbor', castle:[1300,1020],
    corners:['Lantern Quay','Lighthouse Loop','Ferry Bend','Anchor Alley','Tidepool Turn','Harbourmaster','Saltwind S','Beacon Kink','Net-Mender\'s','Moonlit Mooring','Cargo Curve','Gullwing Bend','Pier Nine','Harbor Arch'] },
  { id:'cavern', name:'CRYSTAL CAVERN', sub:'Ice cave · glowing crystals',
    laps:3, width:240, theme:{ snow:'#d8d2f5', ice:'#a99ae0', edge:'#e6dcff', ribbon:'#7d6fc4', bg1:'#e2ddf8', bg2:'#bdb0e8' },
    points:[[600,1450],[430,1050],[800,820],[620,480],[1100,420],[1350,720],[1750,560],[2050,850],[1750,1120],[2100,1420],[1500,1540],[1050,1300]],
    decor:'cavern', castle:[1300,1020],
    corners:['Amethyst Arch','Stalactite S','Echo Chamber','Ruby Bend','Geode Gate','Quartz Kink','Undertow Turn','Sapphire Sweep','Crystal Choir','Deepdark Elbow','Prism Pocket','Glowworm Curve','Vault Bend','Cavern Mouth'] },
  { id:'peaks', name:'AURORA PEAKS', sub:'Mountain pass · switchbacks',
    laps:3, width:245, theme:{ snow:'#e6f0ff', ice:'#bcd6f7', edge:'#ffffff', ribbon:'#86aede', bg1:'#eef5ff', bg2:'#c8ddf7' },
    points:[[480,1250],[650,760],[1050,950],[1250,500],[1650,700],[1950,420],[2280,760],[2000,1120],[2250,1480],[1650,1500],[1200,1250],[760,1520]],
    decor:'peaks', castle:[1350,1020],
    corners:['Summit Switchback','Cloudline Curve','Eagle\'s Elbow','Avalanche Alley','Peak Gate','Ridge Runner','Glacier Tongue','Windgap Bend','Corrie Kink','Sunrise Sweep','Pinnacle Turn','Crevasse Curve','High Camp','Aurora Summit'] },
];

export const ITEMS = {
  snowball:{ name:'SNOWBALL',    icon:'❄️', desc:'Stuns the rival ahead' },
  rocket:  { name:'FISH ROCKET', icon:'🐟', desc:'Homing fish missile' },
  shield:  { name:'SHIELD',      icon:'🫧', desc:'Bubble blocks one hit' },
  aurora:  { name:'AURORA BOOST',icon:'🌌', desc:'2.2s of aurora speed' },
  mine:    { name:'ICE MINE',    icon:'🧊', desc:'Drop behind · stuns chasers' },
  magnet:  { name:'MAGNET FISH', icon:'🧲', desc:'Pulls golden fish to you' },
  blizzard:{ name:'BLIZZARD',    icon:'🌨️', desc:'Slow field traps rivals' },
  crown:   { name:'GOLDEN CROWN',icon:'👑', desc:'Invincible + speed 5s' },
};
export const CUP_POINTS = [25,20,16,13,11,9,7,5,4,3,2,1];
export const CUPS = [
  { id:'snow',   name:'SNOW CUP',   icon:'❄️', tracks:[0,1,2],        desc:'Castle · Slalom · Lake' },
  { id:'aurora', name:'AURORA CUP', icon:'🌌', tracks:[3,4,5],        desc:'Harbor · Cavern · Peaks' },
  { id:'royal',  name:'ROYAL CUP',  icon:'👑', tracks:[0,1,2,3,4,5],  desc:'All 6 tracks · the big one' },
];
export const UPGRADES = [
  { id:'engine', name:'ENGINE', icon:'⚙️', desc:'+top speed & acceleration', costs:[10,25,50] },
  { id:'grip',   name:'ICE TYRES', icon:'🛞', desc:'+grip on ice patches', costs:[10,25,50] },
  { id:'boost',  name:'AURORA TANK', icon:'🌌', desc:'+drift-boost power & length', costs:[10,25,50] },
];
// 18 feats / medals
export const MEDALS = [
  { id:'drift',     name:'DRIFT KING',      icon:'🔥', desc:'Orange drift boost' },
  { id:'cup',       name:'CUP CHAMPION',    icon:'🏆', desc:'Win any cup' },
  { id:'fish',      name:'FISH HOARDER',    icon:'🐟', desc:'Hold 60 fish' },
  { id:'photo',     name:'PHOTO FINISH',    icon:'📸', desc:'Finish within 1s' },
  { id:'clean',     name:'CLEAN RACE',      icon:'✨', desc:'Never stunned' },
  { id:'ghost',     name:'GHOST HUNTER',    icon:'👻', desc:'Beat your ghost' },
  { id:'slipstream',name:'SLIPSTREAM THIEF',icon:'💨', desc:'Steal a boost overtaking' },
  { id:'rings',     name:'RING RIDER',      icon:'◎',  desc:'5 aurora rings in a race' },
  { id:'mine',      name:'MINE MASTER',     icon:'🧊', desc:'Ice mine stuns a rival' },
  { id:'magnet',    name:'FISH MAGNET',     icon:'🧲', desc:'Magnet 3 golden fish' },
  { id:'crown',     name:'CROWN BEARER',    icon:'👑', desc:'Wear the golden crown' },
  { id:'blizzard',  name:'BLIZZARD CALLER', icon:'🌨️', desc:'Trap rivals in a blizzard' },
  { id:'snowcup',   name:'SNOW CUP WINNER', icon:'❄️', desc:'Win the Snow Cup' },
  { id:'auroracup', name:'AURORA CUP WINNER',icon:'🌌',desc:'Win the Aurora Cup' },
  { id:'royalcup',  name:'ROYAL CUP WINNER',icon:'👑', desc:'Win the Royal Cup (6 tracks)' },
  { id:'podium',    name:'PODIUM FINISH',   icon:'🥇', desc:'Finish top 3' },
  { id:'comeback',  name:'COMEBACK KID',    icon:'🚀', desc:'10th or worse → top 3' },
  { id:'itemace',   name:'ITEM ACE',        icon:'🎁', desc:'Use 5 items in a race' },
];
export const LAPS = 3;
export const TOTAL_CORNERS = TRACKS.reduce((a,t)=>a+t.corners.length,0);
