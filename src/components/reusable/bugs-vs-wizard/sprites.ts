// The pictures of BugsVsWizard, all drawn by code on a canvas: the bugs, the guardrails and the servers.
// One unit is about half a tile. `t` is the clock and `a` the way the bugs walk: left on wide screens, down on phones.
type Ctx = CanvasRenderingContext2D;
export type Kind = 'typo' | 'null' | 'leak' | 'ghost' | 'merge' | 'half' | 'boss';
export type Rail = 'wall' | 'test' | 'rule' | 'trace' | 'sign';

export const INK='#1d0610', TAU=Math.PI*2;
export const el=(c:Ctx,x:number,y:number,rx:number,ry=rx,r=0):void=>{c.beginPath();c.ellipse(x,y,rx,ry,r,0,TAU)};
// Reading a path from its text is slow, so each one is read once. Only for paths that don't change from frame to frame, or
// that belong to one of the poses below: anything else would fill the memory.
const paths=new Map<string,Path2D>();
const path=(d:string):Path2D=>{let p=paths.get(d);if(!p)paths.set(d,p=new Path2D(d));return p};
export const pa=(c:Ctx,d:string,fill:string,stroke='',w=.1):void=>{const p=path(d);if(fill){c.fillStyle=fill;c.fill(p)}if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke(p)}};
const outline=(c:Ctx,w=.1,col=INK):void=>{c.strokeStyle=col;c.lineWidth=w;c.stroke()};
// A rounded form lit from the upper left of the screen, whatever way it is turned.
function form(c:Ctx,x:number,y:number,rx:number,ry:number,a:number,col:string|CanvasGradient,dark:string,light:string,w=.1):void{
  const lx=Math.cos(-a)*-.3-Math.sin(-a)*-.42,ly=Math.sin(-a)*-.3+Math.cos(-a)*-.42;
  c.save();el(c,x,y,rx,ry);c.fillStyle=dark;c.fill();c.clip();
  el(c,x+lx*rx*.42,y+ly*ry*.42,rx*.96,ry*.96);c.fillStyle=col;c.fill();
  el(c,x+lx*rx*1.35,y+ly*ry*1.35,rx*.26,ry*.2,Math.atan2(ly,lx)+Math.PI/2);c.fillStyle=light;c.fill();c.restore();
  el(c,x,y,rx,ry);outline(c,w)}
function legs(c:Ctx,t:number,n:number,len:number,from:number,to:number,sp=9,col='#8d1021'):void{
  for(const s of[-1,1])for(let i=0;i<n;i++){const x=from+(to-from)*i/(n-1||1),k=Math.sin(t*sp+i*2.1+(s>0?Math.PI:0))*.16;
    c.beginPath();c.moveTo(x,s*len*.45);c.quadraticCurveTo(x+.12+k*.5,s*len*.95,x-.1+k,s*len*1.22);
    c.lineCap='round';outline(c,.2);outline(c,.09,col)}}
function eyes(c:Ctx,a:number,r:number,x=0,y=0,o:{white?:string;gap?:number}={}):void{ // drawn upright, looking the way the bug walks
  const lx=Math.cos(a),ly=Math.sin(a),g=o.gap??r*1.05;
  for(const s of[-1,1]){const ex=x+s*g,ey=y;el(c,ex,ey,r,r*1.1);c.fillStyle=o.white||'#fff';c.fill();outline(c,.075);
    el(c,ex+lx*r*.36-s*r*.12,ey+ly*r*.36+r*.1,r*.46,r*.54);c.fillStyle=INK;c.fill();
    el(c,ex+lx*r*.36-s*r*.12-r*.14,ey+ly*r*.36-r*.1,r*.16);c.fillStyle='#fff';c.fill();
    c.beginPath();c.moveTo(ex+s*r*1.15,ey-r*1.35);c.lineTo(ex-s*r*.85,ey-r*.55);c.lineCap='round';outline(c,r*.5)}}
