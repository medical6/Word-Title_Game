const {chromium}=require('playwright');const [,,part]=process.argv;const U=process.env.GAME_URL||'http://localhost:8000/';const sh=require('os').tmpdir()+'/letter-quilt-';
let bad=0;const ok=(c,m)=>{console.log((c?'ok ':'FAIL ')+m);if(!c)bad++};
(async()=>{const br=await chromium.launch();
const mk=async(o={})=>{const cx=await br.newContext({serviceWorkers:'block',viewport:{width:360,height:640},hasTouch:true,isMobile:true,deviceScaleFactor:1,...o});const p=await cx.newPage();p.setDefaultTimeout(6000);p.on('pageerror',e=>ok(0,'pageerror '+e.message));p.on('console',m=>m.type()==='error'&&!/ERR_FAILED/.test(m.text())&&ok(0,'console '+m.text()));
 await p.addInitScript(()=>{const t=window.setTimeout;window.setTimeout=(f,d,...a)=>t(f,d>=1000?60:d,...a)});return p};
const st=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('letter-quilt')));
const turn=async(p,aim=1)=>{const m=await p.evaluate(a=>{const g=JSON.parse(localStorage.getItem('letter-quilt')).game,N=LQ.LEVELS[g.n-1].size;return LQ.choose(N,g.board,g.racks[0],{tier:4,aim:a})},aim);
 if(!m){await p.tap('#swap');if(await p.locator('[data-do=p]').count())await p.tap('[data-do=p]');else{await p.tap('.picks button');await p.tap('[data-do=s]')}return}
 for(const t of m.put){const g=(await st(p)).game,used=g.put.map(x=>x.k),k=g.racks[0].findIndex((l,j)=>l===(t.b?'?':t.l)&&!used.includes(j));await p.tap(`#rack [data-k="${k}"]`);await p.tap(`#board [data-i="${t.i}"]`);if(t.b)await p.tap(`[data-l=${t.l}]`)}
 const lab=await p.textContent('#submit');if(lab!==`Play ${m.score}`)ok(0,`label ${lab} vs ${m.score} ${m.word}`);await p.tap('#submit')};
const full=async(p,aim)=>{for(let i=0;i<60;i++){await p.waitForFunction(()=>{const g=JSON.parse(localStorage.getItem('letter-quilt')).game;return g&&(g.result||g.turn===0)});await p.waitForTimeout(30);if((await st(p)).game.result)break;await turn(p,aim)}await p.waitForSelector('#dlg[open]');return st(p)};
if(part==='a'){ // first run, layout, input, one full game
 const p=await mk();await p.goto(U);await p.waitForTimeout(500);await p.screenshot({path:sh+'home.png',fullPage:true});
 await p.tap('#go');await p.screenshot({path:sh+'level.png'});await p.tap('[data-do=go]');await p.waitForSelector('#play:not([hidden])');await p.waitForTimeout(200);await p.screenshot({path:sh+'help.png'});await p.tap('[data-do=x]');
 const f=await p.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.scrollHeight,document.querySelector('#board').getBoundingClientRect().width,document.querySelector('#acts').getBoundingClientRect().bottom]);ok(f[0]<=360&&f[1]<=640&&f[3]<=640,'fits '+f);
 // drag by touch through CDP
 const c=await p.context().newCDPSession(p);const box=async s=>{const b=await p.locator(s).boundingBox();return[b.x+b.width/2,b.y+b.height/2]};
 const [x,y]=await box('#rack [data-k="0"]'),[tx,ty]=await box('#board [data-i="60"]');const T=(type,x,y)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
 await T('touchStart',x,y);for(let i=1;i<=8;i++)await T('touchMove',x+(tx-x)*i/8,y+(ty+46-y)*i/8);await p.screenshot({path:sh+'drag.png'});await T('touchEnd');await p.waitForTimeout(150);
 let g=(await st(p)).game;if(await p.locator('.abc').count())await p.tap('[data-l=A]');g=(await st(p)).game;ok(g.put.length===1&&g.put[0].i===60,'touch drag '+JSON.stringify(g.put));
 await p.tap('#mix');ok((await st(p)).game.put.length===0,'take back');
 await p.tap('#board [data-i="60"]');await p.tap('#rack .tile');if(await p.locator('.abc').count())await p.tap('[data-l=A]');g=(await st(p)).game;ok(g.put[0]?.i===60,'square then tile');await p.tap('#mix');
 await p.tap('#submit',{force:true});console.log('empty play:',await p.textContent('#msg'));
 await p.tap('#hint');console.log(await p.textContent('#msg'));await p.screenshot({path:sh+'hint.png'});await p.tap('#hint');ok((await st(p)).game.put.length>1,'show me');await p.waitForTimeout(100);await p.screenshot({path:sh+'placed.png'});
 await p.tap('#submit');await p.waitForTimeout(300);await p.reload();await p.waitForSelector('#play:not([hidden])');ok((await st(p)).game.log.length>=1,'resumes after reload');
 await p.goBack().catch(()=>{});
 await p.goto(U+'#play');await p.reload();await p.waitForSelector('#play:not([hidden])');
 for(let i=0;i<3;i++){await p.waitForFunction(()=>JSON.parse(localStorage.getItem('letter-quilt')).game.turn===0);await turn(p)}await p.waitForTimeout(500);await p.screenshot({path:sh+'mid.png'});
 await p.tap('#more');await p.screenshot({path:sh+'more.png'});await p.tap('[data-do=x]');
 const s=await full(p);await p.waitForTimeout(150);await p.screenshot({path:sh+'end.png'});ok(s.game.result.win&&s.stars[1]&1,'won level 1 '+s.game.score);
 await p.tap('[data-do=n]');await p.waitForTimeout(200);ok((await p.textContent('#dlgt'))==='Level 2','next level offered');await p.tap('[data-do=x]');await p.screenshot({path:sh+'home2.png',fullPage:true});
 await p.tap('#openset');await p.tap('[data-do=c]');const code=await p.inputValue('#code');await p.screenshot({path:sh+'set.png'});
 const q=await mk();await q.goto(U);await q.tap('#openset');await q.fill('#code','junk');await q.tap('[data-do=r]');console.log(await q.textContent('#codemsg'));await q.fill('#code',code);await q.tap('[data-do=r]');await q.tap('[data-do=r]');ok((await st(q)).stars[1]&1,'backup restores');}
