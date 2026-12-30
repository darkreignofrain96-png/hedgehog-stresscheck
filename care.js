'use strict';
let query='',stageFilter='すべて',requeue=false,reminded=[],confirmPaper=null;
const optLabels=['そう思う','ややそう思う','あまりそう思わない','そう思わない'];
const templateMessages={
 normal:'結果を振り返り、休息や気分転換の時間を大切にしてください。気になる変化があれば、いつでもご相談ください。',
 offer:'仕事の負担や休息について、一緒に振り返りませんか。医師との面接を希望される場合は、この画面からお知らせください。',
 high:'最近の仕事や生活で困っていることがあれば、相談窓口をお使いください。'
};
function optionList(choices,value){return choices.map(x=>`<option value="${h(x)}" ${value===x?'selected':''}>${h(x)}</option>`).join('')}
function steps(labels,active){
 return '<ol class="steps">'+labels.map((t,i)=>`<li class="${i<active?'done':i===active?'here':''}" ${i===active?'aria-current="step"':''}><i>${i<active?'✓':i+1}</i>${h(t)}</li>`).join('')+'</ol>';
}
function nextUp(title,copy,action=''){
 return `<div class="next"><div><span class="eyebrow">次のステップ</span><h3>${h(title)}</h3><small>${h(copy)}</small></div>${action}</div>`;
}
function clearTools(){query='';stageFilter='すべて';requeue=false;reminded=[];confirmPaper=null}
function extraScreen(){
 return `<section class="question"><div class="qtitle"><div class="line">${pill('任意・採点対象外')}<span id="saved" role="status">${icon('check')} 標準設問は回答済み</span></div>
 <h1>職場についての追加アンケート</h1><p>回答しない項目は空欄のまま進めます。実施者は個別の回答を確認できます。企業には10人以上が回答した設問の集計だけを表示します。</p></div>
 ${state.r.questions.map((x,i)=>`<fieldset><legend>${i+1}. ${h(x)}</legend><div class="choices">${optLabels.map((label,j)=>`<label><input type="radio" name="x${i}" value="${j+1}" ${state.extra[i]===j+1?'checked':''}><span>${label}</span></label>`).join('')}</div>${state.extra[i]?btn('skipOne','選択を解除','quiet',i):''}</fieldset>`).join('')}
 <div class="line bottom">${btn('page','戻る','',page-1)}${btn('pause','中断する','quiet')}${btn('page','回答を確認'+icon('arrow'),'primary',page+1)}</div></section>`;
}
async function saveExtra(i,n){
 const a=state.extra.slice();a[i]=n;
 try{const s=await api('save',{answers:state.answers,extra:a,rev:state.rev});state.rev=s.rev;state.extra=a}finally{render(true)}
 const choice=$('input[name="x'+i+'"]:checked');if(choice)choice.focus({preventScroll:true});
}
function conversation(d){
 const list=d.messages||[],mine=state.role==='worker',to=mine?'実施者':'本人';
 return `<section class="panel noPrint"><div class="line wrap"><h2>${to}との連絡</h2>${pill('体験用')}</div>
 <small>企業管理者には表示されません。このタブでの模擬連絡です。実際の相談はできません。</small>
 <div class="thread">${list.length?list.map(m=>`<div class="bubble ${m.role===state.role?'mine':''}"><small>${m.role==='worker'?'本人':'実施者'}　${when(m.at)}</small>${h(m.body)}</div>`).join(''):'<p>メッセージはまだありません。</p>'}</div>
 <form id="message"><div class="line"><input name="body" aria-label="メッセージ" required maxlength="400" placeholder="${mine?'例　面接は何分ほどかかりますか？':'本人への返信を入力'}"><button class="primary">模擬送信</button></div></form></section>`;
}
function practice(entry){
 const cases={start:['person','受検を始める','回答と途中保存'],example:['heart','結果を見てみる','本人の結果と面接希望'],review:['paper','実施者として確認','判定・面接・フォロー'],admin:['chart','企業の運営を見る','受検案内・進捗・集団分析']};
 const [ic,title,sub]=cases[entry];
 return btn('demo',`<span class="ico">${icon(ic)}</span><span><b>${title}</b><small>${sub}</small></span>${icon('arrow')}`,'card',entry);
}
function lobby(){
 return `<main class="home"><section class="hero intro"><div class="introText"><span class="kicker">職場のストレスチェック</span><h1>いまの調子を、<br>自分のペースで。</h1>
 <p>まずは「結果を見てみる」から。受検者・実施者・企業管理者の画面を、自由に切り替えて体験できます。</p>
 <div class="actions wrap publicTools">${btn('criteria','評価・面接の基準','primary')}${btn('pricing','料金を試算する')}</div></div>${scene()}</section>
 <section class="sandbox"><div class="line wrap"><h2>架空のデータで体験する</h2>${pill('同じタブ内で引き継ぎ','sand')}</div>
 <div class="pair"><section><span class="eyebrow">受検者の方</span>${practice('start')}${practice('example')}</section>
 <section><span class="eyebrow">運営する方</span>${practice('review')}${practice('admin')}</section></div>
 <details class="fold codeTrial"><summary>自分で発行した体験用コードを使う</summary><p>このタブの実施者画面で発行したコードを入力してください。実際の受検コードは使えません。</p><form id="login"><div class="line wrap"><input aria-label="体験用コード" id="code" name="code" autocomplete="off" placeholder="例　DEMO-0001" maxlength="30" required><button class="primary">体験する</button></div></form></details>
 <div class="line wrap publicLinks"><small>医療相談・正式な受検や面接の申出はできません。</small><a href="./criteria.pdf" target="_blank" rel="noreferrer">評価と面接の基準を見る（PDF） ↗</a></div></section></main>`;
}
function inviteBlock(target="introCopy"){
 const r=state.r;
 return `<details class="fold"><summary>案内文を用意する</summary><p>宛先や個別の受検コードは含みません。体験用の例文です。</p>
 <textarea id="${target}" readonly rows="5" aria-label="案内文">【架空の案内例】${h(r.name)} のストレスチェックを実施しています。回答は任意です。期限は ${r.due} です。回答済みの方は再受検の必要はありません。相談窓口　${h(r.contact)}</textarea>
 ${btn('copyText','案内文をコピー','slim',target)}</details>`;
}
function invitationButtons(list){
 return `<div class="scroll"><table><thead><tr><th>受検ID</th><th>個別コード</th><th>同じタブ用</th></tr></thead><tbody>${list.map(x=>`<tr><td>${h(x.ref)}</td><td>${h(x.code)}</td><td>${btn('linkCopy','コードをコピー','slim',x.code)}</td></tr>`).join('')}</tbody></table></div>`;
}
async function copyValue(text){
 try{await navigator.clipboard.writeText(text);if(modal.open){let p=modal.querySelector('.copyok');if(!p){p=document.createElement('p');p.className='copyok';modal.prepend(p)}p.textContent='コピーしました。本人分だけを扱ってください。'}else notice('コピーしました。')}
 catch{const el=document.createElement('textarea');el.value=text;el.readOnly=true;(modal.open?modal:root).prepend(el);el.select();if(document.execCommand('copy')){el.remove();notice('コピーしました。')}else el.setAttribute('aria-label','選択した内容をコピーしてください')}
}
function settingsFields(){
 const prior=state.rounds.filter(x=>x.stage==='締切済');
 return `<label>集計の区分<select name="axis">${optionList(['所属','年代','性別'])}</select><small>1回につき1区分です。名簿の2列目に区分の値を入力します。</small></label>
 ${prior.length?`<label>前年などの比較先（任意）<select name="prior"><option value="">比較しない</option>${prior.map(p=>`<option value="${p.id}">${h(p.name)}</option>`).join('')}</select><small>同じ事業場の実施回を選択してください。全体平均だけを比較します。</small></label>`:''}
 <details class="fold" id="extras"><summary>任意の設問を追加（最大3問）</summary><small>個人の特定につながる文言を避けてください。選択肢は「そう思う」から「そう思わない」の4段階です。判定には使いません。</small>
 ${btn('fillExtras','設問例を入力','slim')}
 ${[1,2,3].map(i=>`<label>追加 ${i}<input name="add${i}" maxlength="90" placeholder="任意"></label>`).join('')}</details>`;
}
function activity(){
 const labels={issue:'受検コード発行',reissue:'コード再発行',paper:'紙回答登録',detail:'個別結果の閲覧',draft:'下書き保存',publish:'本人へ公開',schedule:'日程確定',finish:'面接実施',follow:'フォロー記録',message:'本人へ連絡',create:'実施回を作成',enroll:'名簿登録',remove:'名簿修正',open:'受付開始',close:'締切',plan:'改善策を保存',reminder:'再案内を記録'};
 return `<details class="panel noPrint activity"><summary>この担当アカウントの操作履歴（直近80件）</summary>${state.logs?.length?table(['日時','操作','受検ID'],state.logs.map(x=>[when(x.stamp),h(labels[x.action]),h(x.ref||'—')])):'<small>操作の記録はまだありません。</small>'}</details>`;
}
function searchTools(admin){
 const list=admin?['すべて','未提出','再案内なし','再案内済み','提出済み']:['すべて','高ストレス候補','下書き','再確認'];
 return `<div class="toolbar"><input id="search" type="search" aria-label="受検ID・区分を検索" placeholder="受検ID・${h(state.r.axis)}を検索" value="${h(query)}"><select id="stage" aria-label="絞り込み">${optionList(list,stageFilter)}</select></div>`;
}
function rosterMatching(p){
 if(query&&!((p.ref+' '+p.team).toLowerCase().includes(query.toLowerCase())))return false;
 return stageFilter==='すべて'||({'未提出':!p.submitted,'再案内なし':!p.submitted&&!p.times,'再案内済み':!p.submitted&&p.times,'提出済み':p.submitted,'高ストレス候補':p.candidate,'下書き':p.draft,'再確認':p.task&&p.task!=='対応済'})[stageFilter];
}
function rosterTable(){
 const {roster,r}=state,setup=r.stage==='準備中',open=r.stage==='受付中'&&!state.expired;
 const list=roster.filter(rosterMatching);
 return `<small role="status">${list.length} / ${roster.length} 人を表示</small>${list.length?table(['受検ID',r.axis,'受検状況',...(setup?['修正']:['再案内',...(open?['操作']:[])])],list.map(p=>[h(p.ref),h(p.team),pill(p.submitted?'提出済み':p.issued?'未提出':'コード未発行',p.submitted?'':'sand'),...(setup?[btn('removeAsk','外す','slim',p.ref)]:[p.reminder?when(p.reminder)+'（'+p.times+'回）':'—',...(open?[p.issued&&!p.submitted?btn('remind','再案内を記録','slim',p.ref):'—']:[])])])):'<p>該当者はいません。</p>'}`;
}
function trend(){
 const {groups,comparison:prev,screened,extraStats}=state;
 if(!groups.length)return '';
 const current=groups[0];
 return `<div class="trend"><div class="line wrap"><h3>全体の振り返り</h3>${pill('受検者 '+current.n+'人')}</div>
 <p>${prev?'比較先　'+h(prev.name)+'（'+prev.whole.n+'人・'+prev.size+'項目）':'比較先がないため、今回の値を表示します。'}</p>
 <div class="trendcards">${metrics.map(([k,title,min,max])=>{
   const change=prev?+(current[k]-prev.whole[k]).toFixed(1):0;
   return `<div><small>${title}</small><strong>${current[k].toFixed(1)}</strong> 点
   <progress aria-label="今回の平均" value="${current[k]-min}" max="${max-min}"></progress>
   ${prev?`<progress aria-label="比較先の平均" class="past" value="${prev.whole[k]-min}" max="${max-min}"></progress><small>前回 ${prev.whole[k].toFixed(1)}　${pill((change>0?'+':'')+change.toFixed(1)+'点',change>0?'sand':'')}</small>`:''}</div>`}).join('')}</div>
 <small>${prev?'緑が今回、灰色が比較先です。受検者の構成は異なる場合があります。':''}各領域の最小点から最大点を示し、右に伸びるほど負担が大きい方向です。</small>
 <p>高ストレス該当　${screened?screened.count+'人（'+screened.percent+'%）':'少人数保護のため非表示'}</p>
 ${extraStats?.length?'<h3>追加アンケートの肯定回答</h3>'+extraStats.map(x=>`<p>${h(x.title)}　<b>${x.n?x.percent+'%（回答 '+x.n+'人）':'回答が10人未満のため非表示'}</b></p>`).join('')+'<small>「そう思う」「ややそう思う」の合計。無回答を除きます。</small>':''}</div>`;
}
function planForm(){
 if(!state.groups.length)return '';
 const d=state.plan||{};
 return `<section class="panel"><div class="line wrap"><h2>職場の改善を一つ決める</h2>${d.goal?pill(d.done?'振り返り済み':d.deadline<state.today?'振り返り期限超過':'進行中',d.done?'':'sand'):''}</div>
 <p>個人の情報を含めず、次の会議で確認できる取り組みを記録します。</p>
 <form id="plan"><label>取り組み<input name="goal" required maxlength="160" placeholder="例　月末の業務集中を減らすため、週ごとに分担を見直す" value="${h(d.goal)}"></label><div class="columns"><label>担当部署<input name="owner" required maxlength="38" value="${h(d.owner)}"></label><label>振り返り日<input name="deadline" type="date" required value="${h(d.deadline)}"></label></div>
 <div class="line wrap"><label class="agree"><input type="checkbox" name="done" ${d.done?'checked':''}>振り返りを終えた</label><button class="primary">改善策を保存</button></div></form></section>`;
}
function workQueue(){
 const {r,rows}=state;
 return {
  '確認待ち':p=>p.sent&&!p.released,
  '面接調整':p=>p.visit&&p.visit!=='実施済',
  '要返信':p=>p.pendingReply,
  'フォロー':p=>p.task&&p.task!=='対応済',
  '通知済み':p=>p.released,
  '全員':()=>true
 };
}
function taskRank(p){
 if(p.deadline&&p.deadline<=state.today)return 0;
 if(p.pendingReply)return 1;
 if(p.visit==='希望あり')return 2;
 if(!p.released&&p.candidate)return 3;
 return 4;
}
function queue(){
 return state.rows.filter(workQueue()[filter]).filter(rosterMatching).sort((a,b)=>taskRank(a)-taskRank(b)||(a.deadline||'9999').localeCompare(b.deadline||'9999')||a.id-b.id);
}
function doctorTable(){
 const list=queue(),r=state.r;
 return `<div class="line wrap"><small>${list.length}人を表示　／　期限・返信・面接希望・判定候補を優先</small></div>
 ${list.length?table(['受検ID',r.axis,'判定','状況','対応期限','操作'],list.map(p=>{
 const status=p.pendingReply?'要返信':p.visit||(!p.sent?(p.issued?'未提出':'コード未発行'):p.released?'通知済み':p.draft?'下書き':'確認待ち');
 let tools='';
 if(p.sent)tools=btn('detail',p.released?'詳細':'判定を確認','slim',p.id);
 else if(p.issued&&r.stage==='受付中'&&!state.expired){
  if(!p.started)tools+=btn('paper','紙を入力','slim',p.id);
  if(!(state.demo&&r.id===2&&p.ref==='M-101'))tools+=btn('reissueAsk','再発行','slim',p.id);
 }
 return [h(p.ref)+(p.source==='紙'?'　紙':''),h(p.team),p.released?pill(p.level==='normal'?'非該当':'高ストレス',p.level==='normal'?'':'sand'):p.sent?pill(p.candidate?'候補':'基準未満',p.candidate?'sand':''):'—',h(status)+(p.appointment?'<small>'+h(p.appointment)+'</small>':''),p.deadline?pill(p.deadline,p.deadline<=state.today?'sand':''):h(p.task||'—'),'<div class="actions">'+(tools||'—')+'</div>'];
 })):`<p>該当する方はいません。${filter==='確認待ち'?'「全員」から紙の回答を入力できます。':''}</p>`}`;
}
function clinical(){
 if(detail)return caseView();
 const {r,rows}=state,match=workQueue(),n=k=>rows.filter(match[k]).length;
 const count=rows.filter(p=>p.level&&p.level!=='normal').length,all=rows.filter(p=>p.released).length;
 const open=r.stage==='受付中'&&!state.expired,unused=rows.filter(p=>!p.sent&&!p.issued).length;
 const visits=rows.filter(x=>x.visit),complete=visits.filter(x=>x.visit==='実施済').length;
 const late=rows.filter(p=>p.deadline&&p.deadline<=state.today).length;
 const head=unused&&open?nextUp('受検コードを発行','未発行の'+unused+'人に個別の案内を用意できます。',btn('issueAsk','受検コードを発行','primary')):n('要返信')?nextUp('本人からの連絡を確認','返信が必要なメッセージが'+n('要返信')+'件あります。',btn('filter','要返信を見る','primary','要返信')):late?nextUp('フォローの期限を確認',late+'人の対応期限が本日までです。',btn('filter','フォローを見る','primary','フォロー')):'';
 return `${head}<section class="panel dashboard"><div class="line wrap"><h2>対応状況</h2>${pill('実施者のみ')}</div>
 ${kpis([['確認待ち',n('確認待ち'),'人'],['高ストレス該当',count,'人'],['面接希望',visits.length,'人'],['面接済み',complete,'人']])}
 <small>判定確定 ${all}人中、該当 ${count}人${all?'（'+Math.round(100*count/all)+'%）':''}　／　面接希望は調整中・実施済みを含みます。</small></section>
 <nav class="pills">${Object.keys(match).map(k=>btn('filter',k+' <b>'+n(k)+'</b>',filter===k?'selected':'',k)).join('')}</nav>
 <section class="panel"><div class="line wrap"><h2>${h(filter)}</h2>${searchTools(false)}</div><div id="matches">${doctorTable()}</div></section>
 ${activity()}${source}`;
}
function followPanel(){
 const f=detail.follow||{};
 return `<section class="panel noPrint"><div class="line wrap"><h2>フォロー記録</h2>${pill('実施者のみ','sand')}</div>
 <p>本人や企業に表示されない業務メモです。未完了の方は「フォロー」に残ります。</p>
 <form id="follow"><div class="columns"><label>状況<select name="status">${optionList(['未対応','対応中','対応済'],f.status)}</select></label><label>次の対応期限<input type="date" name="due" value="${h(f.due)}"></label></div>
 <label>話題<select name="topic"><option value="">未選択</option>${optionList(['仕事の負担','休息・睡眠','周囲の支援','その他'],f.topic)}</select></label>
 <label>業務メモ<input name="note" type="text" maxlength="500" placeholder="例　次回の面談候補日を確認" value="${h(f.note)}"></label>
 <div class="line wrap"><small>${f.at?'最終保存　'+when(f.at):'架空の内容だけを入力してください。'}</small><button class="primary">記録を保存</button></div></form></section>`;
}
function draftForm(){
 const d=detail.draft||{};
 return `<form id="publish"><div class="line wrap"><h2>本人への通知</h2>${d.at?pill('下書き保存済み'):''}</div>
 <label>実施者の判断<select name="level" required><option value="">選択してください</option>${Object.entries(levels).filter(([k])=>detail.scores.candidate?k!=='normal':k==='normal').map(([k,t])=>`<option value="${k}" ${d.level===k?'selected':''}>${t}</option>`).join('')}</select></label>
 <div class="line"><b>本人へのコメント</b>${btn('phrase','判断に合う文例を挿入','slim')}</div>
 <input aria-label="本人へのコメント" required name="message" value="${h(d.message)}" placeholder="本人へのメッセージを入力" maxlength="280">
 <label class="agree"><input type="checkbox" required name="agree">受検ID ${h(detail.ref)} の判定と文面を確認しました。公開後は変更できません。</label>
 <div class="actions wrap"><button class="primary">確定して本人に公開</button>${btn('draft','下書き保存','slim')}</div>
 <label class="agree"><input type="checkbox" name="requeue" ${requeue?'checked':''}>公開後に次の確認待ちを開く</label></form>`;
}
function additions(){
 const {r}=state;
 if(!r.questions.length)return '';
 return `<details><summary>追加設問（判定対象外）</summary>${r.questions.map((x,i)=>`<p>${h(x)}<br>${h(optLabels[(detail.extra||[])[i]-1]||'無回答')}</p>`).join('')}</details>`;
}
function paperForm(id){
 const p=state.rows.find(x=>x.id===id),r=state.r;
 confirmPaper=null;
 dialog('紙の回答を登録',`<form id="paper"><p>受検ID　<b>${h(p.ref)}</b>　／　${r.size}問</p>
 <input type="hidden" name="paperId" value="${id}"><label>選択肢を左から1〜4で入力<textarea rows="4" required name="raw" aria-label="紙の回答" placeholder="番号順に入力。改行、空白、カンマ区切り可"></textarea></label>
 <small id="paperCount" role="status">0 / ${r.size}問</small>
 ${r.questions.map((title,i)=>`<label>${h(title)}<select name="extra${i}"><option value="">回答なし</option>${optLabels.map((x,j)=>`<option value="${j+1}">${x}</option>`).join('')}</select></label>`).join('')}
 <div id="paperCheck"></div><button class="primary">原票と照合する</button></form>`);
}
async function paperSubmit(f,data){
 const raw=data.raw.replace(/[\s,、，]/g,''),id=Number(data.paperId);
 if(!/^[1-4]+$/.test(raw)||raw.length!==state.r.size)throw Error('1〜4の数字で、全問分を入力してください。');
 if(confirmPaper!==raw){
  confirmPaper=raw;
  $('#paperCheck').innerHTML='<details open><summary>原票と照合</summary>'+[...raw].map((v,i)=>`<div class="line row"><span>${i+1}　${h(prompts[i].prompt)}</span><b>${h(prompts[i].choices[v-1])}</b></div>`).join('')+'</details><label class="agree"><input type="checkbox" required name="agree">原票と照合済みです。登録後は修正できません。</label>';
  f.querySelector('button').textContent='確認待ちに登録';return;
 }
 if(!data.agree)throw Error('原票の確認が必要です。');
 const extra=state.r.questions.map((_,i)=>Number(data['extra'+i])||null);
 await api('paper',{raw,id,extra,confirm:true});modal.close();clearTools();filter='確認待ち';await refresh();notice('紙回答を登録しました。');
}
function redrawList(){
 const box=$('#matches');if(box)box.innerHTML=state.role==='admin'?rosterTable():doctorTable();
}
document.addEventListener('input',e=>{
 if(e.target.id==='search'){query=e.target.value.trim();redrawList()}
 if(e.target.id==='stage'){stageFilter=e.target.value;redrawList()}
 if(e.target.name==='raw'){
  confirmPaper=null;$('#paperCheck').innerHTML='';$('#paperCount').textContent=e.target.value.replace(/[\s,、，]/g,'').length+' / '+state.r.size+'問';
  $('#paper button').textContent='原票と照合する';
 }
});
async function updateDetail(op,data){
 const id=detail.id;
 await api(op,{id,rev:detail.rev,...data});
 const fresh=await api('detail',{id});
 state=await api('state');detail=fresh;render();
}
function noteBeforeLeave(){
 const f=$('#publish');
 return f&&((f.elements.level.value!==(detail.draft?.level||''))||(f.elements.message.value!==(detail.draft?.message||'')));
}
async function extraAction(op,v){
 switch(op){
 case 'fillExtras':{
  const examples=['忙しいとき、周囲に応援を頼みやすい','自分の仕事にやりがいを感じる','体調に合わせて仕事の進め方を調整できる'];
  examples.forEach((x,i)=>{const input=$('#create [name=add'+(i+1)+']');if(!input.value)input.value=x});return;
 }
 case 'skipOne':return saveExtra(Number(v),null);
 case 'remind':{
  const list=state.roster.filter(p=>!p.submitted&&p.issued&&(v?p.ref===v:rosterMatching(p)));
  if(!list.length)return notice('表示中にコード発行済みの未提出者はいません。');
  reminded=list.map(p=>p.ref);
  dialog('再案内の記録',`<p>${reminded.length}人分の記録を追加します。メールは送信されません。別途案内した方だけを記録してください。</p><small>${h(reminded.slice(0,20).join('、'))}${reminded.length>20?' ほか':''}</small>${inviteBlock("modalIntro")}${btn('doRemind','案内済みとして記録','primary wide')}`);return;
 }
 case 'doRemind':await api('reminder',{refs:reminded,confirm:true});modal.close();await refresh();notice('再案内の記録を保存しました。');return;
 case 'copyText':return copyValue((modal.open?modal:document).querySelector('#'+v).value);
 case 'linkCopy':return copyValue(v);
 case 'paper':return paperForm(Number(v));
 case 'phrase':{
  const f=$('#publish'),level=f.elements.level.value;
  if(!level)return notice('実施者の判断を先に選択してください。');
  if(f.elements.message.value.trim())return confirmBox('コメントを置き換えますか？',h(templateMessages[level]),'replacePhrase','文例を使う');
  f.elements.message.value=templateMessages[level];return;
 }
 case 'replacePhrase':modal.close();$('#publish').elements.message.value=templateMessages[$('#publish').elements.level.value];return;
 case 'draft':{
  const f=$('#publish');requeue=f.elements.requeue.checked;
  await updateDetail('draft',{level:f.elements.level.value,message:f.elements.message.value});notice('下書きを保存しました。本人にはまだ表示されません。');return;
 }
 case 'discard':modal.close();return refresh();
 }
}
async function extraForm(f,data){
 switch(f.id){
 case 'paper':return paperSubmit(f,data);
 case 'plan':await api('plan',{...data,done:!!data.done,rev:state.plan?.rev||0});await refresh();notice('改善策を保存しました。');$('#plan')?.scrollIntoView({block:'center'});return;
 case 'follow':case 'message':{
  if(state.role==='worker'){await api('message',{...data,rev:state.rev});await refresh()}
  else{
   if(noteBeforeLeave()){
    const form=$('#publish');await api('draft',{id:detail.id,rev:detail.rev,level:form.elements.level.value,message:form.elements.message.value});
    detail.rev+=1;
   }
   await updateDetail(f.id,data);
  }
  notice(f.id==='follow'?'フォロー記録を保存しました。':'メッセージを保存しました。');$('#'+f.id)?.scrollIntoView({block:'center'});return;
 }
 }
}


