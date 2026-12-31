import { RELICS } from './content/puzzles'
import type { RelicState } from './game/rules'

// Stand-in art: draws relics and the creatures inside them as SVG strings, coloured by the relic's finish.
export const FINISHES = {
  bronze:   {name:'Bronze',    b:'#b8733a',l:'#edb878',d:'#6a3a1a',a:'#2f8a78'},
  jade:     {name:'Jade',      b:'#45a075',l:'#b0e6c6',d:'#1d5842',a:'#f0c95c'},
  obsidian: {name:'Obsidian',  b:'#433d5e',l:'#8d84b8',d:'#191529',a:'#ea5b48'},
  porcelain:{name:'Porcelain', b:'#f0f1f4',l:'#ffffff',d:'#5f80c0',a:'#2447b8'},
  meteorite:{name:'Meteorite', b:'#7f8694',l:'#ccd1db',d:'#424855',a:'#f28a35'},
  aurora:   {name:'Aurora',    b:'#7a5cd2',l:'#92f0d2',d:'#37287f',a:'#ff8cc3'},
};
export type Finish = keyof typeof FINISHES

interface Colours { b: string; l: string; d: string; a: string }
type Eye = (x: number, y: number, r?: number) => string

const STONE={b:'#b3a896',l:'#dcd4c4',d:'#776e5f',a:'#958b7a'}, K='#1d1a2b';
const el=(x:number,y:number,a:number,b:number,f:string)=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}"/>`;
const p=(d:string,f:string)=>`<path d="${d}" fill="${f}"/>`;
const line=(d:string,c:string,w=3)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const box=(x:number,y:number,w:number,h:number,f:string,r=3)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`;

// Relics stand on y = 150 in a 160-wide scene. c = finish colours.
const RELIC: Record<string,(c:Colours)=>string>={
  window:c=>box(8,68,144,52,'#fff6df',2)+line('M22 84h20M22 96h14M22 106h20M122 84h20M126 96h14M120 106h20',c.d,3)+el(10,94,8,29,c.b)+el(150,94,8,29,c.b)+el(10,94,3,20,c.d)+el(150,94,3,20,c.d)+`<rect x="40" y="38" width="80" height="106" rx="5" fill="${c.l}" stroke="${c.b}" stroke-width="13"/><rect x="47" y="45" width="66" height="92" rx="2" fill="none" stroke="${c.d}" stroke-width="3"/>`+[[40,38],[120,38],[40,144],[120,144]].map(([x,y])=>el(x,y,8,8,c.a)).join(''),
  cache:c=>box(24,32,112,118,c.d,5)+box(18,24,124,14,c.b)+box(32,46,96,40,c.l,2)+box(32,94,96,48,c.l,2)+box(14,84,132,12,c.b)+box(14,94,132,3,c.d,0)+([[40,60,c.a],[60,54,c.b],[104,57,c.a]] as const).map(([x,y,f])=>box(x,y,16,84-y,f,4)+box(x+2,y-4,12,5,c.d,1)).join('')+box(18,144,124,8,c.b),
  stack:c=>[[142,58],[116,50],[92,42],[70,34]].map(([y,w],i)=>p(`M${80-w} ${y-22}H${80+w}Q${80+w-8} ${y+6} ${80+w*.45} ${y+8}H${80-w*.45}Q${80-w+8} ${y+6} ${80-w} ${y-22}Z`,i%2?c.l:c.b)+el(80,y-22,w,5,c.d)+line(`M${80-w+8} ${y-10}Q80 ${y} ${80+w-8} ${y-10}`,c.a,3)).join(''),
  queue:c=>box(38,46,84,96,c.b,2)+box(100,46,22,96,c.d,2)+p('M32 50Q34 20 80 18Q126 20 128 50Z',c.l)+box(28,46,104,9,c.d)+box(52,64,46,8,K,4)+p('M56 68L92 68L88 54L60 54Z','#fff6df')+box(30,138,100,13,c.d)+el(75,34,8,7,c.a),
  halve:c=>p('M14 78H146Q140 146 80 148Q20 146 14 78Z',c.l)+p('M22 78H138Q130 134 80 136Q30 134 22 78Z',c.b)+box(70,40,20,40,c.d)+box(44,26,72,18,c.a,9)+box(50,30,60,5,c.l,2)+line('M4 146H64',"#d9b36c",8)+line('M96 146H156',"#d9b36c",8)+line('M14 143l5 6M30 143l5 6M46 143l5 6M106 143l5 6M122 143l5 6M138 143l5 6','#94702f',2),
  once:c=>box(68,20,24,46,c.d,8)+el(80,22,20,14,c.b)+el(75,18,9,5,c.l)+box(50,56,60,13,c.a)+el(80,108,54,43,c.d)+el(80,104,54,43,c.b)+`<ellipse cx="80" cy="104" rx="44" ry="34" fill="${c.l}" stroke="${c.d}" stroke-width="3" stroke-dasharray="3 6"/>`,
  ripple:c=>line('M18 62Q8 88 18 114M142 62Q152 88 142 114',c.a,4)+line('M6 50Q-6 88 6 126M154 50Q166 88 154 126',c.a,3)+line('M68 22a12 10 0 1 1 24 0',c.d,7)+p('M80 24C112 26 108 80 120 108Q124 122 136 130H24Q36 122 40 108C52 80 48 26 80 24Z',c.b)+p('M80 24C112 26 108 80 120 108Q124 122 136 130H104Q100 60 80 24Z',c.d)+box(20,126,120,10,c.l,5)+el(80,142,12,9,c.a),
  shard:c=>([[10,44,c.l,0],[58,36,c.b,1],[106,44,c.l,2]] as const).map(([x,y,f,i])=>p(`M${x} ${y}L${x+44} ${y+(i==1?0:i?8:-8)}V${y+(i==1?104:i?106:98)}L${x} ${y+106}Z`,f)).join('')+line('M16 78Q30 66 48 82T50 120M64 60Q90 76 92 100M112 74Q128 90 144 78M116 124Q130 108 146 120',c.d,3)+el(28,102,6,6,c.a)+el(80,52,6,6,c.a)+el(130,104,6,6,c.a)+line('M58 36V142M102 36V142',K,2),
  heap:c=>el(80,48,18,17,c.a)+el(50,62,15,14,c.d)+el(110,62,15,14,c.d)+p('M18 58L44 88L56 54L80 86L104 54L116 88L142 58L132 146H28Z',c.b)+p('M116 88L142 58L132 146H108Z',c.d)+[[18,56],[56,52],[104,52],[142,56]].map(([x,y])=>el(x,y,6,6,c.l)).join('')+box(24,132,112,18,c.l)+[44,68,92,116].map(x=>el(x,141,5,5,c.a)).join(''),
  bucket:c=>p('M42 34H118Q118 72 90 90Q118 108 118 142H42Q42 108 70 90Q42 72 42 34Z','#fff3e2')+p('M52 58H108Q102 74 80 87Q58 74 52 58Z','#e9b04a')+p('M50 142Q56 116 80 112Q104 116 110 142Z','#e9b04a')+line('M80 88V114','#e9b04a',3)+box(28,20,104,16,c.b)+box(28,138,104,14,c.b)+box(28,31,104,5,c.d,0)+box(32,34,9,106,c.d)+box(119,34,9,106,c.d)+el(80,28,8,5,c.a),
  prefix:c=>box(46,26,68,124,c.b,8)+box(96,26,18,124,c.d,8)+box(40,14,80,18,c.l,8)+el(80,23,9,6,c.a)+[44,60,76,92,108,124,140].map((y,i)=>line(`M48 ${y}h${i%3?16:30}`,i%3?c.d:c.a,4)).join(''),
  fanout:c=>box(16,26,12,124,c.b)+box(132,26,12,124,c.d)+box(8,18,144,15,c.b,6)+box(8,128,144,15,c.d,6)+[36,47,58,69,80,91,102,113,124].map((x,i)=>line(`M80 24L${x} 134`,i%2?c.a:c.l,3)).join('')+el(80,27,10,8,c.a),
};

// Creatures live in a 100 x 100 box with their feet near y = 96. e = eye drawing.
const CREATURE: Record<string,(c:Colours,e:Eye)=>string>={
  window:(c,e)=>line('M10 90C22 90 20 34 46 34S68 88 80 82',c.b,20)+line('M14 86C24 82 24 32 45 29',c.l,5)+line('M31 50l10 5M46 26v10M61 49l-10 6',c.d,3)+el(80,72,16,15,c.b)+line('M74 58Q70 48 64 47M85 58Q86 47 93 46',c.d,3)+e(76,69)+e(89,69)+line('M79 79q4 3 8 0',c.d,2),
  cache:(c,e)=>el(50,72,31,26,c.b)+el(50,80,19,17,c.l)+el(29,25,10,11,c.b)+el(71,25,10,11,c.b)+el(29,26,5,6,c.a)+el(71,26,5,6,c.a)+el(50,44,30,24,c.b)+el(25,54,17,14,c.l)+el(75,54,17,14,c.l)+e(39,39)+e(61,39)+p('M46 47h8l-4 5Z',c.d)+el(36,78,6,5,c.d)+el(64,78,6,5,c.d)+p('M42 82q8-16 16 0q-8 8-16 0Z',c.a)+el(36,95,10,4,c.d)+el(64,95,10,4,c.d),
  stack:(c,e)=>[[96,1],[63,.78],[37,.58]].map(([y,s])=>`<g transform="translate(50 ${y}) scale(${s})">${el(-22,-4,8,6,c.d)+el(18,-4,8,6,c.d)+el(38,-15,12,10,c.l)+p('M-36 -8Q-34 -42 0 -42Q32 -42 34 -8Z',c.b)+line('M-14 -38L-18 -12M10 -39L14 -12M-30 -24H28',c.d,3)+box(-38,-13,74,7,c.a,3)+e(41,-18,5)}</g>`).join(''),
  queue:(c,e)=>p('M22 52Q22 8 50 8Q78 8 78 52Q82 94 50 94Q18 94 22 52Z',c.d)+p('M32 56Q30 26 50 32Q70 26 68 56Q72 90 50 90Q28 90 32 56Z',c.l)+line('M23 50Q10 64 16 76M77 50Q90 64 84 76',c.d,9)+e(41,34)+e(59,34)+p('M43 42H57L50 51Z',c.a)+el(38,95,11,4,c.a)+el(62,95,11,4,c.a)+p('M34 58l16 5 16-5v7l-16 5-16-5Z',c.b),
  halve:(c,e)=>line('M42 66L24 94M50 72L50 95M58 72L74 94',c.d,4)+p('M40 40Q58 36 72 92Q44 84 40 40Z',c.b)+p('M50 46Q64 56 70 88Q56 74 50 46Z',c.l)+line('M44 48L22 58L12 30M50 46L76 56L88 28',c.b,7)+line('M12 30L20 46M88 28L79 44',c.a,4)+p('M24 14L66 14L47 40Q45 42 43 40Z',c.b)+line('M38 14Q34 4 24 3M52 14Q56 4 66 3',c.d,3)+e(29,18,7)+e(61,18,7)+line('M42 32q3 2 6 0',c.d,2),
  once:(c,e)=>box(28,62,15,34,c.d,5)+box(58,62,15,34,c.d,5)+el(50,66,29,22,c.b)+el(20,38,18,22,c.d)+el(80,38,18,22,c.d)+el(21,39,12,15,c.a)+el(79,39,12,15,c.a)+el(50,38,25,26,c.b)+line('M50 48C50 68 48 78 60 82T72 74',c.b,12)+line('M45 58h9M46 66h9',c.d,2.5)+p('M37 56q-3 11 5 13l1-11Z',c.l)+p('M60 56q5 7 0 12l-5-9Z',c.l)+e(40,34)+e(60,34),
  ripple:(c,e)=>el(20,84,18,11,c.d)+el(80,84,18,11,c.d)+el(50,66,37,28,c.b)+el(50,76,24,16,c.l)+el(30,36,14,14,c.b)+el(70,36,14,14,c.b)+e(30,35,8)+e(70,35,8)+line('M32 58Q50 70 68 58',c.d,3)+el(28,94,13,4,c.a)+el(72,94,13,4,c.a),
  shard:(c,e)=>line('M34 58Q30 80 10 78M40 62Q40 90 22 94M50 64V92M60 62Q60 90 78 94M66 58Q70 80 90 78',c.b,10)+line('M28 48Q8 50 8 34M72 48Q92 50 92 34',c.b,9)+el(50,36,30,30,c.b)+el(41,22,12,7,c.l)+[[10,78],[22,94],[50,92],[78,94],[90,78],[8,34],[92,34]].map(([x,y])=>el(x,y,4,4,c.a)).join('')+e(40,40,7)+e(60,40,7)+line('M45 53q5 4 10 0',c.d,2.5),
  heap:(c,e)=>line('M30 66V94M42 70V94M62 70V94M74 66V94',c.d,8)+el(52,62,32,20,c.l)+el(80,58,7,6,c.l)+p('M14 28Q14 58 32 58Q50 56 48 28Z',c.l)+p('M22 24C20 4 4 4 2 18C10 12 14 18 16 28ZM40 24C42 4 60 2 64 18C54 12 50 18 47 28Z',c.d)+el(8,34,9,5,c.b)+el(54,34,9,5,c.b)+e(23,33)+e(40,33)+el(31,50,8,6,c.b)+p('M25 56h12l-6 15Z',c.b),
  bucket:(c,e)=>p('M20 94Q14 44 50 44Q86 44 80 94Z',c.d)+p('M34 94Q32 60 50 60Q68 60 66 94Z',c.b)+el(27,18,8,8,c.d)+el(73,18,8,8,c.d)+p('M20 36Q22 12 50 12Q78 12 80 36Q70 60 50 62Q30 60 20 36Z',c.l)+p('M32 15Q44 30 40 56Q24 46 22 28ZM68 15Q56 30 60 56Q76 46 78 28Z',c.d)+e(35,36)+e(65,36)+el(50,56,7,5,K)+line('M88 30V94',c.a,5)+el(78,72,9,7,c.d)+el(34,95,11,4,c.d)+el(64,95,11,4,c.d),
  prefix:(c,e)=>p('M6 95Q8 82 34 84L70 76Q74 48 84 42Q98 48 92 74Q88 95 70 95Z',c.l)+line('M80 46L74 26M90 46L95 27',c.l,5)+e(74,24)+e(95,25)+el(44,56,33,32,c.b)+line('M44 56Q46 46 54 52Q62 66 46 72Q24 74 24 54Q28 32 48 34Q68 38 70 56',c.d,5)+line('M86 72q4 1 6-3',c.d,2.5)+line('M10 90h6M22 90h6M34 91h6M46 91h6',c.a,3),
  fanout:(c,e)=>line('M34 58L14 36L4 52M32 64L12 58L2 76M36 70L18 78L14 95M44 76L34 86L36 96M66 58L86 36L96 52M68 64L88 58L98 76M64 70L82 78L86 95M56 76L66 86L64 96',c.d,5)+el(50,66,23,22,c.b)+p('M50 62l8 10-8 12-8-12Z',c.a)+el(50,40,20,17,c.d)+e(41,38,6)+e(59,38,6)+line('M44 49q6 4 12 0',c.l,2.5),
};
const open=(c:Colours):Eye=>(x,y,r=6)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="${c.d}" stroke-width="1"/><circle cx="${x}" cy="${y+.5}" r="${r*.58}" fill="${K}"/><circle cx="${x+r*.22}" cy="${y-r*.22}" r="${r*.2}" fill="#fff"/>`;
const shut=(col:string):Eye=>(x,y,r=6)=>line(`M${x-r} ${y}Q${x} ${y+r} ${x+r} ${y}`,col,2.6);
const zed=(x:number,y:number,s:number,c:string)=>line(`M${x} ${y}h${s}l${-s} ${s}h${s}`,c,2.6);