function feelers(c:Ctx,t:number,x:number,len:number,sp:number,col='#8d1021'):void{for(const s of[-1,1]){c.beginPath();c.moveTo(x,s*.18);c.quadraticCurveTo(x+len*.8,s*.2,x+len+Math.sin(t*sp+s)*.06,s*(.5+Math.cos(t*sp)*.05));c.lineCap='round';outline(c,.16);outline(c,.06,col);el(c,x+len+Math.sin(t*sp+s)*.06,s*(.5+Math.cos(t*sp)*.05),.09);c.fillStyle=INK;c.fill()}}
const shadow=(c:Ctx,y:number,r:number,k=.35):void=>{el(c,.05,y,r,r*.4);c.fillStyle=`rgba(0,4,20,${k})`;c.fill()};
export const star=(c:Ctx,x:number,y:number,r:number,col:string):void=>{c.beginPath();for(let i=0;i<4;i++){const a=i*TAU/4-Math.PI/2;if(!i)c.moveTo(x+Math.cos(a)*r,y+Math.sin(a)*r);c.quadraticCurveTo(x,y,x+Math.cos(a+TAU/4)*r,y+Math.sin(a+TAU/4)*r)}c.closePath();c.fillStyle=col;c.fill()};
const wing=(c:Ctx,x:number,y:number,rx:number,ry:number,r:number,col:string,line:string):void=>{el(c,x,y,rx,ry,r);c.fillStyle=col;c.fill();outline(c,.07,line)};

/** The game draws a bug once in each of its poses and then copies the pictures (pose() in game.ts). `loop`: seconds until the
 *  bug moves the same way again, so every speed in its drawing has to be a multiple of TAU / loop. `poses`: pictures a loop.
 *  `r`: how far the drawing reaches from its middle. The boss is drawn afresh each time: there is only one, and it's big. */