if(part==='b'){ // seeded wide progress, big board, loss, all-won, dark
 const seed=n=>{const stars={};for(let i=1;i<=n;i++)stars[i]=i%3?7:3;return{v:1,stars,helped:true,style:'sky',stats:{games:30,wins:n,words:400,best:260,bestWord:'QUILTED',bestWordScore:74,longest:'QUILTED',days:9,lastDay:''},trophies:{}}};
 const p=await mk({colorScheme:'dark'});await p.goto(U);await p.evaluate(s=>localStorage.setItem('letter-quilt',JSON.stringify(s)),seed(23));await p.reload();await p.waitForTimeout(300);await p.screenshot({path:sh+'home-dark.png',fullPage:true});
 await p.tap('#go');await p.tap('[data-do=go]');await p.waitForSelector('#play:not([hidden])');for(let i=0;i<5;i++){await p.waitForFunction(()=>JSON.parse(localStorage.getItem('letter-quilt')).game.turn===0);await turn(p,.3)}await p.waitForTimeout(400);await p.screenshot({path:sh+'big-dark.png'});
 const s=await full(p,.15);await p.waitForTimeout(100);await p.screenshot({path:sh+'loss.png'});ok(!s.game.result.win,'loss handled '+s.game.score);await p.tap('[data-do=a]');await p.waitForTimeout(200);ok((await st(p)).game.n===24&&!(await st(p)).game.result,'try again');
 await p.tap('#back');await p.waitForTimeout(100);ok(await p.isVisible('#home'),'back to home');}
if(part==='c'){ // swaps & passes to the end; desktop; failed list
 const p=await mk();await p.goto(U);await p.tap('#go');await p.tap('[data-do=go]');await p.waitForSelector('.key');await p.tap('[data-do=x]');
 await p.tap('#swap');await p.tap('.picks button');await p.screenshot({path:sh+'swap.png'});await p.tap('[data-do=s]');await p.waitForTimeout(400);let g=(await st(p)).game;const tot=g.bag.length+g.racks[0].length+g.racks[1].length+g.board.filter(Boolean).length;ok(tot===55,'no tiles lost '+tot);
 const s=await full(p,.6);g=s.game;ok(g.bag.length+g.racks[0].length+g.racks[1].length+g.board.filter(Boolean).length===55,'still 55, result '+g.score);
 const d=await mk({viewport:{width:1200,height:800},hasTouch:true,isMobile:false});await d.goto(U);await d.tap('[data-n="13"]');await d.tap('[data-do=go]');await d.waitForSelector('.key');await d.tap('[data-do=x]');await d.screenshot({path:sh+'desk.png'});
 const f=await mk();await f.route('**/words.txt',r=>r.abort());await f.goto(U).catch(()=>{});await f.tap('#go');await f.tap('[data-do=go]');await f.waitForTimeout(300);console.log('offline:',await f.textContent('#dlgt'));await f.unroute('**/words.txt');await f.tap('[data-do=r]');await f.waitForSelector('#play:not([hidden])');ok(1,'retry works');}
await br.close();process.exit(bad?1:0)})().catch(e=>{console.log('FAIL',e.message.slice(0,600));process.exit(1)});