const scene=(label:string,inner:string)=>`<svg viewBox="0 0 160 180" role="img" aria-label="${label}"><path d="M0 0H160V180H0Z" fill="#f2b394"/><path d="M14 180V74Q14 10 80 10Q146 10 146 74V180Z" fill="#ffd9c2"/><path d="M0 150H160V180H0Z" fill="#8a4a2c"/><path d="M0 150H160V155H0Z" fill="#b56a42"/>${inner}</svg>`;
const SIZE=[0,.52,.72,.9], AT=[0,100,82,66];
// level 0 asleep, 1 young, 2 grown, 3 final form. Cracked relics nap at any level.
export function relicSvg(id:string,{level,cracked,worn}:RelicState){
  const c=worn?FINISHES[worn]:STONE;
  const eyes=cracked?shut(c.d):open(c);
  let s=el(80,152,62,6,'#5f2f1a')+RELIC[id](c);
  if(cracked)s+=line('M66 30L82 58L68 82L92 104L78 126L88 148',K,5)+line('M82 58L104 66M68 82L46 92M92 104L114 112',K,3.5);
  if(level===0){
    const ink={b:c.d,l:c.d,d:c.d,a:c.d};
    s+=`<g transform="translate(47 74) scale(.68)" opacity=".88">${CREATURE[id](ink,shut('#fff6df'))}</g>`+zed(112,56,9,K)+zed(126,38,13,K);
  }else{
    const k=SIZE[level],x=AT[level],y=172-96*k;
    if(level===3)s=[...Array(12)].map((_,i)=>`<path d="M80 86L73 -34H87Z" fill="#fff3b0" transform="rotate(${i*30} 80 86)"/>`).join('')+s;
    s+=el(x+50*k,173,44*k,5,'#5f2f1a')+`<g transform="translate(${x-(level===1?0:4)} ${y}) scale(${k})">${CREATURE[id](c,eyes)}</g>`+(cracked?zed(x+72*k,y-8,10,K):'');
  }
  const state=cracked?'cracked, creature asleep':['creature asleep inside','creature awake and young','creature fully grown','creature in its final form'][level];
  return scene(`${RELICS[id].name}, ${state}`,s);
}
export const emptySvg=(id?:string)=>scene(id?`${RELICS[id].name}, not found yet`:'An empty plinth',id?`<g opacity=".2">${RELIC[id]({b:K,l:K,d:K,a:K})}</g>`:`<path d="M50 150V116H110V150Z" fill="#8a4a2c"/><path d="M44 108H116V120H44Z" fill="#b56a42"/><text x="80" y="58" text-anchor="middle" font-size="16" font-weight="800" fill="${K}">Your relic</text><text x="80" y="77" text-anchor="middle" font-size="16" font-weight="800" fill="${K}">goes here</text>`);
