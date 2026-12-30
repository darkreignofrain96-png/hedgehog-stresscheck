'use strict';
// 架空データ専用。状態はこのページのメモリだけで管理します。
const demoApi=(()=>{
const now=()=>new Date().toISOString(),day=n=>new Date(Date.now()+32400000+n*86400000).toISOString().slice(0,10),today=()=>day(0);
const past=r=>r.due<today(),validDate=v=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&!isNaN(Date.parse(v));
function check(ok,msg){if(!ok)throw Error(msg||'入力を確認してください。')}
function field(v,n){check(typeof v==='string'&&v.trim().length>0&&v.trim().length<=n,'入力内容と文字数を確認してください。');return v.trim()}
function meta({rows,logs,plan,...info}){return info}
function score(v){
 const reverse=[1,2,3,4,5,6,7,11,12,13,15,18,19,20];
 const sum=(i,end)=>v.slice(i,end).reduce((s,x,j)=>s+(reverse.includes(i+j+1)?5-x:x),0);
 const a=sum(0,17),b=sum(17,46),c=sum(46,55);
 return {a,b,c,candidate:b>=77||(b>=63&&a+c>=76)};
}
function supplemental(q,size) {
 const values=q.extra??Array(size).fill(null);
 check(Array.isArray(values)&&values.length===size&&values.every(x=>x===null||(Number.isInteger(x)&&x>=1&&x<=4)),'追加設問の入力を確認してください。');
 return values;
}
function addMessage(d,role,val){
 const body=field(val,400);
 d.messages??=[];check(d.messages.length<100,'メッセージの上限に達しました。');
 d.messages.push({role,body,at:now()});
}
function followup(d,q){
 check(['未対応','対応中','対応済'].includes(q.status),'対応状況を選択してください。');
 check(!q.due||validDate(q.due),'期限を確認してください。');
 check(['','仕事の負担','休息・睡眠','周囲の支援','その他'].includes(q.topic),'テーマを確認してください。');
 return {topic:q.topic,status:q.status,due:q.status==='対応済'?'':q.due||'',note:q.note?field(q.note,500):'',at:now()};
}
function statsForAdmin(r,rows){
 const s=summary(r,rows),cfg=r;
 if(!s.groups.length)return s;
 const data=rows.filter(p=>p.sent).map(p=>p.data);
 const counted=data.filter(d=>['offer','high'].includes(d.review.level)).length;
 if(counted>=10&&data.length-counted>=10)s.screened={count:counted,percent:Math.round(100*counted/data.length)};
 s.extraStats=cfg.questions.map((title,i)=>{
  const answers=data.map(x=>x.extra?.[i]).filter(Boolean);
  return answers.length>=10?{title,n:answers.length,percent:Math.round(100*answers.filter(x=>x<=2).length/answers.length)}:{title};
 });
 if(cfg.prior){
  const other=rounds.find(x=>x.id===cfg.prior&&x.stage==='締切済');
  if(other){
   const prev=summary(other,other.rows);
   if(prev.groups.length)s.comparison={name:other.name,size:other.size,whole:prev.groups[0]};
  }
 }
 return s;
}
function summary(r,rows){
 const done=rows.filter(p=>p.sent),released=done.filter(p=>p.released);
 const ready=r.stage==='締切済'&&released.length===done.length&&done.length>=10;
 const totals={total:rows.length,sent:done.length,published:released.length};
 if(!ready)return {totals,groups:[],reason:r.stage!=='締切済'?'締切後に集計します。':done.length<10?'受検者が10人未満のため集計値を表示しません。':'全員の結果通知後に集計します。'};
 const data=done.map(p=>({team:p.team,...p.data}));
 const bucket=data.reduce((m,p)=>{if(!m.has(p.team))m.set(p.team,[]);m.get(p.team).push(p);return m},new Map());
 const stats=(team,list)=>{
  const n=list.length,agg={team,n};
  const values=list.map(p=>score(p.answers));
  for(const k of ['a','b','c'])agg[k]=+(values.reduce((s,x)=>s+x[k],0)/n).toFixed(1);
  if(r.size===80)agg.pride=Math.round(100*list.filter(d=>d.answers[79]<=2).length/n);
  return agg;
 };
 const groups=[stats('事業場全体',data)];
 const hide=[...bucket.values()].some(items=>items.length<10);
 if(!hide&&bucket.size>1)for(const [team,items] of bucket)groups.push(stats(team,items));
 const visits=data.filter(d=>d.visit?.status==='実施済').length;
 return {totals,groups,reason:hide?'受検者が10人未満の区分があるため、差し引きで推測されないよう全体だけを表示します。':'',visits:visits>=10&&data.length-visits>=10?visits:null};
}

function participant(op,q,r,p){
 const data=p.data;
 if(op==='state'){
  const base={r:{...meta(r)},expired:past(r),ref:p.ref,rev:p.rev,sent:p.sent,released:p.released};
  if(p.released)return {...base,review:data.review,scores:score(data.answers),visit:data.visit,messages:data.messages||[]};
  return p.sent?base:{...base,extra:data.extra||Array(base.r.questions.length).fill(null),answers:data.answers||Array(r.size).fill(null)};
 }
 check(q.rev===p.rev,'別の画面で更新されています。再読み込みしてください。',409);
 let sent=p.sent;
 if(op==='save'||op==='submit'){
  check(!sent&&r.stage==='受付中'&&!past(r),'現在は回答を変更できません。',409);
  const a=q.answers;
  check(Array.isArray(a)&&a.length===r.size&&a.every(x=>(op==='save'&&x===null)||(Number.isInteger(x)&&x>0&&x<=4)),'未回答または不正な選択肢があります。');
  data.extra=supplemental(q,r.questions.length);data.answers=a;
  if(op==='submit')sent=now();
  }else if(op==='message'){
  check(p.released,'結果が公開されてから利用できます。');addMessage(data,'worker',q.body);
 }else if(op==='request'){
  check(p.released&&data.review.level==='offer'&&!data.visit&&q.agree===true,'面接の希望を登録できません。');
  data.visit={status:'希望あり',wish:field(q.wish,80),at:now()};
 }else check(false,'受検者は操作できません。',403);

 p.sent=sent; return {rev:++p.rev};
}
function reviewer(op,q,r,p){
 check(p&&p.sent,'提出済みの受検者を選んでください。',404);
 const d=p.data;
 if(op==='detail'){

  return {ref:p.ref,id:p.id,rev:p.rev,submitted:p.sent,released:p.released,...d,scores:score(d.answers)};
 }
 check(p.rev===q.rev,'別の画面で更新されています。再読み込みしてください。',409);
 let release=p.released;
 if(op==='draft'){
  check(!release&&['','normal','high','offer'].includes(q.level),'下書きを保存できません。');
  d.draft={level:q.level,message:q.message?field(q.message,280):'',at:now()};
 }else if(op==='follow'){
  d.follow=followup(d,q);
 }else if(op==='message'){
  check(release,'公開後に返信できます。');addMessage(d,'review',q.body);
 }else if(op==='publish'){
  check(!release&&['normal','high','offer'].includes(q.level)&&q.confirm===true,'判定と本人への通知を確認してください。');
  check(score(d.answers).candidate===(q.level!=='normal'),'数値基準と選択した区分が異なります。');
  delete d.draft;d.review={level:q.level,message:field(q.message,280)};release=now();
 }else if(op==='schedule'){
  check(d.visit?.status==='希望あり'&&validDate(q.date)&&q.date>=today()&&typeof q.time==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(q.time),'面接日時を確認してください。');
  check(!rounds.flatMap(r=>r.rows).some(x=>{const v=x.data.visit;return v?.status==='日程確定'&&v.date===q.date&&v.time===q.time}),'同時刻に面接が登録済みです。');
  Object.assign(d.visit,{status:'日程確定',date:q.date,time:q.time,place:field(q.place,80)});
 }else if(op==='finish'){
  check(d.visit?.status==='日程確定'&&d.visit.date<=today()&&q.confirm===true,'面接日の到来と実施を確認してください。');
  d.visit.status='実施済';d.visit.completed=now();
 }else check(false,'操作できません。',403);

 p.released=release;p.rev++;return {ok:true};
}
let seq=0,role='',session=null,serial=0,roundId=2;
const rounds=[];
function person(ref,team){return {id:++seq,ref,team,issued:false,sent:null,released:null,rev:0,data:{},times:0}}
function seed(id,name,size,offset,prior){
 const active=id===2;
 const r={id,name,size,due:day(offset),stage:active?'受付中':'締切済',contact:'健康相談室（架空）',axis:'所属',questions:[],prior,rows:[],logs:[],plan:null};
 const date=n=>day((active?-3:offset-3)+n)+'T02:00:00.000Z';
 for(let i=0;i<24;i++){
  const p=person('M-'+(101+i),i<12?'診療部':'運営部');r.rows.push(p);
  p.issued=true;
  if(active&&[0,22,23].includes(i))continue;
  const stressed=[1,2,16].includes(i)||(id===-1&&i%5===0);
  const a=Array.from({length:size},(_,j)=>j>=20&&j<46?(stressed?3+Number(j%5===0):1+((i*7+j*5+Math.floor(j/7))%(i<12?3:2))):1+((i*31+j*11+Math.floor(j/3)*7)%(i<12?3:4)));
  p.data.answers=a;p.sent=date(0);
  if(active&&[2,13].includes(i))continue;
  const level=score(a).candidate?'offer':'normal';
  p.data.review={level,message:level==='offer'?'心身に負担が表れています。医師との面接で、最近の体調や働き方について相談することをおすすめします。':'今回の数値は基準の範囲内でした。体調や仕事について気がかりなことがあれば、いつでもご相談ください。'};
  p.released=date(1);
 }
 rounds.push(r);
}
seed(2,'今期 ｜ あおば医院（架空）',57,30,1);
seed(1,'前期 ｜ あおば医院（架空）',80,-335,-1);
seed(-1,'前々期 ｜ あおば医院（架空）',57,-700,null);
function login(q){
 if(q.demo==='admin'||q.demo==='review'){role=q.demo;session=null;return {}}
 if(q.demo==='start'||q.demo==='example'){
  const r=rounds.find(x=>x.id===2);session={r,p:r.rows[q.demo==='start'?0:1]};role='worker';return {};
 }
 const code=field(q.code,100).toUpperCase();
 for(const r of rounds){const p=r.rows.find(p=>p.code===code);if(p){role='worker';session={r,p};return {}}}
 throw Error('このページで発行した体験用コードを入力してください。');
}
function handle(op,q){
 if(op==='login')return login(q);
 if(op==='logout'){role='';session=null;return {}}
 check(role,'入口からお選びください。');
 const base={role,demo:true,today:today()};
 if(role==='worker')return {...base,...participant(op,q,session.r,session.p)};
 const r=rounds.find(x=>x.id===Number(q.rid))||rounds[0],rows=r.rows;
 const p=rows.find(x=>x.id===Number(q.id));
 if(op==='state'){
  const result={...base,r:meta(r),rounds:rounds.map(meta),expired:past(r),logs:r.logs.filter(x=>x.role===role).slice(0,80)};
  if(role==='admin')return {...result,...statsForAdmin(r,rows),plan:r.plan,roster:rows.map(x=>({ref:x.ref,team:x.team,submitted:!!x.sent,issued:x.issued,reminder:x.reminder,times:x.times}))};
  return {...result,rows:rows.map(p=>{const d=p.sent?p.data:{};
   return {id:p.id,ref:p.ref,team:p.team,issued:!!p.issued,started:!!p.data.answers,sent:p.sent,released:p.released,candidate:p.sent?score(d.answers).candidate:null,visit:d.visit?.status,appointment:d.visit?.date,level:d.review?.level,pendingReply:d.messages?.at(-1)?.role==='worker',draft:!!d.draft,task:d.follow?.status,deadline:d.follow?.due,topic:d.follow?.topic,source:d.paper?'紙':'Web'};
  })};

 }
 const log=(ref='',target=r)=>target.logs.unshift({action:op,stamp:now(),ref,role});
 if(role==='admin'){
  if(op==='create'){
   check([57,80].includes(q.size)&&validDate(q.due)&&q.due>=today(),'回答締切は本日以降の日付で指定してください。');
   const nr={id:++roundId,name:field(q.name,45),size:q.size,stage:'準備中',due:q.due,contact:field(q.contact,80),axis:field(q.axis,10),questions:q.questions.map(x=>field(x,120)),prior:q.prior,rows:[],logs:[],plan:null};
   rounds.unshift(nr);log('',nr);return {rid:nr.id};
  }
  if(op==='enroll'){
   check(r.stage==='準備中'&&q.items.length>0&&q.items.length+rows.length<=2000,'準備中の実施回に合計2,000人まで登録できます。');
   const refs=new Set(rows.map(p=>p.ref));
   const added=q.items.map(item=>{check(item.length===2,'各行に受検IDと区分を入力してください。');const ref=field(item[0],32);check(/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,31}$/.test(ref),'受検IDは半角英数字で始め、半角英数字・ハイフン・下線だけを使用してください。');check(!refs.has(ref),'重複している受検IDがあります。');refs.add(ref);return person(ref,field(item[1],40))});
   rows.push(...added);
  }else if(op==='remove'){
   const i=rows.findIndex(p=>p.ref===q.ref);check(i>=0&&r.stage==='準備中');rows.splice(i,1);
  }else if(op==='open'){check(r.stage==='準備中'&&rows.length&&!past(r));r.stage='受付中'}
  else if(op==='close'){check(r.stage==='受付中');r.stage='締切済'}
  else if(op==='reminder'){rows.filter(p=>!p.sent&&q.refs.includes(p.ref)).forEach(p=>{p.times++;p.reminder=now()})}
  else if(op==='plan'){check(validDate(q.deadline));r.plan={goal:field(q.goal,160),owner:field(q.owner,38),deadline:q.deadline,done:q.done,rev:q.rev+1,at:now()}}
  else throw Error('操作を確認してください。');
  log(q.ref);return {};
 }
 if(op==='issue'||op==='reissue'){
  const targets=op==='issue'?rows.filter(p=>!p.issued&&!p.sent):[p];
  check(targets.length&&targets.every(x=>x&&!x.sent)&&r.stage==='受付中','発行できる受検者がいません。');
  const list=targets.map(p=>{p.issued=true;p.code='DEMO-'+String(++serial).padStart(4,'0');return {ref:p.ref,code:p.code}});
  log(p?.ref);return {list};
 }
 if(op==='paper'){
  const a=Array.from(q.raw,Number);
  check(p&&!p.sent&&r.stage==='受付中'&&a.length===r.size&&a.every(x=>x>=1&&x<=4),'紙の回答を確認してください。');
  p.data={answers:a,extra:supplemental(q,r.questions.length),paper:true};p.sent=now();p.rev++;log(p.ref);return {};
 }
 const value=reviewer(op,q,r,p);log(p.ref);return value;
}
return async (op,extra={})=>structuredClone(handle(op,structuredClone({rid:state?.r?.id,...extra})));
})();
