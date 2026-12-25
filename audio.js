// 기타 소리와 박자. 녹음 파일 없이 줄의 떨림을 계산한다(카플러스-스트롱).
// 원리: 줄 길이만큼의 지연 고리에 짧은 잡음을 넣고 돌리면, 한 바퀴마다 높은 소리부터 깎이며 줄처럼 울린다.
const Snd=(()=>{let cx,out;const bufs={},ring={};
const init=()=>{if(!cx){cx=new(window.AudioContext||window.webkitAudioContext)();const body=cx.createBiquadFilter(),mid=cx.createBiquadFilter(),comp=cx.createDynamicsCompressor();out=cx.createGain();out.gain.value=.5;
 body.type='peaking';body.frequency.value=210;body.Q.value=1;body.gain.value=4;mid.type='highshelf';mid.frequency.value=4500;mid.gain.value=-5;out.connect(body).connect(mid).connect(comp).connect(cx.destination)}if(cx.state!='running')cx.resume();return cx};
const make=m=>{if(bufs[m])return bufs[m];const sr=cx.sampleRate,f=440*2**((m-69)/12),len=sr*2.6|0,b=cx.createBuffer(1,len,sr),y=b.getChannelData(0);
 // 고리 길이 = 정수 지연 + 평균 필터의 지연(w) + 올패스의 소수 칸. 소수까지 맞춰야 높은 음이 틀어지지 않는다. 높은 음은 필터를 자주 지나 빨리 죽으므로 w를 줄여 덜 깎는다
 const w=m<60?.5:.5-(m-60)*.011,P=sr/f-w,L=Math.floor(P-.3),d=P-L,C=(1-d)/(1+d),g=10**(-3/(f*(5.5-(m-40)*.075))),ex=new Float32Array(L);let seed=m*7919+1,lp=0;
 for(let i=0;i<L;i++){seed=(seed*16807)%2147483647;lp+=.55*(seed/1073741823.5-1-lp);ex[i]=lp}
 const pk=Math.max(1,L*.18|0);let x1=0,ap=0,prev=0,top=0;// 줄의 18% 자리를 퉁긴 것처럼 배음 일부를 지운다
 for(let i=0;i<len;i++){const e=i<L+pk?(i<L?ex[i]:0)-(i>=pk?ex[i-pk]||0:0):0,z=i>=L?y[i-L]:0,a=g*((1-w)*z+w*prev);prev=z;ap=C*a+x1-C*ap;x1=a;y[i]=e+ap}
 for(let i=0;i<len;i++)top=Math.max(top,Math.abs(y[i]));const fade=sr*.3;for(let i=0;i<len;i++)y[i]*=.8/top*Math.min(1,(len-i)/fade);return bufs[m]=b};
// 같은 줄을 다시 치면 앞소리는 끊긴다. 실제 줄도 하나뿐이기 때문이다
// soft: 해머온과 풀오프. 줄을 새로 퉁기지 않으니 날카로운 첫소리를 건너뛰고 스며들듯 시작한다
const pluck=(m,s,t,vel=.6,soft)=>{const o=cx.createBufferSource(),g=cx.createGain();o.buffer=make(m);if(soft){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vel,t+.02)}else g.gain.value=vel;o.connect(g).connect(out);if(ring[s])mute(ring[s],t);ring[s]={g};o.start(t,soft?.09:0);o.onended=()=>g.disconnect()};
const mute=(r,t)=>{r.g.gain.setTargetAtTime(0,t,.012)};
const click=(t,hi)=>{const o=cx.createOscillator(),g=cx.createGain();o.frequency.value=hi?1600:1100;g.gain.setValueAtTime(.35,t);g.gain.exponentialRampToValueAtTime(.001,t+.05);o.connect(g).connect(cx.destination);o.start(t);o.stop(t+.06)};
const hush=()=>{if(cx)for(const s in ring){mute(ring[s],cx.currentTime);delete ring[s]}};
const strum=(v,t,up,vel=.5)=>{let k=v.f.map((f,i)=>f==null?null:[OPEN[i]+f,6-i]).filter(Boolean);if(up)k=k.slice(-4).reverse();for(let s=1;s<7;s++)if(!k.some(x=>x[1]==s)&&!up&&ring[s])mute(ring[s],t);k.forEach(([m,s],i)=>pluck(m,s,t+i*(up?.009:.014),vel*(up?.75:1)))};
let run=null;
const stop=()=>{if(!run)return;clearInterval(run.id);const r=run;run=null;hush();r.end?.()};
// 연주: bars=[[{v,..}..]..], tab=readTab 결과, back=박자와 베이스만(코드는 내가 친다), at(마디,코드,음)=화면 표시
const play=({bars=[],tab,bpm=80,rhy='D-------',swing,loop,back,full,at,end})=>{stop();init();
 const flat=bars.flatMap((b,i)=>b.map((c,j)=>({c,i,j,t:i*8+j*8/b.length}))),total=Math.max(bars.length*8,tab?.len||0),chordAt=t=>flat.findLast(x=>x.t<=t),ev=[];
 for(const x of flat)ev.push({t:x.t,ui:[x.i,x.j]});
 if(flat.length)for(let t=0;t<bars.length*8;t++){let k=rhy[t%8];const x=chordAt(t),v=x.c.v;if(x.t==t&&k=='-'&&(t==0||rhy[7]!='>'))k='D';
  if(back){if(t%4==0||x.t==t)ev.push({t,bass:v,vel:.7});continue}
  if(tab&&!full&&k!='-'&&!(x.t==t))continue;// 가락이 있을 때는 코드를 한 번씩만 깐다
  if(k=='>'){const n=flat[(flat.indexOf(x)+1)%flat.length];ev.push({t,st:n.c.v,vel:.5})}
  else if(k=='D'||k=='U')ev.push({t,st:v,up:k=='U',vel:tab?.26:t%8==0?.55:.45});
  else if(k=='B')ev.push({t,bass:v,alt:t%8>3,vel:.6});
  else if(k>0){const s=v.f[6-k]!=null?6-k:v.f.findLastIndex(f=>f!=null);ev.push({t,one:[OPEN[s]+v.f[s],6-s],vel:.5})}}
 if(tab)tab.ev.forEach((e,i)=>ev.push({t:e.t,tab:e,ti:i}));
 if(back)for(let t=0;t<total;t+=2)ev.push({t,click:t%8==0});
 ev.sort((a,b)=>a.t-b.t);const unit=30/bpm,when=t=>(t+(swing&&t%2==1?1/3:0))*unit;let base=cx.currentTime+.12,i=0,q=[];
 if(back){for(let c=0;c<4;c++)click(base+c*2*unit,c==0);base+=8*unit}
 const r=run={end};const tick=()=>{if(run!=r)return;let off=false;try{off=frameElement?.hidden}catch{}if(off||document.hidden)return stop();// Daily에서 다른 과목으로 넘어가면 멈춘다
  const now=cx.currentTime;while(true){if(i==ev.length){if(!loop){if(now>base+when(total)+.5)stop();break}i=0;base+=total*unit}
   const e=ev[i],t=base+when(e.t);if(t>now+.18)break;i++;const T=Math.max(t,now);
   if(e.ui)q.push([t,e.ui,null]);if(e.st)strum(e.st,T,e.up,e.vel);if(e.one)pluck(...e.one,T,e.vel);if('click'in e)click(T,e.click);
   if(e.bass){const l=e.bass.f.map((f,s)=>f==null?null:[OPEN[s]+f,6-s]).filter(Boolean);pluck(...l[e.alt?1:0],T,e.vel)}
   if(e.tab){if(e.tab.cut)for(const s in ring)mute(ring[s],T);if(!back)for(const n of e.tab.n)pluck(n.m,tab.over?10+n.s:n.s,T,n.k?.6:.75,!!n.k);q.push([t,null,e.ti])}}
  while(q.length&&q[0][0]<=now){const[,u,n]=q.shift();at?.(u,n)}};
 r.id=setInterval(tick,25);tick()};
return{play,stop,init,playing:()=>!!run,chord:v=>{stop();init();strum(v,cx.currentTime+.02)},note:(m,s=1)=>{stop();init();pluck(m,s,cx.currentTime+.01,.8)}}})();
