// 화성 계산: 음 이름, 코드 구성음, 로마숫자와 기능, 기타 운지. 화면과 check.js가 함께 쓴다.
const LET='CDEFGAB',PCS={C:0,D:2,E:4,F:5,G:7,A:9,B:11},OPEN=[40,45,50,55,59,64];// OPEN: 6번 줄부터 개방현의 미디 번호
const mod=(n,m=12)=>(n%m+m)%m;
const pc=n=>mod(PCS[n[0]]+[...n.slice(1)].reduce((a,c)=>a+(c=='#'?1:-1),0));
// 음 이름은 글자 간격(몇 도)과 반음 수로 정한다. 그래야 A♭과 G#을 역할대로 가려 적는다
const spell=(root,n,semi)=>{const L=LET[mod(LET.indexOf(root[0])+n-1,7)],d=mod(pc(root)+semi-PCS[L]+6)-6;return L+(d>0?'#'.repeat(d):'b'.repeat(-d))};
const SEMI=[0,0,2,4,5,7,9,11];// 장음계에서 n도의 반음 수
const degSemi=d=>{const n=+d.replace(/\D/g,'');return SEMI[mod(n-1,7)+1]+(d.match(/#/g)||[]).length-(d.match(/b/g)||[]).length};
const noteAt=(root,d)=>spell(root,+d.replace(/\D/g,''),degSemi(d));
const degOf=(root,note)=>{const n=mod(LET.indexOf(note[0])-LET.indexOf(root[0]),7)+1,a=mod(pc(note)-pc(root)-SEMI[n]+6)-6;return(a>0?'#'.repeat(a):'b'.repeat(-a))+n};
const QUAL={'':'1 3 5',m:'1 b3 5',5:'1 5',dim:'1 b3 b5',7:'1 3 5 b7',maj7:'1 3 5 7',m7:'1 b3 5 b7',m7b5:'1 b3 b5 b7',dim7:'1 b3 b5 bb7',sus4:'1 4 5',sus2:'1 2 5',add9:'1 3 5 9',6:'1 3 5 6',9:'1 3 5 b7 9',m9:'1 b3 5 b7 9',maj9:'1 3 5 7 9',13:'1 3 5 b7 13','7b9':'1 3 5 b7 b9','7#9':'1 3 5 b7 #9'};
const parseChord=s=>{const m=s.match(/^([A-G][#b]?)([^/]*)(?:\/([A-G][#b]?))?$/);if(!m||!(m[2] in QUAL))throw Error('모르는 코드 '+s);const degs=QUAL[m[2]].split(' ');return{name:s,root:m[1],q:m[2],bass:m[3],degs,notes:degs.map(d=>noteAt(m[1],d))}};
const nice=s=>s.replace(/b/g,'♭');// 코드와 음 이름에만 쓴다
const SCALE={major:'1 2 3 4 5 6 7',minor:'1 2 b3 4 5 b6 b7',harm:'1 2 b3 4 5 b6 7',majpent:'1 2 3 5 6',minpent:'1 b3 4 5 b7',blues:'1 b3 4 b5 5 b7'};
const parseKey=k=>({root:k.replace('m',''),min:k.endsWith('m'),name:k});
const scaleNotes=(root,kind)=>SCALE[kind].split(' ').map(d=>noteAt(root,d));
const ROM=['','I','II','III','IV','V','VI','VII'],low=q=>/^m(?!aj)|^dim/.test(q);
const diatonic=(k,sev)=>{const s=scaleNotes(k.root,k.min?'minor':'major'),q3=k.min?['m','dim','','m','m','','']:['','m','m','','','m','dim'],q7=k.min?['m7','m7b5','maj7','m7','m7','maj7','7']:['maj7','m7','m7','maj7','7','m7','m7b5'];return s.map((n,i)=>n+(sev?q7:q3)[i])};
const isDom=q=>['7','9','13','7b9','7#9'].includes(q);
const roman=(k,c)=>{const d=degOf(k.root,c.root),n=+d.replace(/\D/g,''),b=x=>{const y=degOf(k.root,x.root);return y.replace(/\d/,'').replace(/b/g,'♭')+(low(x.q)?ROM[+y.replace(/\D/g,'')].toLowerCase():ROM[+y.replace(/\D/g,'')])};
 // 조에서 벗어난 7 코드가 조 안의 코드로 5도 내려가면 그 코드의 V7로 적는다(세컨더리 도미넌트)
 if(isDom(c.q)&&n!=5&&!diatonic(k,true).includes(c.name)){const t=diatonic(k).map(parseChord).find(x=>mod(pc(x.root)-pc(c.root))==5);if(t&&t.q!='dim'&&t.root!=k.root)return'V'+c.q.replace('b','♭')+'/'+b(t)}
 return b(c)+({m:'',m7b5:'ø7',dim:'°',dim7:'°7'}[c.q]??c.q.replace(/^m(?!aj)/,'').replace('b','♭'))};
// 기능: T 집, SD 떠남, D 돌아가려는 긴장
const func=(k,c)=>{const d=degOf(k.root,c.root);if(d=='5'&&!/^m/.test(c.q)||c.q=='dim7'||c.q=='dim'&&d=='7'||c.q=='m7b5'&&d=='7')return'D';if(isDom(c.q)&&!diatonic(k,true).includes(c.name))return'D';
 return(k.min?{1:'T',b3:'T',2:'SD',4:'SD',b6:'SD',5:'D',b7:'D'}:{1:'T',3:'T',6:'T',2:'SD',4:'SD',b6:'SD',b7:'SD',b3:'T',5:'D'})[d]||'SD'};
// ---- 운지: 프렛 여섯 칸(6번 줄부터)/손가락 여섯 칸. x는 치지 않는 줄
const LIB=Object.fromEntries(`C x32010/x32010
D xx0232/xx0132
E 022100/023100
G 320003/210003
A x02220/x01230
Am x02210/x02310
Em 022000/023000
Dm xx0231/xx0231
Fmaj7 xx3210/xx3210
Cmaj7 x32000/x32000
Gmaj7 320002/320001
Dmaj7 xx0222/xx0111
Amaj7 x02120/x02130
Emaj7 021100/031200
A7 x02020/x02030
B7 x21202/x21304
C7 x32310/x32410
D7 xx0212/xx0213
E7 020100/020100
G7 320001/320001
Am7 x02010/x02010
Dm7 xx0211/xx0211
Em7 020000/020000
Dsus4 xx0233/xx0134
Dsus2 xx0230/xx0130
Asus4 x02230/x01240
Asus2 x02200/x01200
Esus4 022200/023400
Cadd9 x32030/x21030
G/B x20003/x20004
C/G 332010/342010
C/E 032010/032010
D/F# 2x0232/1x0243
Am/G 3x2210/4x2310
E/G# 4x2100/4x2100
E5 022xxx/013xxx
A5 x022xx/x013xx
D5 xx023x/xx013x`.split('\n').map(l=>l.split(' ')));
// 옮겨 쓰는 폼: 루트 프렛에서 몇 칸 떨어졌는지. 모양은 그대로 두고 옮기면 루트만 바뀐다
const N=null,FORM={6:{'':[[0,2,2,1,0,0],'134211'],m:[[0,2,2,0,0,0],'134111'],7:[[0,2,0,1,0,0],'131211'],m7:[[0,2,0,0,0,0],'131111'],maj7:[[0,N,1,1,0,N],'1x342x'],m7b5:[[0,N,0,0,-1,N],'2x341x'],dim7:[[0,N,-1,0,-1,N],'2x131x'],sus4:[[0,2,2,2,0,0],'123411'],5:[[0,2,2,N,N,N],'134xxx'],13:[[0,N,0,1,2,N],'1x234x']},
5:{'':[[N,0,2,2,2,0],'x12341'],m:[[N,0,2,2,1,0],'x13421'],7:[[N,0,2,0,2,0],'x13141'],m7:[[N,0,2,0,1,0],'x13121'],maj7:[[N,0,2,1,2,0],'x13241'],m7b5:[[N,0,1,0,1,N],'x1324x'],dim7:[[N,0,1,-1,1,N],'x2314x'],dim:[[N,0,1,2,1,N],'x1243x'],sus4:[[N,0,2,2,3,0],'x12341'],sus2:[[N,0,2,2,0,0],'x13411'],5:[[N,0,2,2,N,N],'x134xx'],6:[[N,0,2,2,2,2],'x13333'],add9:[[N,0,2,4,2,0],"x12431"],9:[[N,0,-1,0,0,0],'x21333'],m9:[[N,0,-2,0,0,N],'x2134x'],maj9:[[N,0,-1,1,0,N],'x2143x'],'7b9':[[N,0,-1,0,-1,N],'x2131x'],'7#9':[[N,0,-1,0,1,N],'x2134x']}};
const fr=c=>c=='x'?null:parseInt(c,36);
const readV=t=>{const[f,g]=t.split('/');return{f:[...f].map(fr),g:g?[...g].map(fr):f.split('').map(()=>null)}};
const movable=(root,q,str)=>{const F=FORM[str][q];if(!F)return null;let r=mod(pc(root)-(str==6?4:9));const lo=Math.min(...F[0].filter(x=>x!=null));if(r+lo<1)r+=12;return{r,f:F[0].map(x=>x==null?null:x+r),g:[...F[1]].map(fr)}};
const shape=name=>{if(LIB[name])return readV(LIB[name]);const c=parseChord(name);if(c.bass)return shape(name.split('/')[0]);return[movable(c.root,c.q,6),movable(c.root,c.q,5)].filter(Boolean).sort((a,b)=>a.r-b.r)[0]};
// ---- 진행 읽기: 'C | A7=V7/ii~D@x02020 | Dm G7'. 마디는 |, 한 마디 안의 코드는 띄어 쓴다. 역할(~)이나 운지(@)를 정해 줄 수도 있다
const FN={T:'T',S:'SD',D:'D'};
const readBars=(txt,key,sep='|')=>txt.split(sep).map(b=>b.trim().split(/\s+/).map(tok=>{const[,name,,ro,,fn,,v]=tok.match(/^([^=~@]+)(=([^~@]+))?(~([TSD]))?(@(.+))?$/),c=parseChord(name);return{...c,ro:ro||roman(key,c),fn:fn?FN[fn]:func(key,c),v:v?readV(v):shape(name)}}));
// ---- TAB 읽기: '5-3:2'는 5번 줄 3프렛을 8분음표 두 개 길이로. +로 함께, h와 p는 해머온과 풀오프, r은 쉼
const readTab=txt=>{let t=0;const ev=[];for(const b of txt.split('|'))for(const tok of b.trim().split(/\s+/)){const[a,d]=tok.split(':'),len=+(d||1);if(a!='r')ev.push({t,len,n:a.split('+').map(x=>{const[,s,k,f]=x.match(/^([1-6])-([hp]?)(\d+)$/);return{s:+s,k,f:+f,m:OPEN[6-s]+ +f}})});t+=len}return{ev,len:t}};
const SHARP=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'],FLAT=['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B'];
// 미디 번호를 그 조의 철자로 읽는다
const nameIn=(k,m,extra=[])=>{const p=mod(m);return[...scaleNotes(k.root,k.min?'minor':'major'),...extra].find(n=>pc(n)==p)||(/b|^F$/.test(k.root)||k.min&&/^[CDFG]$/.test(k.root)?FLAT:SHARP)[p]};
// 리듬: 한 마디 8칸. D 내려치기, U 올려치기, B 베이스 줄만, 숫자는 그 줄만, > 다음 코드를 반 박 먼저, - 울리게 둔다
const RHY={hold:['한 번씩','D-------'],four:['네 박 내려치기','D-D-D-D-'],pop:['8비트 스트로크','D-DU-UDU'],arp:['아르페지오','B3231323'],bal:['베이스와 스트로크','B-DUB-DU'],push:['당겨 치기','--DU-UD>'],even:['고른 8비트','D-DUD-DU'],shuf:['셔플','D-DUD-DU']};
if(typeof module!='undefined')module.exports={LET,OPEN,mod,pc,spell,noteAt,degOf,degSemi,QUAL,parseChord,nice,SCALE,parseKey,scaleNotes,diatonic,roman,func,LIB,FORM,movable,shape,readV,readBars,readTab,nameIn,RHY};
