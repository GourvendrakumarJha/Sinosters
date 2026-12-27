// SINOSTERS world generation — one big Avelia continent, 168×122 tiles of 16px.
// Pure logic (no DOM) so it can be tested in Node.
export const W = 168, H = 122, TILE = 16;
export const T = { GRASS:0, TALL:2, PATH:3, TOWN:4, WATER:5, BRIDGE:6, TREE:7, ROCK:8, FLOWER:9, ASH:10, SAND:11, TEMPLE:12, BERRY:13, FENCE:14, SNOW:15, MARSH:16 };
export const BIOMES = ['meadow','forest','ash','highlands','flower','lake','river','marsh','gold','grove','mirror','town'];
export function mulberry(seed){ let a=seed>>>0; return ()=>{ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }

export const TOWNS = [
  {id:'luma',   name:'Luma Village',    x:18,  y:97,  rx:11, ry:10, temple:null,      desc:'Home. Elder Mira’s garden of confession eggs.', shop:true},
  {id:'bramble',name:'Brambleford',     x:37,  y:63,  rx:11, ry:10, temple:'sloth',    desc:'Forest town. Temple of Diligence (Sloth).', shop:true},
  {id:'cinder', name:'Cinderwatch',     x:21,  y:21,  rx:11, ry:10, temple:'wrath',    desc:'Ashfield town. Temple of Patience (Wrath).', shop:true},
  {id:'gild',   name:'Gildhaven',       x:97,  y:67,  rx:13, ry:11, temple:'greed',    desc:'City of vaults and markets. Temple of Generosity (Greed).', shop:true},
  {id:'mirror', name:'Mirrorlake Town', x:124, y:64,  rx:9,  ry:10, temple:'envy',     desc:'Shore town on the great lake. Temple of Kindness (Envy).', shop:true},
  {id:'silk',   name:'Silkpetal',       x:143, y:23,  rx:12, ry:10, temple:'lust',     desc:'Flower steppe. Temple of Purity (Lust).', shop:true},
  {id:'belly',  name:'Bellybrook',      x:137, y:99,  rx:14, ry:10, temple:'gluttony', desc:'Farms and marsh. Temple of Temperance (Gluttony).', shop:true},
  {id:'regalia',name:'Regalia Heights', x:85,  y:21,  rx:15, ry:10, temple:'pride',    desc:'The capital. Temple of Humility (Pride).', shop:true},
  {id:'sanctum',name:'Mirror Sanctum',  x:86,  y:5,   rx:9,  ry:4,  temple:'final',    desc:'Where the Mirror broke. The First Sinner waits.', shop:false},
];
// Temple clearings (building placed there by genWorld)
export const TEMPLE_SITES = {
  sloth:{x:37,y:47}, wrath:{x:37,y:17}, greed:{x:97,y:50}, envy:{x:149,y:41},
  lust:{x:123,y:17}, gluttony:{x:138,y:112}, pride:{x:65,y:17}, final:{x:86,y:4},
};
export const ROADS = [
  [[18,92],[18,64],[31,63]],                    // luma -> bramble
  [[18,52],[18,28]],                            // luma north -> cinder south
  [[28,97],[62,102],[102,101],[125,99]],       // luma -> bellybrook (south)
  [[37,54],[33,32],[25,24]],                    // bramble -> cinder
  [[46,62],[68,60],[86,67]],                    // bramble -> gildhaven
  [[97,57],[93,38],[87,28]],                    // gildhaven -> regalia
  [[108,66],[117,64]],                          // gildhaven -> mirrorlake
  [[104,75],[114,90],[126,96]],                 // gildhaven -> bellybrook
  [[124,55],[127,38],[136,27]],                 // mirrorlake -> silkpetal (west shore)
  [[132,22],[112,17],[99,20]],                  // silkpetal -> regalia
  [[151,95],[160,72],[157,48],[148,31]],        // bellybrook -> silkpetal (east shore)
  [[87,13],[86,8]],                             // regalia -> sanctum bridge
  [[148,33],[149,38]],                          // silkpetal -> envy temple
  [[37,52],[37,50]], [[97,55],[97,53]], [[138,108],[138,110]], // town -> own temple stubs (extended in carve)
  [[22,28],[32,20]],                            // cinder -> wrath temple
  [[124,60],[140,44]],                          // mirrorlake -> envy temple (north-east shore path)
];
export const TRAINERS = [
  {x:18,y:74,trainer:'route',name:'Warden Pip',party:[['Sparkit',7],['Embernewt',8]],quote:'I’ve bound three Sinosters! My Embit-line friend keeps me warm on night patrol.'},
  {x:18,y:40,trainer:'route',name:'Warden Sella',party:[['Drowsnail',9],['Roseling',10]],quote:'Slow monsters, slow roads. Best way to see Avelia.'},
  {x:58,y:60,trainer:'route',name:'Warden Bram',party:[['Yawnowl',16],['Mireflect',17]],quote:'The forest listens back, Warden. Keep your party fed.'},
  {x:72,y:102,trainer:'route',name:'Farmer Odo',party:[['Honeycub',19],['Mudskip',20],['Shroomble',19]],quote:'My farm-mons do half the harvest. Fair trade: berries for work!'},
  {x:93,y:42,trainer:'route',name:'Warden Ines',party:[['Pebblecrab',24],['Glintwing',25]],quote:'Gold road, gold monsters. Watch your purse — and their claws.'},
  {x:122,y:64,trainer:'route',name:'Fisher Tam',party:[['Bubblet',26],['Peepmir',27],['Gildminnow',26]],quote:'Lake monsters bite hooks and sometimes fingers. Still worth it.'},
  {x:127,y:42,trainer:'route',name:'Warden Yara',party:[['Velvetongue',32],['Petalmuse',33]],quote:'The Muse’s song isn’t evil. It’s just... loud in your heart.'},
  {x:110,y:17,trainer:'route',name:'Warden Cass',party:[['Manefierce',34],['Mirrochi',35]],quote:'Regalia-bred eagles of the road! Well. Close enough.'},
  {x:158,y:66,trainer:'route',name:'Warden Rue',party:[['Velvetongue',36],['Gildminnow',37],['Lurethys',38]],quote:'East road’s quiet. Too quiet. Want a battle?'},
  {x:32,y:20,trainer:'route',name:'Ash Warden Kole',party:[['Cinderboar',20],['Voltiling',21]],quote:'Near the ash, my monsters dream louder. Battle me!'},
  {x:150,y:44,trainer:'route',name:'Keeper Wren',party:[['Evowraith',44],['Mimicone',45]],quote:'I guard the Kindness road. The reflection here gets... personal.'},
  {x:86,y:16,trainer:'gate',name:'Gate Warden Sole',party:[['Regalum',58],['Peacrown',58],['Doppelvul',57]],quote:'Beyond here lies the Sanctum. Cassian is waiting for a Warden. Are you ready?'},
];
export function biomeAt(x,y){
  if(y<11 && x>=72 && x<=100) return 'mirror';
  if(x>=132 && y>=44 && y<=84) return 'lake';
  if(x<46 && y<46) return 'ash';
  if(y<34 && x>=52 && x<118) return 'highlands';
  if(x>=118 && y<44) return 'flower';
  // grove pockets
  if((x>=128&&x<=145&&y>=88&&y<=104)||(x>=8&&x<=26&&y>=66&&y<=78)||(x>=140&&x<=158&&y>=46&&y<=58)) return 'marsh';
  if(x>=108&&y>=82) return 'marsh';
  if(x>=24&&x<=52&&y>=48&&y<=80) return 'forest';
  if(x>=44&&x<=72&&y>=44&&y<=72) return 'forest';
  if(x>=80&&x<=114&&y>=50&&y<=82) return 'gold';
  if(x>=54&&x<=70&&y>=8&&y<=26) return 'highlands';
  return 'meadow';
}
export function genWorld(seed=20261227){
  const rnd = mulberry(seed);
  const tiles = new Uint8Array(W*H);
  const idx=(x,y)=>y*W+x;
  const inTown=(x,y)=>TOWNS.some(t=>Math.abs(x-t.x)<=t.rx&&Math.abs(y-t.y)<=t.ry);
  // base
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const b=biomeAt(x,y); let t=T.GRASS;
    if(b==='ash') t = rnd()<0.5?T.ASH:T.GRASS;
    if(b==='marsh'&&rnd()<0.4) t=T.MARSH;
    if(b==='flower'&&rnd()<0.18) t=T.FLOWER;
    if(b==='gold'&&rnd()<0.2) t=T.SAND;
    tiles[idx(x,y)]=t;
  }
  // forests (dense clusters)
  const forestRects=[[24,48,54,82],[42,40,74,74],[6,60,20,84],[130,80,160,116],[116,32,134,52],[46,8,58,30],[150,44,164,70],[8,34,22,52]];
  for(const [x0,y0,x1,y1] of forestRects) for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    if(inTown(x,y)) continue; const d=rnd();
    if(d<0.42) tiles[idx(x,y)]=T.TREE; else if(d<0.47) tiles[idx(x,y)]=T.ROCK;
  }
  // the great lake + rivers + sanctum moat
  const ellipse=(cx,cy,rx,ry)=>{ for(let y=0;y<H;y++)for(let x=0;x<W;x++){ const dx=(x-cx)/rx,dy=(y-cy)/ry; if(dx*dx+dy*dy<1) tiles[idx(x,y)]=T.WATER; } };
  ellipse(144,64,19,19);
  ellipse(146,40,7,6); // north pond by envy temple shore
  const river=(pts,w=2)=>{ for(let i=0;i<pts.length-1;i++){ let [ax,ay]=pts[i],[bx,by]=pts[i+1]; const steps=Math.max(Math.abs(bx-ax),Math.abs(by-ay),1);
    for(let s=0;s<=steps;s++){ const x=Math.round(ax+(bx-ax)*s/steps),y=Math.round(ay+(by-ay)*s/steps); for(let dy=0;dy<w;dy++)for(let dx=0;dx<w;dx++){ if(x+dx<W&&y+dy<H) tiles[idx(x+dx,y+dy)]=T.WATER; } } } };
  river([[132,76],[118,88],[110,104],[108,121]]);
  river([[140,47],[136,34],[134,22]]);
  river([[60,121],[62,100],[58,86]]); // small west stream
  // sanctum moat: water ring x72-100 y0-10, island inside
  for(let y=0;y<=10;y++)for(let x=72;x<=100;x++) tiles[idx(x,y)]=T.WATER;
  for(let y=2;y<=8;y++)for(let x=78;x<=95;x++) tiles[idx(x,y)]= (x>=86-6&&x<=86+6&&y>=3&&y<=7)?T.TEMPLE:T.GRASS;
  // roads (carve; water becomes bridge)
  const carveRoad=(pts)=>{ for(let i=0;i<pts.length-1;i++){ let [ax,ay]=pts[i],[bx,by]=pts[i+1]; const steps=Math.max(Math.abs(bx-ax),Math.abs(by-ay),1)*2;
    for(let s=0;s<=steps;s++){ const x=Math.round(ax+(bx-ax)*s/steps),y=Math.round(ay+(by-ay)*s/steps);
      for(const [dx,dy] of [[0,0],[1,0],[0,1],[1,1],[-1,0],[0,-1]]){ const nx=x+dx,ny=y+dy; if(nx<0||ny<0||nx>=W||ny>=H) continue;
        const cur=tiles[idx(nx,ny)]; tiles[idx(nx,ny)] = (cur===T.WATER)?T.BRIDGE:T.PATH; } } } };
  ROADS.forEach(carveRoad);
  // temple approach roads (definite connectors from town edge to temple door)
  const approach=(townId,site)=>{ const t=TOWNS.find(z=>z.id===townId); carveRoad([[t.x,t.y-(site.y<t.y? t.ry-1:- (t.ry-1))],[site.x,site.y+3]]); };
  approach('bramble',TEMPLE_SITES.sloth); approach('cinder',TEMPLE_SITES.wrath); approach('gild',TEMPLE_SITES.greed);
  approach('silk',TEMPLE_SITES.lust); approach('belly',TEMPLE_SITES.gluttony); approach('regalia',TEMPLE_SITES.pride);
  // towns flatten
  for(const t of TOWNS){ for(let y=t.y-t.ry;y<=t.y+t.ry;y++)for(let x=t.x-t.rx;x<=t.x+t.rx;x++){
    if(x<0||y<0||x>=W||y>=H) continue; const c=tiles[idx(x,y)];
    if(c===T.WATER) tiles[idx(x,y)]=T.BRIDGE; // never strand a town in water
    else tiles[idx(x,y)] = (x===t.x||y===t.y)?T.PATH:T.TOWN;
  }}
  // sanctum island restore after town flatten
  for(let y=2;y<=8;y++)for(let x=78;x<=95;x++) tiles[idx(x,y)]= (x>=80&&x<=92&&y>=3&&y<=7)?T.TEMPLE:T.GRASS;
  carveRoad([[86,11],[86,8]]);
  // temple clearings
  for(const k in TEMPLE_SITES){ if(k==='final') continue; const s=TEMPLE_SITES[k];
    for(let y=s.y-2;y<=s.y+4;y++)for(let x=s.x-5;x<=s.x+5;x++){ if(x<0||y<0||x>=W||y>=H) continue;
      const c=tiles[idx(x,y)]; tiles[idx(x,y)] = c===T.WATER?T.BRIDGE:(y===s.y+3||y===s.y+4?T.PATH:T.TEMPLE); } }
  // tall-grass patches (visual encounter fields beside roads)
  const tallSpots=[[24,70,8,7],[44,86,10,8],[70,90,12,8],[22,40,8,9],[58,44,10,8],[92,84,10,7],[112,44,9,8],[126,86,11,8],[140,52,7,6],[66,28,10,7],[118,8,11,7],[78,100,12,8],[36,94,10,8],[152,88,9,9],[54,64,7,6],[100,30,9,7]];
  for(const [x0,y0,w,h] of tallSpots) for(let y=y0;y<y0+h;y++)for(let x=x0;x<x0+w;x++){
    if(x<0||y<0||x>=W||y>=H||inTown(x,y)) continue; const c=tiles[idx(x,y)];
    if(c===T.GRASS||c===T.ASH||c===T.MARSH||c===T.FLOWER) tiles[idx(x,y)]=T.TALL;
  }
  // extra scatter, avoiding roads/towns/water/temples/tall
  for(let i=0;i<H*W;i++){ const x=i%W,y=(i/W)|0; const c=tiles[idx(x,y)];
    if(c!==T.GRASS&&c!==T.ASH&&c!==T.MARSH) continue; const r=rnd();
    if(r<0.018) tiles[idx(x,y)]=T.TREE; else if(r<0.024) tiles[idx(x,y)]=T.ROCK; else if(r<0.028) tiles[idx(x,y)]=T.BERRY;
  }
  // buildings per town (collision rects + draw info)
  const buildings=[];
  const houseSlots=[[-8,-5],[-4,-6],[5,-6],[9,-4],[-9,1],[9,2],[-6,5],[6,5],[3,-7]];
  for(const t of TOWNS){
    houseSlots.forEach(([dx,dy],i)=>{
      if(t.id==='sanctum') return;
      if((i+t.x)%3===0) return; // varied towns, some slots empty (yards)
      const bw = (i%2?4:3), bh=3;
      buildings.push({x:t.x+dx,y:t.y+dy,w:bw,h:bh,town:t.id,kind:i===0?'shop':(i===1?'home':'house'),style:(t.x+i)%4});
    });
  }
  // Mira's garden house + lab, very obvious in Luma
  buildings.push({x:11,y:90,w:4,h:3,town:'luma',kind:'lab',style:1});
  buildings.push({x:23,y:90,w:4,h:3,town:'luma',kind:'mira',style:2});
  // temples
  for(const k in TEMPLE_SITES){ const s=TEMPLE_SITES[k]; buildings.push({x:s.x-3,y:s.y-2,w:6,h:4,town:'temple:'+k,kind:k==='final'?'sanctum':'temple',style:k}); }
  // signs at key junctions
  const signs=[];
  const signDefs=[[18,90,'Luma Village — Elder Mira’s garden. South road: Bellybrook. North road: Brambleford & Cinderwatch.'],
    [37,58,'Brambleford. Temple of Diligence, north, through the leaves.'],
    [97,60,'Gildhaven markets. Temple of Generosity just north. Mind your purse!'],
    [124,58,'Mirrorlake Town. The lake gives up Bubblet & Gildminnow at dusk.'],
    [143,17,'Silkpetal. Temple of Purity west of town.'],
    [137,93,'Bellybrook farms. Temple of Temperance to the south.'],
    [85,15,'Regalia Heights, capital of Avelia. The Sanctum bridge is north — Wardens only, please.'],
    [21,15,'Cinderwatch. Temple of Patience east, past the ash.'],
    [86,9,'THE MIRROR SANCTUM. Seven Confession Shards light the way.']];
  for(const [x,y,text] of signDefs) signs.push({x,y,text});
  // spawn pools per biome: sampled walkable tiles
  const spawns={}; BIOMES.forEach(b=>spawns[b]=[]);
  const walkLocal=(x,y)=>{ const c=tiles[idx(x,y)]; return c===T.GRASS||c===T.TALL||c===T.PATH||c===T.TOWN||c===T.ASH||c===T.MARSH||c===T.FLOWER||c===T.SAND||c===T.SNOW; };
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){ if(!walkLocal(x,y)) continue; const b=biomeAt(x,y); if(spawns[b]&&spawns[b].length<4000&&(x*7+y*13)%3===0) spawns[b].push([x,y]); }
  const buildingSet=new Set(); buildings.forEach(b=>{ for(let y=b.y;y<b.y+b.h;y++)for(let x=b.x;x<b.x+b.w;x++) buildingSet.add(y*W+x); });
  const isSolid=(x,y)=>{
    if(x<0||y<0||x>=W||y>=H) return true;
    if(buildingSet.has(y*W+x)) return true;
    const c=tiles[idx(x,y)];
    return c===T.WATER||c===T.TREE||c===T.ROCK;
  };
  return {W,H,tiles,buildings,buildingSet,signs,spawns,TOWNS,TEMPLE_SITES,isSolid,idx,
    tileAt:(x,y)=>(x<0||y<0||x>=W||y>=H)?T.WATER:tiles[idx(x,y)],
    walkable:(x,y)=>!isSolid(x,y)};
}