export const LOOP:Record<Exclude<Kind,'boss'>,{loop:number;poses:number;r:number}>={
  typo:{loop:TAU/4.5,poses:24,r:1.4},
  null:{loop:TAU/7,poses:36,r:1.6},
  leak:{loop:TAU/4.5,poses:24,r:1.45},
  ghost:{loop:TAU/2.8,poses:32,r:1.6},
  merge:{loop:TAU/9,poses:12,r:1.25},
  half:{loop:TAU/13,poses:10,r:1},
};
export const BUG:Record<Kind,(c:Ctx,t:number,a:number,v?:number)=>void>={
  typo(c,t,a){shadow(c,.55,.85);c.save();c.rotate(a);legs(c,t,3,.78,-.5,.35);feelers(c,t,.7,.42,4.5);
    form(c,.62,0,.34,.42,a,'#7c1022','#530915','#b53a48');form(c,-.12,0,.76,.68,a,'#ff3b3f','#bd1530','#ffb0a4');
    c.beginPath();c.moveTo(.6,0);c.lineTo(-.87,0);outline(c,.08);
    for(const[x,y,r]of([[.12,.36,.14],[.12,-.36,.14],[-.42,.3,.12],[-.42,-.3,.12]] as const)){el(c,x,y,r);c.fillStyle='#5a0a18';c.fill()}
    c.restore();eyes(c,a,.24,Math.cos(a)*.62,Math.sin(a)*.62-.06)},
  null(c,t,a){shadow(c,.95,.5,.3);c.save();c.translate(0,Math.sin(t*7)*.09-.12);c.save();c.rotate(a);
    const f=Math.sin(t*42)*.28;for(const s of[-1,1]){wing(c,-.18,s*.62,.27,.62,s*(-.5+f),'#ffe1e6cc','#7c1022');wing(c,.12,s*.6,.24,.6,s*(-.15+f),'#fff2f4cc','#7c1022')}
    pa(c,'M-1.32 0L-.86-.34L-.86-.13L-.5-.13L-.5.13L-.86.13L-.86.34Z','#ffd9d2',INK,.08); // the sting is a pointer
    form(c,-.18,0,.55,.3,a,'#ff5a36','#c22416','#ffc2a0');c.save();el(c,-.18,0,.55,.3);c.clip();c.fillStyle='#5a0a18';for(const x of[-.55,-.28,0])c.fillRect(x,-.5,.13,1);c.restore();el(c,-.18,0,.55,.3);outline(c,.09);
    feelers(c,t,.6,.3,7);c.restore();const x=Math.cos(a)*.46,y=Math.sin(a)*.46;
    el(c,x,y,.38);c.fillStyle='#e02a2a';c.fill();outline(c,.09);eyes(c,a,.25,x,y-.04,{white:'#fff3b8',gap:.23});c.restore()},
  leak(c,t,a){const w=(k:number)=>Math.sin(t*4.5+k)*.05;shadow(c,.72,1.05);
    for(let i=0;i<3;i++){const k=(t*4.5/TAU+i*.33)%1;c.globalAlpha=1-k;el(c,(i-1)*.5-Math.cos(a)*.5,.55+k*.6,.11*(1-k*.4),.16*(1-k*.4));c.fillStyle='#ff6d7c';c.fill();c.globalAlpha=1}
    c.save();c.rotate(a);legs(c,t,4,.8,-.7,.5,4.5);
    form(c,-.72,0,.42+w(0),.5,a,'#d0213f','#8f0f2c','#ff97a0');form(c,-.3,0,.6+w(1),.74,a,'#e02c49','#9d1230','#ffa4aa');form(c,.18,0,.62+w(2),.76,a,'#f03a54','#ab1734','#ffb4b6');c.restore();
    const x=Math.cos(a)*.58,y=Math.sin(a)*.58;el(c,x,y,.48,.44);c.fillStyle='#ff5468';c.fill();outline(c,.09);eyes(c,a,.2,x,y-.1,{gap:.21});
    c.beginPath();c.ellipse(x,y+.2,.17,.1+Math.abs(w(3)),0,0,TAU);c.fillStyle='#4a0612';c.fill();outline(c,.05)},
  ghost(c,t,a){shadow(c,.95,.55,.25);c.save();c.translate(0,Math.sin(t*2.8)*.1-.1);c.save();c.rotate(a);const f=.86+Math.sin(t*8.4)*.14;
    for(const s of[-1,1]){c.save();c.scale(1,s*f);pa(c,'M.3.1C.7.5.75 1.25.2 1.2C-.1 1.18-.2.9-.25.75C-.5 1.15-1.05 1.05-1 .65C-.96.35-.5.1-.2.1Z','#c4255f',INK,.09);el(c,.22,.78,.24,.27);c.fillStyle='#ffc6d8';c.fill();el(c,.24,.78,.11,.14);c.fillStyle=INK;c.fill();el(c,-.68,.68,.14);c.fillStyle='#ff7ba5';c.fill();c.restore()}
    form(c,-.12,0,.58,.24,a,'#ff6f9d','#b32256','#ffd3e0');feelers(c,t,.55,.4,2.8);c.restore();
    const x=Math.cos(a)*.48,y=Math.sin(a)*.48;el(c,x,y,.36);c.fillStyle='#ff6f9d';c.fill();outline(c,.09);eyes(c,a,.22,x,y-.03,{gap:.2,white:'#ffeef4'});c.restore()},
  merge(c,t,a){shadow(c,.6,.95);c.save();c.rotate(a);legs(c,t,3,.85,-.5,.35);
    for(const[s,m,d,l]of([[-1,'#ff3b3f','#b3132c','#ffb0a4'],[1,'#ff8a2b','#c24a10','#ffd9a6']] as const)){c.save();c.beginPath();c.rect(-2,s<0?-2:0,4,2);c.clip();form(c,-.15,0,.82,.78,a,m,d,l);c.restore()}
    pa(c,'M.68 0L.45.16L.2-.16L-.05.16L-.3-.16L-.55.16L-.75-.1L-.97 0','','#fff',.13);pa(c,'M.68 0L.45.16L.2-.16L-.05.16L-.3-.16L-.55.16L-.75-.1L-.97 0','',INK,.05);c.restore();
    for(const s of[-1,1]){const x=Math.cos(a)*.62-Math.sin(a)*s*.4,y=Math.sin(a)*.62+Math.cos(a)*s*.4;el(c,x,y,.35);c.fillStyle=s<0?'#d9202f':'#ef6a17';c.fill();outline(c,.09);eyes(c,a+s*.5,.17,x,y-.03,{gap:.17})}},
  half(c,t,a,o=0){shadow(c,.45,.6);c.save();c.rotate(a);legs(c,t,3,.56,-.35,.25,13);form(c,-.08,0,.56,.46,a,o?'#ff8a2b':'#ff3b3f',o?'#c24a10':'#b3132c',o?'#ffd9a6':'#ffb0a4');c.restore();
    const x=Math.cos(a)*.42,y=Math.sin(a)*.42;el(c,x,y,.33);c.fillStyle=o?'#ef6a17':'#d9202f';c.fill();outline(c,.09);eyes(c,a,.17,x,y-.03,{gap:.17})},
  boss(c,t,a){shadow(c,.7,1.15,.5);c.save();c.rotate(a);legs(c,t,4,.92,-.7,.4,4,'#6d1b7e');
    for(const s of[-1,1]){c.save();c.scale(1,s);c.rotate(Math.sin(t*3)*.07);pa(c,'M.62.2C.95.7 1.35.75 1.5.32C1.35.45 1.2.4 1.12.28L1.02.36L.98.18C.85.12.8.05.72.02Z','#5a0a18',INK,.06);c.restore()}
    const g=c.createLinearGradient(-.9,-.8,.6,.8);g.addColorStop(0,'#ff5a7a');g.addColorStop(.5,'#d4246e');g.addColorStop(1,'#7a2fd0');
    form(c,-.22,0,.88,.86,a,g,'#5c1470','#ffc4d6',.07);pa(c,'M.62 0L-1.08 0','',INK,.05);
    for(const s of[-1,1])pa(c,`M.25 ${s*.1}Q0 ${s*.5}-.2 ${s*.82}M-.4 ${s*.06}Q-.55 ${s*.4}-.7 ${s*.62}`,'','#ffffff40',.05);
    form(c,.52,0,.42,.55,a,'#b3173c','#6d0b29','#ff8d9c',.07);c.restore();
    for(const[x,y,r]of([[-.35,-.38,.2],[.1,.42,.15],[-.05,-.62,.11]] as const)){const u=-Math.cos(a)*.25+x,v=-Math.sin(a)*.25+y;star(c,u,v,r*(1.1+Math.sin(t*4+x*9)*.2),'#fff')}
    const x=Math.cos(a)*.56,y=Math.sin(a)*.56;eyes(c,a,.2,x,y-.1,{gap:.23,white:'#fff3b8'});
    pa(c,`M${x-.24} ${y+.18}Q${x} ${y+.08} ${x+.24} ${y+.18}L${x+.2} ${y+.32}Q${x} ${y+.24} ${x-.2} ${y+.32}Z`,'#fff',INK,.04);
    for(let i=-1;i<2;i++)pa(c,`M${x+i*.11} ${y+.12}V${y+.29}`,'',INK,.03)}
};

