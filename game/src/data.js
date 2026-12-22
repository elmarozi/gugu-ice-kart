// Gugu Ice Kart Grand Prix — data: racers, tracks, items, medals, cup points.
export const RACERS = [
  { id:'gugu',   name:'GUGU',   title:'The Ice King',    color:'#2f9df4', dark:'#1663a8', scarf:'#ffd23f', speed:7, grip:7, boost:7 },
  { id:'pippa',  name:'PIPPA',  title:'Drift Dancer',    color:'#ff5fa2', dark:'#c22b6e', scarf:'#ffffff', speed:6, grip:9, boost:7 },
  { id:'baron',  name:'BARON',  title:'Baron Blizzard',  color:'#7b4fd3', dark:'#4c2a8f', scarf:'#c9b8ff', speed:8, grip:6, boost:8 },
  { id:'waddles',name:'WADDLES',title:'Rocket Rookie',   color:'#ff8a2a', dark:'#c25e0d', scarf:'#2f9df4', speed:7, grip:6, boost:9 },
  { id:'frost',  name:'FROST',  title:'Silent Glacier',  color:'#37d6c8', dark:'#189a90', scarf:'#123a6e', speed:8, grip:8, boost:5 },
  { id:'momo',   name:'MOMO',   title:'Fish Hoarder',    color:'#ffd23f', dark:'#c79a12', scarf:'#ff5fa2', speed:6, grip:8, boost:8 },
  { id:'kodiak', name:'KODIAK', title:'Heavy Hauler',    color:'#e8483f', dark:'#a3261f', scarf:'#ffd23f', speed:9, grip:5, boost:6 },
  { id:'luna',   name:'LUNA',   title:'Aurora Ghost',    color:'#b8c7e8', dark:'#7186b5', scarf:'#7b4fd3', speed:7, grip:9, boost:6 },
];

// Track control points (world px, closed Catmull-Rom loop). World is 2600x1800.
export const TRACKS = [
  { id:'castle', name:'CASTLE CIRCUIT', sub:'Around the Ice Castle · crystal-gate shortcut',
    laps:3, width:250, theme:{ snow:'#dceeff', ice:'#a8d4f5', edge:'#ffffff', ribbon:'#7fb6e8' },
    points:[[520,1420],[420,980],[560,560],[980,380],[1420,470],[1620,760],[1980,700],[2240,980],[2100,1380],[1660,1520],[1280,1320],[900,1500]],
    castle:[1300,900], shortcut:{ a:[1500,620], b:[1860,820] } },
  { id:'slalom', name:'AURORA SLALOM', sub:'Thread 8 aurora gates in order, every lap',
    laps:3, width:240, theme:{ snow:'#e2e6ff', ice:'#b3bdf2', edge:'#ffffff', ribbon:'#8d9fe8' },
    points:[[480,1400],[760,1080],[520,760],[900,480],[1300,700],[1080,1020],[1460,1240],[1820,980],[1620,600],[2040,420],[2280,760],[2060,1280],[1600,1500],[1040,1560]],
    gates:8, castle:[2240,1420] },
  { id:'lake', name:'FROZEN LAKE SPRINT', sub:'Flat-out on black ice · low grip, huge drifts',
    laps:3, width:280, theme:{ snow:'#d4f2f7', ice:'#8fd8e8', edge:'#ffffff', ribbon:'#63bcd6' },
    points:[[560,1300],[480,800],[820,460],[1400,420],[1960,560],[2240,940],[1960,1340],[1380,1500],[920,1380]],
    castle:[1300,960], lake:true },
];

export const ITEMS = {
  snowball:{ name:'SNOWBALL',   icon:'❄️', desc:'Stuns the rival ahead' },
  rocket:  { name:'FISH ROCKET',icon:'🐟', desc:'Homing fish missile' },
  shield:  { name:'SHIELD',     icon:'🫧', desc:'Bubble blocks one hit' },
  aurora:  { name:'AURORA BOOST',icon:'🌌', desc:'2.2s of aurora speed' },
};
export const CUP_POINTS = [15,12,10,8,6,4,2,1];
export const UPGRADES = [
  { id:'engine', name:'ENGINE', icon:'⚙️', desc:'+top speed & acceleration', costs:[10,25,50] },
  { id:'grip',   name:'ICE TYRES', icon:'🛞', desc:'+grip on ice patches', costs:[10,25,50] },
  { id:'boost',  name:'AURORA TANK', icon:'🌌', desc:'+drift-boost power & length', costs:[10,25,50] },
];
export const MEDALS = [
  { id:'drift',  name:'DRIFT KING',   icon:'🔥', desc:'Orange drift boost' },
  { id:'cup',    name:'CUP CHAMPION', icon:'🏆', desc:'Win the Grand Prix' },
  { id:'fish',   name:'FISH HOARDER', icon:'🐟', desc:'Hold 60 fish' },
  { id:'photo',  name:'PHOTO FINISH', icon:'📸', desc:'Finish within 1s' },
  { id:'clean',  name:'CLEAN RACE',   icon:'✨', desc:'Never stunned' },
  { id:'ghost',  name:'GHOST HUNTER', icon:'👻', desc:'Beat your ghost' },
];
export const LAPS = 3;
