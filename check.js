// 자료 검사: node check.js. 운지가 코드와 맞는지, 가락의 박자가 마디와 맞는지를 계산으로 확인한다.
const fs=require('fs'),rd=f=>fs.readFileSync(__dirname+'/'+f,'utf8');
const M=new Function(rd('theory.js').replace(/if\(typeof module.*/,'')+rd('data.js').replace(/if\(typeof module.*/,'')+rd('core.js')+';return{OPEN,mod,pc,parseChord,parseKey,LIB,FORM,movable,readV,readBars,readTab,RHY,SCALE,scaleNotes,G,K,NOTE,readEar,shape}')();
let bad=0,voc=0;const err=(w,m)=>{bad++;console.log(w,m)};
// 운지: 코드 밖의 음이 없고, 뿌리(또는 정한 베이스)가 가장 낮고, 3도와 7도가 빠지지 않고, 실제로 잡을 수 있는지
const voicing=(name,v,w)=>{voc++;const c=M.parseChord(name),pcs=c.notes.map(M.pc),b=c.bass&&M.pc(c.bass),s=v.f.map((f,i)=>f==null?null:M.mod(M.OPEN[i]+f)).filter(x=>x!=null),say=m=>err(w,`${name} [${v.f.map(f=>f??'x')}] ${m}`);
 if(v.f.length!=6||v.g.length!=6)return say('줄이 여섯이 아님');
 for(const x of s)if(!pcs.includes(x)&&x!==b)say('코드 밖의 음 '+x);
 if(s[0]!=(c.bass?b:pcs[0]))say('베이스가 다름');
 c.degs.forEach((d,i)=>{if(!['1','5'].includes(d)&&!s.includes(pcs[i]))say('빠진 음 '+d)});
 if(!s.includes(pcs[0]))say('뿌리 없음');
 const on=v.f.map((f,i)=>[f,v.g[i]]).filter(x=>x[0]>0),fs_=on.map(x=>x[0]);if(on.length&&Math.max(...fs_)-Math.min(...fs_)>4)say('너무 벌어짐');
 if(v.g.some(g=>g!=null)){const at={};for(const[f,g]of on){if(!g)say('손가락 없음');if(at[g]!=null&&at[g]!=f)say('한 손가락이 두 프렛');at[g]=f}const o=Object.keys(at).sort();for(let i=1;i<o.length;i++)if(at[o[i]]<at[o[i-1]])say('손가락이 엇갈림')}};
for(const[n,t]of Object.entries(M.LIB))voicing(n,M.readV(t),'기본');
for(const s of[5,6])for(const q in M.FORM[s])for(const r of['C','F#','Bb','E','A'])voicing(r+q,M.movable(r,q,s),s+'번 줄 폼');
const ids=new Set();
for(const x of M.K){const e=m=>err(x.id,m);if(ids.has(x.id))e('번호 중복');ids.add(x.id);
 
 if(x.core){for(const f of['z','a','fig','w','gt'])if(!x[f]?.length)e(f+' 없음');if(!x.ask==!x.ear)e('물음은 하나만');if(x.z.length>75)e('한 문장이 김');
  for(const r of x.rows){if(r.n.some(Number.isNaN))e('그림 '+r.name);if(Math.max(...r.n)-Math.min(...r.n)>16)e('그림이 넓음');if(r.chord){const a=M.parseChord(r.chord).notes.map(M.pc).sort().join(),b=[...new Set(r.n.map(n=>M.mod(n)))].sort().join();if(a!=b)e(`그림의 음이 ${r.chord}와 다름`)}}
  if(x.ask){const o=x.ask.split('|');if(o.length<4||o.slice(1,-1).filter(t=>t[0]=='*').length!=1)e('정답은 하나')}
  try{for(const c of(x.gc||'').split(' ').filter(Boolean))M.shape(c);if(x.mp)M.readBars(x.mp,M.parseKey('C'));if(x.ear)for(const o of x.ear.split('|').slice(1,-1))M.readEar(o.slice(o.indexOf('=')+1),M.parseKey('C'))}catch(z){e(z.message)}
  if(x.note&&!M.NOTE[x.note])e('노션 번호');continue}
 for(const f of['k','a','z','e','m','ear'])if(!x[f])e(f+' 없음');if(!x.w.length||!x.h.length)e('설명 없음');if(!x.p&&!x.tab)e('소리 없음');if((x.z||'').length>75)e('쉬운 한 줄이 김');if(!M.RHY[x.r])e('리듬 '+x.r);if(x.note&&!M.NOTE[x.note])e('노션 번호');
 try{const k=M.parseKey(x.k),bars=x.p?M.readBars(x.p,k):[];for(const c of bars.flat())voicing(c.name,c.v,x.id);
  for(const c of M.readBars(x.mp||x.p||'C | F | G | C',k).flat())voicing(c.name,c.v,x.id+' 만들기');
  if(x.tab){let i=0;for(const b of x.tab.split('|')){i++;const n=M.readTab(b.trim()).len;if(n!=8)e(`${i}마디 길이 ${n}`)}if(bars.length&&bars.length!=i)e('가락과 코드의 마디 수')
   if(bars.length)for(const ev of M.readTab(x.tab).ev)if(ev.t%8==0&&!bars[ev.t/8][0].notes.map(M.pc).includes(M.mod(ev.n[0].m)))e(`${ev.t/8+1}마디 첫 음이 코드 밖`)}
  if(x.b){const[s,r]=x.b.split('|'),[root,kind]=s.split(' ');if(!M.SCALE[kind]||!/^\d+-\d+$/.test(r))e('지판 그림');M.scaleNotes(root,kind)}
  if(x.t){const[n,ss,r,q]=x.t.split('|'),[a,b]=r.split('-').map(Number);if(!q)e('찾기 물음');for(const s of ss.split(',')){let ok=0;for(let f=a;f<=b;f++)if(M.mod(M.OPEN[6-s]+f)==M.pc(n))ok++;if(!ok)e(`${s}번 줄에 ${n} 없음`)}}
  const p=x.ear.split('|');{const snd=p.slice(1,-1).map(o=>o.slice(o.indexOf('=')+1));if(new Set(snd).size!=snd.length)e('소리가 같은 보기')}if(p.length<4||p.at(-1).includes('=')||p.slice(1,-1).some(o=>!o.includes('=')))e('귀 문제 꼴');
  for(const o of p.slice(1,-1)){const r=M.readEar(o.slice(o.indexOf('=')+1),k);if(!M.RHY[r.rhy])e('귀 리듬');
   // 보기에 적은 음에서 정말 끝나는지
   const say=o.match(/^(?:뿌리|\d도) ([A-G][#b]?)=n:/);if(say&&M.mod(r.tab.ev.at(-1).n[0].m)!=M.pc(say[1]))e('보기와 다른 음에서 끝남: '+o);for(const c of r.bars.flat())voicing(c.name,c.v,x.id+' 귀')}}catch(z){e(z.message)}}
{const n=rd('sw.js').match(/N = (\d+)/)[1];if([...rd('index.html').matchAll(/\?v=(\d+)/g)].some(m=>m[1]!=n))err('sw.js','index.html의 ?v= 번호와 다름')}
console.log(`${M.G.length}묶음 ${M.K.length}장, 운지 ${voc}개 검사, 문제 ${bad}개`);process.exit(bad?1:0);
