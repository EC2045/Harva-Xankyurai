// Board coordinates: A1=0, L12=143. White advances toward rank 12.
const N=12,S=1,VAN=2,F=3,J=4,R=5,K=6;
const names=['','セルヴァ','ヴァンサル','ファルパン','ヤント','レルパン','カル'];
const en=['','Serlva','Vansar','Farpan','Jant','Rerpan','Kar'];
const glyph=['','✦','⊞','◇','⫽','⌃','△'];
const value=[0,0,5,10,3.3,2.2,1.1];
const dirs=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
const knight=[[1,2],[-1,2],[1,-2],[-1,-2],[2,1],[2,-1],[-2,1],[-2,-1]];
const xOf=i=>i%12,yOf=i=>Math.floor(i/12),idx=(x,y)=>y*12+x,inside=(x,y)=>x>=0&&x<12&&y>=0&&y<12;
const nk=i=>xOf(i)>=4&&xOf(i)<=7;
const coord=i=>String.fromCharCode(65+xOf(i))+(yOf(i)+1);
const sideName=s=>s===1?'白':'黒';
function initial(){
 let b=Array(144).fill(0),back=[VAN,J,R,F,0,0,0,0,F,R,J,VAN];
 for(let x=0;x<12;x++)if(back[x]){b[idx(x,0)]=back[x];b[idx(x,1)]=K;b[idx(x,11)]=-back[x];b[idx(x,10)]=-K}
 b[idx(5,5)]=S;b[idx(6,5)]=-S;
 return {b,turn:1,fallen:0,winner:0,quiet:0};
}
function movesFrom(st,i,who=st.turn){
 if(st.winner)return[]; const b=st.b,p=b[i];if(!p||Math.sign(p)!==who)return[];
 const type=Math.abs(p),x=xOf(i),y=yOf(i),out=[];
 function add(t){const q=b[t]; if(q&&Math.sign(q)===who)return false;
 // Kar can capture ordinary pieces inside Nkant; Serlva is still protected.
 if(q&&!st.fallen&&nk(t)&&type!==K)return false;
 if(q&&Math.abs(q)===S&&!st.fallen)return false;
 out.push({from:i,to:t,take:q});return true}
 if(type===S){
  if(!st.fallen){for(let t=0;t<144;t++)if(nk(t)&&!b[t])add(t)}
  else if(st.fallen===who)for(const [dx,dy] of dirs)if(inside(x+dx,y+dy))add(idx(x+dx,y+dy));
 }else if(type===VAN||type===F){
  for(const [dx,dy] of dirs.slice(0,type===VAN?4:8)){
   for(let step=1;step<12;step++){
    const xx=x+dx*step,yy=y+dy*step;if(!inside(xx,yy))break;const t=idx(xx,yy);
    if(!b[t]){add(t);continue}
    add(t);if(type===F&&step===1)continue;break;
   }
  }
 }else{
  const offsets=type===J?knight:type===R?[[1,2],[-1,2],[1,-2],[-1,-2]]:[[1,who],[-1,who],[0,-who]];
  for(const [dx,dy] of offsets)if(inside(x+dx,y+dy))add(idx(x+dx,y+dy));
 }
 return out;
}
function allMoves(st,who=st.turn){let out=[];for(let i=0;i<144;i++)if(st.b[i]*who>0)out.push(...movesFrom(st,i,who));return out}
function apply(st,m){
 const b=st.b.slice(),p=b[m.from],q=b[m.to];b[m.to]=p;b[m.from]=0;
 let fallen=st.fallen,winner=0;if(q&&Math.abs(q)===S)winner=st.turn;
 if(!fallen&&q&&Math.abs(q)!==S&&!b.some(v=>v*st.turn<0&&Math.abs(v)!==S))fallen=-st.turn;
 return {b,turn:-st.turn,fallen,winner,quiet:q?0:st.quiet+1};
}
function posKey(st){return st.b.join(',')+'|'+st.turn+'|'+st.fallen}
function drawMessage(st, repetitions){
 if(st.winner)return '';
 if(repetitions>=3)return '同じ局面が3回繰り返されました。';
 if(st.quiet>=120)return '捕獲のない120手が続きました。';
 if(!allMoves(st).length)return '合法手がありません。';
 return '';
}
if(typeof module!=='undefined')module.exports={initial,movesFrom,apply,posKey,drawMessage};