// Guardrails: always upright, base at y=.8. `hp` runs from 1 to 0, `k` is how fresh the last shot is, `aim` which way a turret leans.
export const BI='#061331';
const plate=(c:Ctx):void=>{el(c,.05,.78,.78,.24);c.fillStyle='#00041466';c.fill();el(c,0,.7,.66,.2);c.fillStyle='#1b4b91';c.fill();outline(c,.08,BI);el(c,0,.65,.5,.12);c.fillStyle='#35d3ea';c.fill()};
/** As LOOP, for the guardrails that move by themselves. */
export const RAIL_LOOP:Record<Rail,{loop:number;poses:number;r:number}>={
  wall:{loop:1,poses:1,r:1.1},
  test:{loop:TAU/4.5,poses:20,r:1.75},
  rule:{loop:TAU/2.5,poses:16,r:1.6},
  trace:{loop:TAU/9,poses:8,r:1.45},
  sign:{loop:1,poses:1,r:1.4},
};
export const RAIL:Record<Rail,(c:Ctx,t:number,hp?:number,k?:number,aim?:number)=>void>={
  wall(c,_t,hp=1){el(c,.05,.78,.95,.24);c.fillStyle='#00041466';c.fill();
    const p='M-.82.78V-.5Q-.82-.62-.7-.62H-.52V-.86H-.2V-.62H.2V-.86H.52V-.62H.7Q.82-.62.82-.5V.78Z';pa(c,p,'#2f6fc4');c.save();c.clip(path(p));c.fillStyle='#1c4a90';c.fillRect(.5,-1,.5,2);c.fillRect(-1,.5,2,.5);c.fillStyle='#7fb8f0';c.fillRect(-.82,-.9,.09,1.8);
    pa(c,'M-.9-.25H.9M-.9.12H.9M-.9.48H.9M-.35-.6V-.25M.35-.6V-.25M-.6-.25V.12M.6-.25V.12M-.35.48V.8M.35.48V.8','','#143a75',.06);c.restore();pa(c,p,'',BI,.1);
    el(c,0,.02,.44);c.fillStyle='#eafcff';c.fill();outline(c,.09,BI);pa(c,'M-.2.03L-.05.19L.23-.15','','#0f9f7c',.15);
    if(hp<.7)pa(c,'M.45-.62L.32-.35L.55-.12L.42.1','',BI,.07);if(hp<.38)pa(c,'M-.7.75L-.5.45L-.66.25L-.45-.05M.1.8L.2.6L.5.5','',BI,.07)},
  test(c,t,_hp=1,k=0,aim=0){plate(c);c.save();c.translate(0,.62);c.rotate(aim);
    pa(c,'M-.2.05L-.14-.4H.14L.2.05Z','#8fa9cc',BI,.08);c.translate(0,k*.16);
    const g='M-.27-1.42H.27V-.62Q.27-.3 0-.3T-.27-.62Z';pa(c,g,'#dff6ffdd');c.save();c.clip(path(g));const w=Math.sin(t*4.5)*.04;pa(c,`M-.4 ${-1+w}Q0 ${-1.1-w} .4 ${-1-w}V0H-.4Z`,'#27d9c0');c.fillStyle='#0ea795';c.fillRect(.1,-.95,.3,1);
    for(let i=0;i<3;i++){el(c,-.1+i*.1,-.45-((t*4.5/TAU+i*.35)%1)*.5,.045);c.fillStyle='#d9fff8';c.fill()}c.restore();pa(c,g,'',BI,.09);pa(c,'M-.36-1.46H.36','',BI,.24);pa(c,'M-.34-1.46H.34','','#c8ecff',.1);pa(c,'M-.15-1.2V-.65','','#fff',.07);c.restore();
    el(c,0,.55,.17);c.fillStyle='#dce8f7';c.fill();outline(c,.08,BI)},
  rule(c,t,_hp=1,k=0){plate(c);c.save();c.translate(0,Math.sin(t*2.5)*.05-.08);
    const p='M-.52.52V-.55Q-.52-1.02-.26-1.02T0-.72Q0-1.02.26-1.02T.52-.55V.52Z';pa(c,p,'#7d93b8');c.save();c.clip(path(p));c.fillStyle='#566b93';c.fillRect(.32,-1.2,.3,2);c.fillRect(-1,.36,2,.3);c.fillStyle='#b9cbe6';c.fillRect(-.52,-1.1,.08,1.7);c.restore();
    pa(c,'M-.32-.45H-.1M.12-.45H.32M-.32-.18H-.1M.12-.18H.32M-.32.09H-.1M.12.09H.32','',BI,.14);pa(c,'M-.32-.45H-.1M.12-.45H.32M-.32-.18H-.1M.12-.18H.32M-.32.09H-.1M.12.09H.32','',k>.05?'#fff':'#5ff0ff',.075);pa(c,p,'',BI,.09);
    pa(c,'M0-1.34L.2-1.08L0-.78L-.2-1.08Z','#4a4fe0',BI,.07);pa(c,'M0-1.3L.03-1.08L0-.84L-.15-1.08Z','#a9b6ff');c.restore()},
  trace(c,t){plate(c);pa(c,'M-.1.66L-.06-.2H.06L.1.66Z','#8fa9cc',BI,.08);const f=Math.sin(t*9)*.03;
    const p='M-.38-.2L-.3-.92H.3L.38-.2Z';pa(c,p,'#0f4d7a');pa(c,`M0 ${-.86-f}Q.28 ${-.55} .14-.34Q0-.22-.14-.34Q-.28-.55 0 ${-.86-f}Z`,'#35d3ea');pa(c,`M0-.68Q.14-.5.07-.36Q0-.3-.07-.36Q-.14-.5 0-.68Z`,'#fff');pa(c,p,'',BI,.09);pa(c,'M-.14-.92L-.17-.2M.14-.92L.17-.2','',BI,.05);
    pa(c,'M-.4-.92Q0-1.42.4-.92Z','#2f6fc4',BI,.09);pa(c,'M-.46-.18H.46','',BI,.2);pa(c,'M-.42-.18H.42','','#7fb8f0',.08);el(c,0,-1.25,.09);outline(c,.07,BI)},
  sign(c){el(c,.05,.72,.8,.22);c.fillStyle='#00041466';c.fill();
    pa(c,'M-.7.72V.42Q-.7.3-.56.3H.56Q.7.3.7.42V.72Z','#35d3ea',BI,.1);pa(c,'M-.56.3Q-.5-.02-.18-.08L.18-.08Q.5-.02.56.3Z','#e8f1fb',BI,.09);
    pa(c,'M-.16-.05Q-.1-.35-.2-.5Q-.42-1.2 0-1.2T.2-.5Q.1-.35.16-.05Z','#e2a45c');pa(c,'M.05-1.2Q.4-1.15.2-.5Q.1-.35.16-.05H.04Q.06-.4.1-.6Q.22-1 .05-1.2Z','#b5743a');pa(c,'M-.16-.05Q-.1-.35-.2-.5Q-.42-1.2 0-1.2T.2-.5Q.1-.35.16-.05Z','',BI,.09);pa(c,'M-.16-.95Q-.2-.8-.14-.62','','#ffe0b5',.08);
    pa(c,'M-.18.5L-.04.62L.2.4','','#063a55',.11)}
};

