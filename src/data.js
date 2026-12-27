// SINOSTERS — pure game data. No DOM here so it can be unit-tested in Node.
export const TYPES = ['Wrath','Envy','Sloth','Pride','Greed','Lust','Gluttony','Pure'];
// Each Sin beats the next in the confession cycle. Pure (Virtue) cuts through Sins.
export const BEATS = { Wrath:'Greed', Greed:'Pride', Pride:'Lust', Lust:'Gluttony', Gluttony:'Sloth', Sloth:'Envy', Envy:'Wrath' };
export function typeMult(atkType, defType){
  if(!defType) return 1;
  if(atkType==='Pure' && defType!=='Pure') return 1.3;
  if(defType==='Pure' && atkType!=='Pure') return 0.8;
  if(BEATS[atkType]===defType) return 1.6;
  if(BEATS[defType]===atkType) return 0.6;
  // gentle thematic edges
  const soft = { Wrath:['Sloth'], Sloth:['Gluttony'], Gluttony:['Greed'], Greed:['Envy'], Envy:['Pride'], Pride:['Wrath'], Lust:['Sloth'] };
  if((soft[atkType]||[]).includes(defType)) return 1.25;
  return 1;
}
// Moves: pow 0 = status. kind: 'heal' | 'drain'
export const MOVES = {
  // neutral
  QuickJab:{n:'Quick Jab',ty:'Pure',pow:40,acc:100,pp:30,d:'A snappy first strike.'},
  Tackle:{n:'Tackle',ty:'Pure',pow:45,acc:100,pp:35,d:'Charge boldly.'},
  SwiftDash:{n:'Swift Dash',ty:'Pure',pow:60,acc:95,pp:20,d:'A blur of motion.'},
  // Wrath
  Scratch:{n:'Scratch',ty:'Wrath',pow:45,acc:100,pp:35,d:'Hot claws rake.'},
  EmberBite:{n:'Ember Bite',ty:'Wrath',pow:60,acc:95,pp:25,d:'A bite that smoulders.'},
  FlameRush:{n:'Flame Rush',ty:'Wrath',pow:75,acc:90,pp:15,d:'Charge wreathed in fire.'},
  MagmaMaw:{n:'Magma Maw',ty:'Wrath',pow:95,acc:85,pp:10,d:'The earth itself bites back.'},
  InfernoCrown:{n:'Inferno Crown',ty:'Wrath',pow:120,acc:80,pp:5,d:'A corona of wrathful flame.'},
  // Envy
  SplashLash:{n:'Splash Lash',ty:'Envy',pow:45,acc:100,pp:35,d:'A whip of cold water.'},
  MirrorFang:{n:'Mirror Fang',ty:'Envy',pow:65,acc:95,pp:25,d:'Bites with a borrowed face.'},
  Drowncut:{n:'Drowncut',ty:'Envy',pow:80,acc:90,pp:15,d:'A blade of deep water.'},
  ReflectTide:{n:'Reflected Tide',ty:'Envy',pow:100,acc:85,pp:10,d:'Your own strength, returned colder.'},
  // Sloth
  RootSmack:{n:'Root Smack',ty:'Sloth',pow:45,acc:100,pp:35,d:'Slow. Ancient. Final.'},
  BrambleCrush:{n:'Bramble Crush',ty:'Sloth',pow:70,acc:90,pp:20,d:'Thorns that never hurry.'},
  MossGuard:{n:'Moss Guard',ty:'Sloth',pow:0,acc:100,pp:15,d:'Restore HP in a mossy crescendo.',kind:'heal'},
  AncientRoot:{n:'Ancient Root',ty:'Sloth',pow:100,acc:85,pp:10,d:'The forest stands up.'},
  // Pride
  RegalPeck:{n:'Regal Peck',ty:'Pride',pow:45,acc:100,pp:35,d:'Polite. Devastating.'},
  SolarStrut:{n:'Solar Strut',ty:'Pride',pow:65,acc:95,pp:25,d:'Blinded by the display.'},
  LightLance:{n:'Light Lance',ty:'Pride',pow:85,acc:90,pp:15,d:'A spear of noon.'},
  Dawnbreaker:{n:'Dawnbreaker',ty:'Pride',pow:115,acc:85,pp:5,d:'The sunrise, weaponised.'},
  // Greed
  CoinToss:{n:'Coin Toss',ty:'Greed',pow:45,acc:100,pp:35,d:'Heads you lose.'},
  StoneSlam:{n:'Stone Slam',ty:'Greed',pow:65,acc:95,pp:25,d:'Rich dirt, thrown hard.'},
  GildedBite:{n:'Gilded Bite',ty:'Greed',pow:80,acc:90,pp:15,d:'Teeth like vault keys.'},
  MidasTouch:{n:'Midas Touch',ty:'Greed',pow:105,acc:80,pp:5,d:'Everything turns to gold. Including regrets.'},
  // Lust
  SweetSong:{n:'Sweet Song',ty:'Lust',pow:50,acc:95,pp:30,d:'It is very hard to be angry now.'},
  PetalStorm:{n:'Petal Storm',ty:'Lust',pow:75,acc:90,pp:15,d:'A hurricane, but make it pretty.'},
  PoisonKiss:{n:'Poison Kiss',ty:'Lust',pow:70,acc:95,pp:20,d:'Sweet, then sharp. Heals the kisser.',kind:'drain'},
  SirensWaltz:{n:'Siren’s Waltz',ty:'Lust',pow:105,acc:85,pp:10,d:'Dance until you forget why you fought.'},
  // Gluttony
  BerrySlam:{n:'Berry Slam',ty:'Gluttony',pow:45,acc:100,pp:35,d:'Dessert, served at speed.'},
  Chomp:{n:'Chomp',ty:'Gluttony',pow:65,acc:95,pp:25,d:'No chewing required.'},
  BellyFlop:{n:'Belly Flop',ty:'Gluttony',pow:85,acc:90,pp:15,d:'Several tonnes of enthusiasm.'},
  SwallowWhole:{n:'Swallow Whole',ty:'Gluttony',pow:110,acc:80,pp:5,d:'Do not think about it.'},
  // Pure
  PureLight:{n:'Pure Light',ty:'Pure',pow:60,acc:95,pp:25,d:'The light before the Mirror broke.'},
  Confess:{n:'Confess',ty:'Pure',pow:0,acc:100,pp:10,d:'Say it out loud. Restore HP.',kind:'heal'},
  MirrorBreak:{n:'Mirror Break',ty:'Pure',pow:95,acc:90,pp:10,d:'Seven years of luck, spent at once.'},
  Absolution:{n:'Absolution',ty:'Pure',pow:130,acc:85,pp:5,d:'The hardest move in the world: forgive.'},
};
// moves learned by type, in order (level gates applied in code)
export const TYPE_MOVES = {
  Wrath:['Scratch','EmberBite','FlameRush','MagmaMaw','InfernoCrown'],
  Envy:['SplashLash','MirrorFang','Drowncut','ReflectTide','MirrorBreak'],
  Sloth:['RootSmack','BrambleCrush','MossGuard','AncientRoot','Confess'],
  Pride:['RegalPeck','SolarStrut','LightLance','Dawnbreaker','PureLight'],
  Greed:['CoinToss','StoneSlam','GildedBite','MidasTouch','StoneSlam'],
  Lust:['SweetSong','PetalStorm','PoisonKiss','SirensWaltz','SweetSong'],
  Gluttony:['BerrySlam','Chomp','BellyFlop','SwallowWhole','BerrySlam'],
  Pure:['PureLight','Confess','MirrorBreak','Absolution','QuickJab'],
};
// [name, shapeFamily, type, type2, palette[body,light,accent,dark], zones, rarity(0 common..4 mythic), evoName, evoLevel, baseStats[hp,atk,def,spd], feature, dexText]
const S = (n,fam,ty,ty2,pal,zones,rar,evo,el,bs,feat,dex)=>({n,fam,ty,ty2:ty2||null,pal,zones,rar,evo:evo||null,el:el||0,bs,feat:feat||'',dex});
export const SPECIES = [
  // 001-009 the Confession-born starters
  S('Embit','cub','Wrath',null,['#e0653a','#ffd9a8','#ffb347','#7a2d16'],['starter'],0,'Cindermaw',16,[48,55,45,52],'flame','Born of a confession, an ember cub that would rather warm a hearth than start a fire.'),
  S('Cindermaw','cub','Wrath','Pride',['#d64f2e','#ffc98a','#ffe066','#6e2413'],['ash','meadow'],0,'Pyrogore',34,[62,72,58,64],'flame','Its mane smoulders when it is embarrassed. It is embarrassed often.'),
  S('Pyrogore','cub','Wrath','Pride',['#b83a24','#ffb27a','#ffd23e','#521a0e'],['ash','highlands'],1,null,0,[85,105,80,82],'horns','A walking banked fire. Villagers leave it their coldest winters.'),
  S('Vellip','serpent','Envy',null,['#3aa6b9','#bdf3ff','#7fe0d4','#175e6e'],['starter'],0,'Marluna',16,[50,48,50,60],'mirror','A mirror sprite. It practises being a face until someone gives it one.'),
  S('Marluna','serpent','Envy','Lust',['#2b8fb0','#c9f7ff','#f7a8d8','#144b63'],['lake','river'],0,'Severaith',34,[64,66,62,78],'mirror','Its scales show anyone their own reflection — politely.'),
  S('Severaith','serpent','Envy','Pure',['#1f7ea8','#d8faff','#ffdf6b','#0d3d56'],['lake','mirror'],2,null,0,[78,92,86,100],'mirror','The river serpent that carries the news of whoever looks into it.'),
  S('Mosspip','turtle','Sloth',null,['#69a84f','#cdeed0','#ffb7d5','#2c5a2e'],['starter'],0,'Terraglum',16,[58,44,62,38],'sprout','A tortoise that grows a flower when it feels safe. It feels safe now.'),
  S('Terraglum','turtle','Sloth','Gluttony',['#578f43','#d8f2c8','#ffcf6b','#234d24'],['forest','meadow'],0,'Gaialord',34,[78,62,88,44],'sprout','Birds nest in its shell. It has decided this is fine.'),
  S('Gaialord','turtle','Sloth','Pure',['#46763a','#e2f7cf','#9be15d','#1b3d1e'],['forest','grove'],2,null,0,[105,84,118,52],'sprout','A mountain that learned to walk slowly, on purpose, forever.'),
  // Pride lines
  S('Plumerill','bird','Pride',null,['#f2c14e','#fff3c4','#ff8fb2','#8a6214'],['meadow','flower'],0,'Dandywing',16,[44,50,44,62],'plume','A chick obsessed with its first feather. It shows it to everyone.'),
  S('Dandywing','bird','Pride','Lust',['#e8a83e','#ffe9b0','#ff7fa5','#7a5310'],['flower','meadow'],0,'Peacrown',34,[58,68,58,84],'plume','Its tail has eleven eyes today. Yesterday it had nine. It is showing off.'),
  S('Peacrown','bird','Pride','Pure',['#d98a2b','#fff0c0','#7fe0d4','#6e430c'],['highlands','flower'],2,null,0,[72,92,74,104],'plume','The fan of its tail is said to contain a sky no one has named.'),
  S('Prowdlet','cub','Pride',null,['#e8b64c','#ffe9b8','#c45b2d','#7a4d12'],['meadow','highlands'],0,'Manefierce',16,[52,58,50,50],'mane','A lion cub rehearsing its roar at mirrors, windows, and puddles.'),
  S('Manefierce','cub','Pride','Greed',['#dd9c33','#ffdf94','#b03a1f','#6d430f'],['highlands','gold'],0,'Regalum',34,[68,82,70,66],'mane','Its mane is combed by lesser birds who hope to be noticed.'),
  S('Regalum','cub','Pride','Greed',['#c98a26','#ffe9a8','#ffd23e','#5c3a0a'],['highlands','mirror'],3,null,0,[88,108,92,84],'mane','The Gilded Pride made flesh — and, given time, kindness.'),
  // Greed lines
  S('Niblet','mouse','Greed',null,['#b8a24a','#f5e6a8','#e0653a','#5e4d1c'],['gold','meadow'],0,'Coinwhisker',16,[42,48,44,66],'coins','Steals buttons, then pays for them with acorns. A fair trader.'),
  S('Coinwhisker','mouse','Greed','Pride',['#a98f38','#f2dd96','#ff9f43','#4d3f16'],['gold','forest'],0,'Auricrat',34,[56,66,58,88],'coins','Its whiskers jingle. Purses open by themselves nearby.'),
  S('Auricrat','mouse','Greed','Pride',['#977c28','#ecd27e','#ffb347','#3c3010'],['gold','mirror'],2,null,0,[74,90,76,112],'coins','A vault with whiskers. It knows the price of everything and the value of lunch.'),
  S('Glintwing','bird','Greed',null,['#4a6fd8','#cfe0ff','#ffd23e','#1c2f66'],['gold','forest'],0,'Shardplume',16,[46,54,48,64],'shiny','A magpie collecting bright things to say: look what the world hid.'),
  S('Shardplume','bird','Greed','Envy',['#3a5fc0','#dce8ff','#ffe066','#16275c'],['gold','lake'],0,'Miserpie',34,[60,72,62,82],'shiny','Its nest is a museum. Admission is one shiny thing.'),
  S('Miserpie','bird','Greed','Envy',['#2f4fa8','#e6efff','#ffd23e','#101f4d'],['gold','highlands'],2,null,0,[76,96,80,100],'shiny','Hoards reflections now. Even the hoard is learning generosity.'),
  S('Pebblecrab','crab','Greed',null,['#c98a5a','#ffe3c2','#8a6d4a','#66441f'],['river','lake'],0,'Gildclaw',16,[52,52,64,40],'rock','A crab carrying one perfect pebble. It is not the pebble. It is the carrying.'),
  S('Gildclaw','crab','Greed','Sloth',['#b87a45','#ffdbb0','#d8b25a','#52361a'],['lake','river'],0,'Kingkarb',34,[66,70,90,48],'rock','One claw is gold. It does not know how that happened either.'),
  S('Kingkarb','crab','Greed','Sloth',['#a56835','#ffd9a0','#f2c14e','#402a12'],['mirror','lake'],2,null,0,[84,94,118,52],'rock','King of the tide line. His treasury is the whole shore, and he shares it.'),
  // Envy lines
  S('Peepmir','imp','Envy',null,['#59b8a8','#d8fff4','#ffd23e','#1d5c52'],['lake','marsh'],0,'Mireflect',16,[46,52,46,60],'mirror','A frog-imp that repeats your last word. Then apologises. Then repeats the apology.'),
  S('Mireflect','imp','Envy','Lust',['#3fa08f','#c8f7ea','#f7a8d8','#16473e'],['marsh','lake'],0,'Evowraith',34,[60,70,60,80],'mirror','Wears the reflection of whoever it likes most. It is working on its own.'),
  S('Evowraith','imp','Envy','Pure',['#2f8a78','#d8fff4','#cfe8ff','#0f3a33'],['lake','mirror'],2,null,0,[74,92,78,102],'mirror','The echo that learned to answer in its own voice.'),
  S('Fauxpup','cub','Envy',null,['#7fb069','#eaf7dc','#7aa5ff','#35521f'],['forest','meadow'],0,'Mimicone',16,[48,56,48,58],'ears','A mimic pup. It has your face stored under its tongue, just in case.'),
  S('Mimicone','cub','Envy','Lust',['#6d9e57','#e2f2cc','#9db8ff','#2c461a'],['forest','marsh'],0,'Doppelvul',34,[62,74,62,78],'ears','Halfway between a fox and a rumour.'),
  S('Doppelvul','cub','Envy','Pure',['#5c8a48','#dcf0c2','#bcd2ff','#233d15'],['forest','mirror'],3,null,0,[80,100,80,100],'ears','Your Reflection, grown kind. It returns faces with interest.'),
  S('Echoleaf','bird','Envy',null,['#4a8f7a','#d2f2e2','#a8e06e','#1d4536'],['forest','grove'],0,'Mirrochi',16,[42,50,44,70],'leafwing','A bat-bird that echolocates in colour. The forest is very bright to it.'),
  S('Mirrochi','bird','Envy','Sloth',['#3a7a68','#c4ecd8','#c6f06e','#16382c'],['grove','forest'],0,'Shadomiri',34,[56,64,56,90],'leafwing','Its wings are mirrors. It navigates by everyone else’s opinions.'),
  S('Shadomiri','bird','Envy','Sloth',['#2c6656','#d8f7e8','#d8ff7e','#0f2c22'],['grove','mirror'],2,null,0,[70,84,72,114],'leafwing','A shadow that decided to be a window instead.'),
  // Lust lines
  S('Roseling','imp','Lust',null,['#e87fa5','#ffd9e8','#7ac74f','#8a3555'],['flower','meadow'],0,'Petalmuse',16,[44,50,50,54],'flower','A flower imp utterly convinced the whole world is a dance.'),
  S('Petalmuse','moth','Lust','Envy',['#d96a95','#ffc4dc','#b48ce8','#7a2d4d'],['flower','grove'],0,'Amaranthe',34,[58,68,64,76],'flower','Her song makes strangers put down their grudges to listen.'),
  S('Amaranthe','moth','Lust','Pure',['#c85585','#ffb8d4','#d8b4fe','#662442'],['flower','mirror'],3,null,0,[76,90,82,98],'flower','The First Muse: beauty that finally learned to listen back.'),
  S('Kisscale','serpent','Lust',null,['#c46aa8','#f7c8e8','#ffd23e','#6e2d5c'],['flower','marsh'],0,'Velvetongue',16,[46,54,52,56],'flower','A tiny serpent with a compliment for every occasion, including combat.'),
  S('Velvetongue','serpent','Lust','Gluttony',['#b3559d','#f2b8e0','#ffdf6b','#5c244d'],['marsh','flower'],0,'Lurethys',34,[62,72,66,74],'flower','Its tongue tastes the air for loneliness. It moves toward it.'),
  S('Lurethys','serpent','Lust','Gluttony',['#a1448c','#edb0da','#ffe89a','#4a1c3d'],['marsh','grove'],2,null,0,[80,94,84,92],'flower','A serpent of velvet evenings. Purity was never the point; honesty was.'),
  // Gluttony lines
  S('Munchimp','imp','Gluttony',null,['#b07a4a','#f2d8b8','#e0653a','#66401f'],['marsh','forest'],0,'Gulpape',16,[52,56,52,56],'belly','An ape-imp whose favourite word is a fruit it has not met yet.'),
  S('Gulpape','imp','Gluttony','Sloth',['#9e6a3c','#ecd0a8','#ff9f43','#52361a'],['marsh','meadow'],0,'Gormanda',34,[70,78,72,62],'belly','Has eaten three bridges, two festivals, and one entire harvest moon.'),
  S('Gormanda','bear','Gluttony','Sloth',['#8c5a30','#e8c494','#ffb347','#402812'],['marsh','grove'],2,null,0,[98,100,88,58],'belly','The Everhungry, learning the word “enough” — slowly, deliciously.'),
  S('Honeycub','bear','Gluttony',null,['#c98a4a','#f7dcb0','#ffd23e','#6e4a1f'],['forest','meadow'],0,'Grizzmunch',16,[56,58,60,42],'belly','A bear cub powered entirely by snacks and optimism.'),
  S('Grizzmunch','bear','Gluttony','Wrath',['#b87a38','#f2d09a','#ff8c42','#5c3d18'],['forest','ash'],0,'Gobblemaw',34,[76,84,82,50],'belly','Its growl sounds like a stomach. The stomach sounds back.'),
  S('Gobblemaw','bear','Gluttony','Wrath',['#a5682c','#eac488','#ffa03e','#472f12'],['marsh','ash'],2,null,0,[102,108,102,56],'belly','A bear the size of weather. Still asks before taking seconds.'),
  // Sloth lines
  S('Drowsnail','snail','Sloth',null,['#8fbf6a','#e2f2c8','#f7a8d8','#4a6e33'],['forest','marsh'],0,'Somneril',16,[50,44,66,34],'shell','Moves at the speed of good decisions. Leaves flowers behind it.'),
  S('Somneril','snail','Sloth','Envy',['#7aa857','#d8ecc0','#f78fc4','#3d5c2a'],['marsh','grove'],0,'Torporus',34,[68,58,90,40],'shell','Its shell is a library. Nothing has ever been overdue.'),
  S('Torporus','turtle','Sloth','Pure',['#648e49','#cfe8bc','#f7a8d8','#2f4d22'],['grove','forest'],2,null,0,[96,80,124,44],'shell','Grandfather Moss. Forests retire into him.'),
  S('Yawnowl','bird','Sloth',null,['#8a7ab8','#e2dcf7','#ffd23e','#453a6e'],['forest','ash'],0,'Snoozefeather',16,[46,52,48,58],'tuft','An owl that hunts exclusively in its dreams, which are excellent.'),
  S('Snoozefeather','bird','Sloth','Envy',['#7a68a8','#d8cff2','#ffe066','#382e5c'],['forest','highlands'],0,'Somnumbis',34,[62,66,64,76],'tuft','Feathers softer than silence. Even battles get sleepy around it.'),
  S('Somnumbis','bird','Sloth','Pure',['#68579c','#cfc4ec','#ffdf6b','#2c234d'],['highlands','grove'],2,null,0,[80,86,84,96],'tuft','It dreams the valley awake, gently, every morning.'),
  // Wrath lines
  S('Sparkit','imp','Wrath',null,['#e08a3a','#ffdfae','#ffd23e','#7a4712'],['ash','meadow'],0,'Voltiling',16,[44,54,44,64],'horn','A spark imp that apologises to everything it has ever startled.'),
  S('Voltiling','imp','Wrath','Pride',['#d47828','#ffd894','#ffe066','#663c0e'],['ash','highlands'],0,'Krakimp',34,[58,72,56,86],'horn','Crackles when it laughs. Which is when it is winning.'),
  S('Krakimp','imp','Wrath','Pride',['#c4681e','#ffc978','#fff06b','#522f0a'],['ash','mirror'],2,null,0,[74,96,72,108],'horn','A small thunderclap with excellent manners.'),
  S('Emberpig','cub','Wrath',null,['#d88a6a','#ffd9c4','#8a5a3a','#7a3d22'],['ash','marsh'],0,'Cinderboar',16,[56,60,54,46],'tusk','A piglet of banked coals. Snorts sparks when delighted.'),
  S('Cinderboar','cub','Wrath','Greed',['#c47658','#ffcdb2','#7a4a2a','#66331d'],['ash','gold'],0,'Furnhog',34,[72,82,74,54],'tusk','Its tusks carry miniature furnaces. It uses them for toast.'),
  S('Furnhog','cub','Wrath','Greed',['#ac6248','#ffc09a','#6e3e22','#522812'],['ash','mirror'],2,null,0,[92,104,96,60],'tusk','Ashmother’s nephew. A stove the size of a house, with a kind heart.'),
  // single-stage commons (058-066)
  S('Bubblet','fish','Envy',null,['#5ab8d8','#d8f4ff','#f7a8d8','#1d5c78'],['lake','river'],1,null,0,[52,52,48,62],'bubbles','A fish that blows bubbles shaped like whatever it was thinking.'),
  S('Cobblepup','cub','Greed',null,['#9a8a7a','#e2d8c8','#d8b25a','#4a3f33'],['gold','ash'],1,null,0,[58,56,72,44],'rock','A puppy made of pocket-stones. It collects itself, daily.'),
  S('Zephyrim','imp','Pride',null,['#b8d8f7','#ffffff','#ffd23e','#5a7aa8'],['highlands','flower'],1,null,0,[46,50,48,88],'leafwing','A wind imp that delivers compliments by gust.'),
  S('Shroomble','imp','Sloth',null,['#d8c8a8','#fff4dc','#e0653a','#7a6a4a'],['forest','grove'],1,null,0,[56,50,68,40],'flower','A walking mushroom ring. Fairies hold meetings on its cap.'),
  S('Embernewt','serpent','Wrath',null,['#e07a4a','#ffd9ae','#ffdf6b','#7a3d1c'],['ash','marsh'],1,null,0,[54,60,54,58],'flame','A newt that glows when it is sorry. It glows a lot.'),
  S('Gildminnow','fish','Greed',null,['#d8a83a','#ffe9a8','#fff06b','#7a5c14'],['river','lake'],1,null,0,[48,54,46,74],'coins','A river fish the colour of a sunset coin. Fishers throw it back, rich in luck.'),
  S('Velvetmoth','moth','Lust',null,['#b48ce8','#ecd9ff','#f7a8d8','#5c3a8a'],['flower','forest'],1,null,0,[50,56,54,72],'flower','A moth that powder-dusted the whole meadow pink. No one minded.'),
  S('Mudskip','fish','Gluttony',null,['#a8985a','#e8dcb0','#7ac74f','#5c5028'],['marsh','lake'],1,null,0,[58,54,62,48],'belly','A fish that skips across mud to get to better mud.'),
  S('Stumpling','turtle','Sloth',null,['#8a6a48','#d8c8a8','#7ac74f','#4a3822'],['grove','forest'],1,null,0,[62,52,78,36],'sprout','A walking stump that has decided, after long thought, to walk.'),
  // mythic specials (067-072)
  S('Shardragon','serpent','Pure','Envy',['#8a7ae8','#e2dcff','#7fe0d4','#3d346e'],['mirror'],4,null,0,[95,108,95,105],'mirror','The dragon made of the Mirror’s first shard. It remembers being one face.'),
  S('Cassivane','cub','Pure','Pride',['#e8d8ff','#ffffff','#ffd23e','#6e5aa8'],['mirror'],4,null,0,[100,112,100,98],'mane','Pride in its oldest coat: the Gilded King’s own shadow, asking to be carried.'),
  S('Reflectra','serpent','Pure',null,['#f2f2ff','#ffffff','#7fe0d4','#8a8ab8'],['mirror'],4,null,0,[105,115,105,115],'mirror','Mother of Mirrors. The last secret of Avelia. She has been waiting to be met properly.'),
  S('Dawntide','bird','Pure','Wrath',['#ffb347','#fff3c4','#ff8c69','#8a4d16'],['highlands','mirror'],4,null,0,[92,110,84,118],'plume','A phoenix of first mornings. It rises wherever someone forgives.'),
  S('Ebonsaint','imp','Pure','Sloth',['#4a4558','#b8b0c8','#ffd23e','#1c1a28'],['mirror','grove'],4,null,0,[98,96,112,70],'horn','A saint made of shadow who only asks to be fed, named, and rested.'),
  S('Hollowking','cub','Pure','Pride',['#d8d8e8','#ffffff','#8a93b8','#3a3f5c'],['mirror'],4,null,0,[110,118,108,90],'mane','All seven Sins in one crowned body. It is not evil. It is tired of being hidden.'),
];
export const STARTERS = [0,3,6]; // indices into SPECIES
export const ITEMS = {
  orb:{n:'Mirror Orb',desc:'A kind cage of light. The Warden’s standard capture tool.',price:200,icon:'🔮'},
  vorb:{n:'Verdant Orb',desc:'Woven with leaf-light. Better at holding forest & marsh Sinosters.',price:600,icon:'🟢'},
  gorb:{n:'Golden Orb',desc:'Poured from temple gold. Much better for everything.',price:1500,icon:'🟡'},
  morb:{n:'Mirror Orb MK-II',desc:'A shard of the true Mirror. The best capture orb there is.',price:4000,icon:'💎'},
  berry:{n:'Sweetberry',desc:'Feed a wild Sinoster to calm it (+catch). Bought in bunches.',price:80,icon:'🫐'},
  gberry:{n:'Golden Sweetberry',desc:'A feast in one berry. Greatly calms a wild Sinoster.',price:400,icon:'✨'},
  tonic:{n:'Sun Tonic',desc:'Restores 80 HP to a Sinoster.',price:300,icon:'🧪'},
  elixir:{n:'Dawn Elixir',desc:'Fully restores a Sinoster.',price:1200,icon:'⚗️'},
  shard:{n:'Blank Shard',desc:'Sellable relic shard. Towns buy these.',price:900,icon:'◆'},
};
export const ORB_BONUS = { orb:1, vorb:1.6, gorb:2.2, morb:3.2 };
export const GENDERS = ['♂','♀'];
export function speciesByName(n){ return SPECIES.find(s=>s.n===n); }
export function speciesIndex(n){ return SPECIES.findIndex(s=>s.n===n); }
// Seven temples / guardians
export const TEMPLES = [
  {id:'sloth',   sin:'Sloth',   virtue:'Diligence',  town:'Brambleford',   guardian:'Torporus', battleName:'Grandfather Moss', lvl:14, reward:'Moss Badge', conf:'“We looked away so long the forest grew over it. We are sorry.”'},
  {id:'wrath',   sin:'Wrath',   virtue:'Patience',   town:'Cinderwatch',   guardian:'Furnhog',  battleName:'Ashmother',        lvl:24, reward:'Ember Badge', conf:'“We burned the granary rather than admit the harvest failed. We are sorry.”'},
  {id:'greed',   sin:'Greed',   virtue:'Generosity', town:'Gildhaven',     guardian:'Auricrat', battleName:'The Collector',    lvl:32, reward:'Gild Badge',  conf:'“We taxed the wells until the water was gold. We are sorry.”'},
  {id:'envy',    sin:'Envy',    virtue:'Kindness',   town:'Mirrorlake',    guardian:'Doppelvul',battleName:'Your Reflection',  lvl:40, reward:'Mirror Badge',conf:'“We rehearsed other people’s lives instead of living our own. We are sorry.”'},
  {id:'lust',    sin:'Lust',    virtue:'Purity',     town:'Silkpetal',     guardian:'Amaranthe',battleName:'The First Muse',   lvl:47, reward:'Petal Badge', conf:'“We sang over the sound of the breaking Mirror so no one would have to hear it. We are sorry.”'},
  {id:'gluttony',sin:'Gluttony',virtue:'Temperance', town:'Bellybrook',    guardian:'Gobblemaw',battleName:'The Everhungry',   lvl:54, reward:'Feast Badge', conf:'“We feasted through the famine and called it politeness. We are sorry.”'},
  {id:'pride',   sin:'Pride',   virtue:'Humility',   town:'Regalia Heights',guardian:'Regalum',battleName:'The Gilded King',  lvl:62, reward:'Crown Badge', conf:'“One man wished the Virtues would obey him. A country let him. We are sorry.”'},
];
export const DIALOG_INTRO = [
  ['Elder Mira','Two hundred and thirteen years ago, a king broke the Mirror of Souls and wished the Seven Virtues would obey only him.'],
  ['Elder Mira','They curdled instead. Every hidden feeling in Avelia took a body — and those bodies are the Sinosters.'],
  ['Elder Mira','They are not evil, child. A monster is just a feeling nobody ever sat with.'],
  ['Elder Mira','These three eggs hatched in soil that was cried on and apologised to. They are the only Sinosters born of a confession.'],
  ['Elder Mira','Choose one. It will ride on your shoulder, and follow you to the end of the world.'],
  ['Elder Mira','Then go to the seven Sin Temples. Listen. Offer a berry. Throw true. And say the sentence the whole continent forgot:'],
  ['','“We’re sorry. You can come home now.”'],
];
