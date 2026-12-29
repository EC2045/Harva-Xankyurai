// Board coordinates: A1=0, L12=143. White advances toward rank 12.
const N=12,S=1,VAN=2,F=3,J=4,R=5,K=6;
const names=['','セルヴァ','ヴァンサル','ファルパン','ヤント','レルパン','カル'];
const en=['','Serlva','Vansar','Farpan','Jant','Rerpan','Kar'];
const glyph=['','✦','⊞','◇','⫽','⌃','△'];
const value=[0,0,5,10,3.3,2.2,1.1];
const dirs=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
const rerpanSteps=[[1,2],[-1,2],[1,-2],[-1,-2]];
const knight=[[1,2],[-1,2],[1,-2],[-1,-2],[2,1],[2,-1],[-2,1],[-2,-1]];
const xOf=i=>i%12,yOf=i=>Math.floor(i/12),idx=(x,y)=>y*12+x,inside=(x,y)=>x>=0&&x<12&&y>=0&&y<12;
const inNhar=i=>xOf(i)>=4&&xOf(i)<=7;
const coord=i=>String.fromCharCode(65+xOf(i))+(yOf(i)+1);
const sideName=s=>s===1?'白':'黒';
function initial(){
 let b=Array(144).fill(0),back=[VAN,J,R,F,0,0,0,0,F,R,J,VAN];
 for(let x=0;x<12;x++)if(back[x]){b[idx(x,0)]=back[x];b[idx(x,1)]=K;b[idx(x,11)]=-back[x];b[idx(x,10)]=-K}
 b[idx(5,5)]=S;b[idx(6,5)]=-S;
 return {b,turn:1,fallen:0,winner:0,quiet:0};
}
function normalMovesFrom(st,i,who=st.turn){
 if(st.winner)return[]; const b=st.b,p=b[i];if(!p||Math.sign(p)!==who)return[];
 const type=Math.abs(p),x=xOf(i),y=yOf(i),out=[];
 function add(t){const q=b[t]; if(q&&Math.sign(q)===who)return false;
 if(q&&!st.fallen&&(Math.abs(q)===S||(inNhar(t)&&type!==K)))return false;
 out.push({from:i,to:t,take:q});return true}
 if(type===S){
  if(!st.fallen){for(let t=0;t<144;t++)if(inNhar(t)&&!b[t])add(t)}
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
  const offsets=type===J?knight:type===R?rerpanSteps:[[1,who],[-1,who],[0,-who]];
  for(const [dx,dy] of offsets)if(inside(x+dx,y+dy))add(idx(x+dx,y+dy));
 }
 return out;
}
function hasOutsideCapture(st, who) {
 return st.b.some((piece, from) => piece * who > 0 && Math.abs(piece) !== S &&
  normalMovesFrom(st, from, who).some(move => move.take && !inNhar(move.to)));
}

function safeRerpanLanding(st, move, who) {
 const next = apply(st, move, who);
 const opponent = -who;
 return !next.b.some((piece, from) => {
  if (piece * opponent <= 0) return false;
  if (next.fallen || Math.abs(piece) === K) {
   return normalMovesFrom(next, from).some(reply => reply.to === move.to);
  }
  if (Math.abs(piece) !== R || Math.abs(xOf(from) - xOf(move.to)) !== 1 ||
     Math.abs(yOf(from) - yOf(move.to)) !== 2 || hasOutsideCapture(next, opponent)) return false;
  // A special recapture also has to be safe. Each check removes a Rerpan, so it terminates.
  return safeRerpanLanding(next, {from, to:move.to}, opponent);
 });
}

function movesFrom(st, from, who = st.turn) {
 const moves = normalMovesFrom(st, from, who);
 if (st.fallen || st.winner || st.b[from] !== R * who) return moves;
 const candidates = [];
 for (const [dx,dy] of rerpanSteps) {
  const x = xOf(from) + dx, y = yOf(from) + dy;
  if (!inside(x, y)) continue;
  const to = idx(x,y), take = st.b[to];
  if (inNhar(to) && take * who < 0 && Math.abs(take) !== S) candidates.push({from, to, take});
 }
 if (candidates.length && !hasOutsideCapture(st, who)) {
  moves.push(...candidates.filter(move => safeRerpanLanding(st, move, who)));
 }
 return moves;
}
function allMoves(st,who=st.turn){let out=[];for(let i=0;i<144;i++)if(st.b[i]*who>0)out.push(...movesFrom(st,i,who));return out}
function apply(st, move, who = st.turn) {
 const b = st.b.slice();
 const captured = Math.abs(b[move.to]);
 b[move.to] = b[move.from];
 b[move.from] = 0;
 const opponent = -who;
 let fallen = st.fallen;
 if (!fallen && (captured === R || captured === K) &&
     !b.some(piece => piece === opponent * R || piece === opponent * K)) {
  fallen = opponent;
 }
 return {b, turn:opponent, fallen, winner:captured === S ? who : 0, quiet:captured ? 0 : st.quiet + 1};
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
