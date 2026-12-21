const fs=require('fs');const d=require('path').join(__dirname,'..');require(d+'/engine.js');const Q=globalThis.LQ;
let t=Date.now();console.log('words',Q.loadWords(fs.readFileSync(d+'/words.txt','utf8')),Date.now()-t,'ms');
const ok=(c,m)=>{if(!c){console.log('FAIL',m);process.exitCode=1}};
for(const w of['QUILT','ZA','QI','EMAIL','GOODNIGHT'])ok(Q.tier(w),w);for(const w of['QUILTT','ZZZ','A',''])ok(!Q.tier(w),'non '+w);
// evaluate hand cases
const P=(s,r,c,down,N=11)=>[...s].map((l,k)=>({i:down?(r+k)*N+c:r*N+c+k,l}));
let b=Array(121).fill(null);
let e=Q.evaluate(11,b,P('CAT',5,4));ok(e.ok&&e.score===5,'CAT '+e.score);
ok(!Q.evaluate(11,b,P('CAT',0,0)).ok,'centre');
for(const p of P('CAT',5,4))b[p.i]={l:p.l};
e=Q.evaluate(11,b,[{i:5*11+7,l:'S'}]);ok(e.ok&&e.words[0].w==='CATS','CATS');
ok(!Q.evaluate(11,b,P('DOG',0,0)).ok,'detached');ok(!Q.evaluate(11,b,[{i:5*11+7,l:'S'},{i:5*11+9,l:'S'}]).ok,'gap');
ok(!Q.evaluate(11,b,[{i:0,l:'S'},{i:12,l:'S'}]).ok,'diag');
let slow=0,checked=0;
function game(L,you,check){const N=L.size,bd=Array(N*N).fill(null),bag=Q.newBag(N),r=[Q.draw(bag,[]),Q.draw(bag,[])],s=[0,0];let dry=0,turns=0,who=Math.random()<.5?0:1;
 while(dry<4&&turns<200){let a=Date.now();const m=Q.choose(N,bd,r[who],who?L.skill:you);slow=Math.max(slow,Date.now()-a);
  if(check){for(const x of Q.moves(N,bd,r[who],4).slice(0,400)){const v=Q.evaluate(N,bd,x.put);checked++;if(!v.ok||v.score!==x.score||v.words[0].w!==x.word&&x.put.length>1){ok(0,JSON.stringify([x,v]));return[0,0,0]}}}
  if(m){dry=0;s[who]+=m.score;for(const p of m.put){bd[p.i]={l:p.l,b:p.b};r[who].splice(r[who].indexOf(p.b?'?':p.l),1)}Q.draw(bag,r[who]);if(!r[who].length)break}
  else{dry++;if(bag.length>=7){bag.unshift(...r[who]);r[who]=Q.draw(bag,[])}}
  who^=1;turns++}
 return[s[0],s[1],turns]}
for(let i=0;i<6;i++)game(Q.LEVELS[i*4],{tier:4,aim:1},true);console.log('cross-checked plays',checked);
for(const [nm,you] of [['casual',{tier:2,aim:.5}],['good',{tier:3,aim:.7}],['strong',{tier:3,aim:.9}]]){console.log(nm);
 for(const L of Q.LEVELS){if(L.n%6!==1&&L.n%6!==0&&L.n%6!==3)continue;let w=0,a=0,c=0,t=0,G=24;for(let g=0;g<G;g++){const r=game(L,you);w+=r[0]>r[1];a+=r[0];c+=r[1];t+=r[2]}
 console.log(' L'+L.n,'win',Math.round(w/G*100)+'%','you',Math.round(a/G),'cpu',Math.round(c/G),'turns',(t/G).toFixed(1))}}
console.log('slowest move ms',slow);