/** Which of a server's three lights are on. */
export const lights=(t:number,up:number):boolean[]=>[0,1,2].map((i)=>up===2?(t*1.7+i*.37)%1<.8:up===1&&(i>0||t*3%1<.5));
// One server. up: 2 has its backup, 1 has used it, 0 is down.
export function server(c:Ctx,t:number,up:number,hit=0):void{
  el(c,.05,.98,.74,.18);c.fillStyle='#00041477';c.fill();if(hit>0)c.translate(Math.sin(t*60)*.06*hit,0);
  const p='M-.62-.86Q-.62-1-.48-1H.48Q.62-1 .62-.86V.86Q.62 1 .48 1H-.48Q-.62 1-.62.86Z';pa(c,p,up?'#dfe9f6':'#46506a');c.save();c.clip(path(p));c.fillStyle=up?'#a8bdda':'#2c344b';c.fillRect(.4,-1,.3,2);c.fillRect(-1,.84,2,.2);c.restore();pa(c,p,'',BI,.1);const on=lights(t,up);
  for(let i=0;i<3;i++){const y=-.76+i*.52;c.beginPath();c.roundRect(-.46,y,.84,.4,.07);c.fillStyle=up?'#12316e':'#141a2c';c.fill();outline(c,.05,BI);
    pa(c,`M-.32 ${y+.14}H.0M-.32 ${y+.27}H.0`,'',up?'#3f74c4':'#2c344b',.05);
    el(c,.2,y+.2,.085);c.fillStyle=!up?'#5a1220':up===1?(on[i]?'#ffb02e':'#5b3a10'):on[i]?'#3df0d0':'#138a7a';c.fill()}
}
