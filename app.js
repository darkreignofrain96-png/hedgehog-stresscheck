'use strict';
const $=s=>document.querySelector(s),root=$('#root'),modal=$('#modal');
let state=null,tag='',tab='',page=0,detail=null,filter='確認待ち',busy=false,timer,latency;
const h=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const when=x=>new Date(x).toLocaleString('ja-JP',{timeZone:'Asia/Tokyo',year:'numeric',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'});
const roles={worker:'受検者',admin:'企業管理者',review:'実施者'};
const levels={offer:'高ストレスに該当・医師面接を推奨',high:'高ストレスに該当・面接の勧奨なし',normal:'高ストレスには該当しません'};
const prompts=FORM_SECTIONS.flatMap(s=>s.items.map((x,i)=>({...x,key:s.key,section:s.title,idx:i+1})));
const icons={person:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M4 21a8 7 0 0 1 16 0',chart:'M4 3v17h17 M9 15v-4 M14 15V6 M19 15V9',check:'m5 12 5 5L20 7',paper:'M6 3h12v18H6z M9 8h6 M9 12h6 M9 16h3',lock:'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3 M12 14v3',arrow:'M4 12h16m-6-6 6 6-6 6',plus:'M12 5v14M5 12h14',heart:'M12 20 3.7 12C-2 5 7 0 12 7c5-7 14-2 8.3 5z',clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',down:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5'};
function icon(k){return `<svg width="20" height="20" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[k]}"/></svg>`}
function scene(){return `<svg class="scene" aria-hidden="true" viewBox="0 0 370 185">
<circle cx="250" cy="76" r="60" fill="#f9d792"/><path d="M0 155Q65 87 142 127T365 135V185H0" fill="#b5d9c7"/>
<path d="M192 185Q266 112 370 122V185" fill="#79b5a1"/>
<path d="M78 155Q79 89 110 57M78 138l-24-25M82 121l30-26M89 92 80 70M310 156Q311 114 290 88m19 42 15-24" stroke="#307c68" stroke-width="3" fill="none"/>
<g fill="#488e76"><ellipse cx="51" cy="109" rx="22" ry="9" transform="rotate(37 51 109)"/><ellipse cx="113" cy="95" rx="20" ry="9" transform="rotate(-36 113 95)"/><ellipse cx="80" cy="65" rx="19" ry="9" transform="rotate(65 80 65)"/><ellipse cx="113" cy="53" rx="22" ry="10" transform="rotate(-38 113 53)"/><ellipse cx="290" cy="86" rx="16" ry="8" transform="rotate(54 290 86)"/><ellipse cx="325" cy="106" rx="15" ry="7" transform="rotate(-55 325 106)"/></g>
<ellipse cx="198" cy="164" rx="88" ry="9" fill="#87bca4"/><path d="M120 151 103 137l15-5-14-18 18 1-6-20 18 6-1-21 17 9 4-20 13 12 10-18 9 15 14-15 4 17 19-9-1 17 18-1-8 43-24 28z" fill="#245851"/>
<path d="M130 148Q182 137 203 101Q218 82 239 104L278 132Q263 160 212 160H156Q137 158 130 148" fill="#fff5db"/>
<circle cx="216" cy="106" r="11" fill="#fff4d6"/><circle cx="216" cy="106" r="6" fill="#e9b69a"/><circle cx="242" cy="119" r="4.1" fill="#173f40"/><ellipse cx="233" cy="131" rx="9" ry="5" fill="#edb195"/><circle cx="278" cy="132" r="6" fill="#163e3d"/>
<path d="M251 139q5 6 11 0M157 158l-4 5m74-5 3 5" fill="none" stroke="#224645" stroke-width="4" stroke-linecap="round"/>
<path d="M143 116l5 6m-16 6 5 6m29-32 5 6m6 10 5 6m7-35 5 6" stroke="#9fd0b9" stroke-width="4" stroke-linecap="round"/></svg>`}
const btn=(op,text,cl='',value='')=>`<button type="button" class="${cl}" data-action="${op}" data-val="${h(value)}">${text}</button>`;
const pill=(s,c='')=>`<span class="pill ${c}">${h(s)}</span>`;
function notice(s){const t=$('#toast');t.textContent=s;t.hidden=false;clearTimeout(timer);timer=setTimeout(()=>t.hidden=true,4500)}
function dialog(title,html){modal.innerHTML=`<div class="line"><h2 id="dt">${title}</h2>${btn('cancel','閉じる','quiet')}</div>${html}`;modal.showModal()}
function confirmBox(title,body,op,label){dialog(title,`<p>${body}</p><div class="actions">${btn('cancel','戻る')}${btn(op,label,'primary')}</div>`)}
function api(op,extra={}){return demoApi(op,extra)}
function reset(){clearTools();clearTimeout(timer);$('#toast').hidden=true;$('#toast').textContent='';state=detail=null;tab=tag='';page=0;filter='確認待ち';clearTimeout(latency);modal.close();modal.innerHTML='';render()}
async function refresh(rid=state?.r?.id){state=await api('state',{rid});detail=null;render()}
function render(stay=false){
 const u=state;
 root.innerHTML=`<header><div class="line bar"><div class="brand"><span class="mark">✳</span><div>ヘッジホッグ<small>ストレスチェック運営室</small></div></div><div class="actions">${u?pill(roles[u.role]):''}${btn('help','使い方','quiet')}${u?btn('logout','入口に戻る','slim'):''}</div></div></header>
 ${!u?lobby():`<main class="${u.role==='worker'?'worker':'staff'}"><div class="line meta"><small>${h(u.r?.name||'ストレスチェック')} ${u.ref?'　／　'+h(u.ref):''}</small>${pill(u.demo?'体験用・架空データ':'専用コード・架空データ','sand')}</div>${u.role==='worker'?worker():staff()}</main>`}
 <footer>${icon('lock')} 架空データ専用　／　役割を切り替えても、再読み込みするまで入力内容が残ります。</footer>`;
 if(!stay)window.scrollTo(0,0);
}
const source=`<details class="source"><summary>調査票の出典・採点について</summary>労働省「作業関連疾患の予防に関する研究」ストレス測定研究グループ（2000）。新職業性ストレス簡易調査票は川上憲人研究班「労働者のメンタルヘルス不調の第一次予防の浸透手法に関する調査研究」平成23年度総括・分担研究報告書（2012）。<br><a target="_blank" rel="noreferrer" href="${FORM_PDFS.ja}">57項目の原票</a>　<a target="_blank" rel="noreferrer" href="${FORM_PDFS.ja80}">80項目の原票</a>　<a target="_blank" rel="noreferrer" href="https://www.mhlw.go.jp/content/11300000/001671531.pdf#page=46">厚労省マニュアルの選定例</a>。80項目版でも判定候補の計算は共通のA〜Cのみです。</details>`;
function pages(){
 const list=[];let start=0;
 for(const s of FORM_SECTIONS){
  if(start>=state.r.size)break;
  for(let j=0;j<s.items.length;j+=4)list.push({s,start:start+j,end:start+Math.min(s.items.length,j+4)});
  start+=s.items.length;
 }return list;
}
function worker(){
 const {r,answers:a,sent,released,expired}=state;
 if(released)return steps(['回答','提出','判定確認','結果'],3)+result()+conversation(state);
 if(sent)return steps(["回答","提出","判定確認","結果"],2)+`<section class="panel welcome">${scene()}<h1>回答を受け付けました</h1><p>提出日時　${when(sent)}</p><p>「入口に戻る」から「実施者として確認」を開き、受検ID ${h(state.ref)} の判定を体験してください。</p>${btn('logout','入口に戻る','primary')}</section>`;
 if(expired||r.stage!=='受付中')return '<section class="panel"><h1>回答期間外です</h1><p>窓口　'+h(r.contact)+'</p></section>';
 const count=a.filter(Boolean).length,n=r.size;
 if(tab!=='answer')return steps(['回答','提出','判定確認','結果'],0)+`<section class="panel welcome">${scene()}<span class="kicker">${n}項目${r.questions.length?" ＋ 任意"+r.questions.length+"問":""}　／　${h(r.due)} まで</span>
 <h1>${count?'続きから始めましょう':'今のご自身を振り返ってみましょう'}</h1>
 <p>${count?count+'問まで保存済みです。前の回答も見直せます。':'それぞれの質問で、一番近いものをひとつ選びます。'}<br>途中の回答は、このタブを再読み込みするまで残ります。</p>
 <div class="hint">${icon('lock')}<div>提出後に実施者画面で確認できます。<br>企業管理者には個人の回答や判定は表示されません。</div></div>
 ${btn('begin',(count?'続きから回答する':'回答を始める')+icon('arrow'),'primary wide')}${btn('sampleAnswers','未回答の設問に架空の回答例を入れる','wide')}
 <small>受検は任意です。架空の内容でお試しください。<br>問い合わせ　${h(r.contact)}</small></section>${source}`;
 const ps=pages(),cur=ps[page];if(page===ps.length&&r.questions.length)return extraScreen();
 const progress=`<div class="line"><b>${count} / ${n} 問</b><span id="saved" role="status">${icon('check')} ${count?'保存済み':'自動保存'}</span></div><progress max="${n}" value="${count}"></progress>`;
 if(!cur)return `<section class="panel">${progress}<h1>回答の確認</h1><p>「見直す」で前の質問に戻れます。提出後の変更はできません。</p>${ps.map((x,i)=>`<div class="line row"><span>${x.start+1}〜${x.end}　${h(x.s.title)}</span>${btn('page','見直す','slim',i)}</div>`).join('')}${r.questions.length?`<div class="line row"><span>任意設問（${state.extra.filter(Boolean).length}問回答）</span>${btn('page','見直す','slim',ps.length)}</div>`:''}${btn('submitAsk','回答を提出する','primary wide')}</section>`;
 const group=a.slice(cur.start,cur.end);
 return `<section class="question"><div class="qtitle">${progress}<div class="segments">${FORM_SECTIONS.slice(0,n===57?4:8).map(v=>`<span class="${v.key===cur.s.key?'current':v.key<cur.s.key?'finished':''}">${v.key}</span>`).join('')}</div><h1><span class="letter">${cur.s.key}</span>${h(cur.s.title)}</h1><small>最もあてはまるものを、ひとつ選んでください。</small></div>
 ${prompts.slice(cur.start,cur.end).map((x,j)=>`<fieldset><legend><em>${String(cur.start+j+1).padStart(2,'0')}</em>${h(x.prompt)}</legend>
 <div class="choices">${x.choices.map((t,i)=>`<label><input type="radio" name="q${cur.start+j}" value="${i+1}" ${a[cur.start+j]===i+1?'checked':''}><span>${h(t)}</span></label>`).join('')}</div></fieldset>`).join('')}
 <div class="line bottom">${btn('page','戻る','',page-1)}${btn('pause','中断する','quiet')}${btn('page',(page===ps.length-1?r.questions.length?'任意設問へ':'回答を確認':'次へ')+icon('arrow'),'primary',page+1)}</div>
 <small class="center">${page+1} / ${ps.length} ページ　・　このページの残り ${group.filter(x=>!x).length} 問</small></section>${source}`;
}
const metrics=[['a','仕事の負担',17,68],['b','心身のストレス反応',29,116],['c','周囲の支援の乏しさ',9,36]];
function bars(scores){
 return metrics.map(([k,title,min,max])=>`<div class="metric"><div class="line"><b>${k.toUpperCase()}　${title}</b><span><strong>${scores[k]}</strong> / ${max}点</span></div><progress value="${scores[k]-min}" max="${max-min}"></progress></div>`).join('')+'<small>棒は各領域の最低点から最高点までを示します。右に伸びるほど負担が大きい方向です。全国平均との差や診断を示すものではありません。</small>';
}
function visitHtml(v){
 return `<h3>面接の状況　${pill(v.status)}</h3><p>希望　${h(v.wish)}<br>${v.date?'面接日　'+h(v.date)+' '+h(v.time)+'　'+h(v.place):'実施者が日程を調整します。確定後、この画面で確認できます。'}</p>`;
}
function result(){
 const {r,review,visit,scores,released}=state;
 return `<section class="panel result"><div class="line"><span class="kicker">${icon('lock')} 体験用・架空の結果　／　${when(released)}</span>${btn('print','印刷・PDF保存','slim')}</div><h1>あなたのストレスチェック結果</h1>
 <div class="hint ${review.level==='normal'?'':'warm'}">${icon('heart')}<div><b>${levels[review.level]}</b><br>${h(review.message)}</div></div><p>結果は回答時点の目安です。気がかりなことは、判定にかかわらず窓口へご相談ください。</p>
 ${visit?visitHtml(visit):review.level==='offer'?btn('requestAsk','医師との面接を希望する'+icon('arrow'),'primary wide'):''}
 <small>相談窓口　${h(r.contact)}</small></section>
 <section class="panel"><h2>3つの領域を振り返る</h2>${bars(scores)}${btn('criteria','判定の仕組みを見る','quiet noPrint')}</section>${source}`;
}
function staff(){
 const {role,rounds,r}=state,admin=role==='admin';
 const title=admin?'実施状況':'判定と面接';
 const header=`<div class="line wrap"><h1>${title}</h1><div class="actions wrap">
 ${r?`<select aria-label="実施回" id="round">${rounds.map(v=>`<option value="${v.id}" ${v.id===r.id?'selected':''}>${h(v.name)}（${v.stage}）</option>`).join('')}</select>`:''}
 ${admin?btn('pricing','料金試算','slim')+btn('create',icon('plus')+'実施回を作成','primary'):''}</div></div>`;
 if(!r)return header+'<section class="panel">'+(admin?'実施回を作成し、架空の受検IDと集計区分を登録してください。':'企業管理者による実施回の作成をお待ちください。')+'</section>';
 return header+`<div class="line wrap"><span class="actions wrap">${pill(r.stage)} ${r.size}項目${r.questions.length?" ＋ 任意"+r.questions.length+"問":""}　／　締切 ${r.due} ${state.expired&&r.stage!=='締切済'?'（期限経過）':''}</span>${btn('refresh','最新の状態に更新','quiet')}</div>`+(admin?adminScreen()+activity():clinical());
}
function table(head,body){return `<div class="scroll"><table><thead><tr>${head.map(t=>'<th>'+h(t)+'</th>').join('')}</tr></thead><tbody>${body.map(row=>'<tr>'+row.map((t,i)=>'<td data-label="'+h(head[i])+'">'+t+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`}
function kpis(data){return '<div class="kpis">'+data.map(([t,v,s])=>`<div><small>${t}</small><strong>${v}</strong>${s}</div>`).join('')+'</div>'}
function tabs(data,active){return '<nav>'+data.map(t=>btn('tab',t,t===active?'selected':'',t)).join('')+'</nav>'}
function adminScreen(){
 const {roster,r,totals:t,groups,reason,expired}=state;
 const percent=t.total?Math.round(t.sent*100/t.total):0,setup=r.stage==='準備中',open=r.stage==='受付中',closed=r.stage==='締切済';
 const screen=tab||(closed?'集団分析':setup?'名簿登録':'進捗');
 const unissued=roster.filter(x=>!x.issued&&!x.submitted).length;
 const lead=setup?'名簿の登録後に受付を開始してください。':open?(expired?'期限を過ぎました。提出状況を確認して締め切ってください。':unissued?'実施者に未発行分のコード発行を依頼してください。':'未提出の方には、受検が任意であることを添えてご案内ください。'):'集計内容を確認し、職場での改善に活用しましょう。';
 return `${steps(["名簿","受付","締切","分析"],setup?0:open?1:groups.length?3:2)}<section class="panel dashboard"><div class="line wrap"><h2>受検率　<strong>${percent}%</strong></h2>${pill('個人の回答・判定は非表示')}</div><progress max="${Math.max(1,t.total)}" value="${t.sent}"></progress>
 ${kpis([['対象',t.total,'人'],['提出済み',t.sent,'人'],['未提出',t.total-t.sent,'人'],['結果通知済み',t.published,'人']])}
 <div class="line wrap note"><span>${lead}</span>${setup&&t.total?btn('openAsk','受付を開始','primary'):open?btn('closeAsk','受付を締め切る'):''}</div></section>
 ${open?inviteBlock():''}${state.demo&&r.id===2&&open?btn('previous','集団分析の例を見る　前期 24人分 '+icon('arrow'),'quiet noPrint'):''}${tabs([setup?'名簿登録':'進捗','集団分析','報告用集計'],screen)}
 ${screen==='集団分析'?analytics()+planForm():screen==='報告用集計'?report():`<section class="panel">
 ${setup?`<h2>受検IDと${h(r.axis)}を登録</h2><p>名前を使わず、1人1行で入力してください。Excelの2列をそのまま貼り付けられます。受付開始までは「外す」で修正できます。</p>
 <form id="enroll"><textarea name="items" required rows="4" aria-label="名簿" placeholder="A001,${h(r.axis)}の値&#10;A002,${h(r.axis)}の値"></textarea>
 <small>見出し不要。IDは半角英数字から始め、英数字・ハイフン・下線で32文字まで。区分は40文字まで。合計2,000人まで。</small><div class="actions wrap">${btn('sample','例を入力')}<button class="primary">名簿に追加</button></div></form>`:''}
 <div class="line wrap"><h2>対象者一覧</h2>${!setup&&t.total>t.sent?btn('csvMissing',icon('down')+'未提出IDをCSV保存','slim'):''}</div>
 ${t.total?`<div class="line wrap listTools">${searchTools(true)}${open&&!expired?btn("remind","表示中の未提出者に再案内を記録","slim"):""}</div><div id="matches">${rosterTable()}</div>`:"<p>対象者はまだいません。</p>"}</section>`}`;
}
function analytics(){
 const {groups,reason,r}=state;
 return `<section class="panel"><div class="line wrap"><h2>集団分析</h2>${groups.length?btn('csvGroup',icon('down')+'集計CSV','slim'):''}</div>
 ${reason?'<div class="hint">'+h(reason)+'</div>':''}
 ${groups.length?`<p>受検者の領域別平均点です。高いほど負担が大きい方向です。</p>
 ${table(groupData()[0],groupData().slice(1).map(row=>row.map(h)))}
 ${trend()}${r.size===80?'<p>仕事への誇りは、80問目に「そうだ」「まあそうだ」と答えた割合です。</p>':''}
 <details><summary>改善の話し合いに使う問い</summary>仕事の負担が気になるときは、繁忙の時間帯や役割分担を見直せますか。周囲の支援では、困ったときの相談先が共有されていますか。職場で一つ決め、担当と振り返り日を記録しましょう。</details>`:''}
 <small>締切・全員の通知後、受検者10人以上で表示します。公式の仕事のストレス判定図や健康リスク値とは異なる記述集計です。</small></section>`;
}
function groupData(){
 const more=state.r.size===80;
 return [[state.r.axis,'受検者数','仕事の負担 A','心身の反応 B','支援の乏しさ C',...(more?['仕事への誇り']:[])],...state.groups.map(g=>[g.team,g.n,g.a,g.b,g.c,...(more?[g.pride+'%']:[])])];
}
function report(){
 const {totals:t,r,visits}=state;
 return `<section class="panel"><div class="line"><h2>報告用の集計メモ</h2>${btn('print','印刷・PDF保存','slim')}</div>
 <p>${h(r.name)}　／　${r.size}項目　／　${r.stage}</p>
 ${table(['項目','登録内容'],[['名簿登録者数',t.total+' 人'],['受検者数',t.sent+' 人'],['結果通知済み',t.published+' 人'],['医師面接の実施記録数',visits==null?'非表示・別途確認':visits+' 人']])}
 <p>面接数は、実施済みとそれ以外がそれぞれ10人以上のときだけ表示します。小集団や未確定の値をゼロとして転記しないでください。</p>
 <small>これは入力の補助資料です。実施者と実数、事業場情報、対象期間、集団分析の実施状況を照合し、公式の報告様式で手続きしてください。電子申請は送信しません。</small></section>`;
}
function caseView(){
 const {scores:s,answers:a,review:v,visit:w}=detail;
 return `<div class="caseColumns"><section class="panel"><div class="line wrap"><h2>受検ID　${h(detail.ref)}</h2>${btn('refresh','一覧に戻る','slim')}</div>
 <div class="hint ${s.candidate?'warm':''}"><div><b>数値基準　${s.candidate?'高ストレス候補':'非該当'}</b>　B ${s.b}点　／　A＋C ${s.a+s.c}点<br><small>B が77点以上、または B が63点以上かつ A＋C が76点以上。57・80項目に共通の領域で計算。</small></div></div>${btn('criteria','評価基準と面接の判断を確認','quiet')}
 ${bars(s)}${additions()}<details><summary>提出された回答を確認（${a.length}問）</summary>${a.map((x,i)=>`<div class="line row"><span>${i+1}. ${h(prompts[i].prompt)}</span><b>${h(prompts[i].choices[x-1])}</b></div>`).join('')}</details></section>
 <section class="panel">${v?`<h2>本人に通知済み</h2><p>${h(levels[v.level])}<br>${h(v.message)}</p>`:draftForm()}
 ${w?visitHtml(w):''}
 ${w?.status==='希望あり'?`<form id="schedule"><label>面接日<input type="date" name="date" required min="${state.today}"></label><label>時刻<input type="time" name="time" required></label><label>場所<input name="place" required maxlength="80"></label><button class="primary">日程を確定して本人に表示</button></form>`:w?.status==='日程確定'?btn('finishAsk','実施済みにする','primary'):''}</section></div>${v?conversation(detail):""}${followPanel()}${source}`;
}
function csv(name,data){
 const blob=new Blob(['\ufeff'+data.map(row=>row.map(s=>{let x=String(s);if(/^\s*[=+@-]/.test(x))x="'"+x;return '"'+x.replaceAll('"','""')+'"'}).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'});
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name+'_'+state.r.id+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
async function action(op,v){
 switch(op){
 case 'pricing':return priceBox();
 case 'help':return dialog('体験の流れ',`<p>「入口に戻る」で役割を切り替えます。再読み込みで初期状態に戻ります。</p><ol><li>「受検を始める」で架空の回答を提出します。</li><li>「実施者として確認」で M-101 を開き、面接の要否を判断して本人に公開します。</li><li>再び「受検を始める」で本人の結果を確認します。「結果を見てみる」では別の人の例が見られます。</li><li>「企業の運営を見る」から「集団分析の例を見る」を選ぶと前期の集計が開きます。</li></ol><p>実施回を新しく作るには、企業管理者が名簿を登録して受付を開始し、実施者が体験用コードを発行します。入口の「自分で発行した体験用コードを使う」からお試しください。</p><small>このデモでは誰でも全役割を操作できます。実在する方の情報や実際の相談は入力しないでください。印刷・ダウンロードしたファイルは端末に残ります。</small>`);
 case 'criteria':return criteriaBox();
 case 'sampleAnswers':{
  const answers=state.answers.map((x,j)=>x??(j<17?2:j<20?4:j<46?3:j<55?2:3));
  await api('save',{answers,extra:state.extra,rev:state.rev});await refresh();tab='answer';page=pages().length+(state.r.questions.length?1:0);break;
 }
 case 'demo':await api('login',{demo:v});return refresh();
 case 'logout':if(detail&&noteBeforeLeave())return confirmBox('判定の変更が未保存です','「戻る」で下書きを保存できます。保存せずにログアウトしますか？','logoutNow','ログアウト');
 case 'logoutNow':case 'pause':await api('logout');reset();return;
 case 'cancel':modal.close();return;
 case 'begin':tab='answer';page=pages().findIndex(p=>state.answers.slice(p.start,p.end).includes(null));if(page<0)page=pages().length;break;
 case 'page':{
  const n=Number(v),p=pages()[page];
  if(p&&n>page&&state.answers.slice(p.start,p.end).includes(null)){
   const missing=state.answers.indexOf(null,p.start);
   $('input[name="q'+missing+'"]').focus();return notice('質問 '+(missing+1)+' を選んでください。');
  }
  if(n<0)tab='';else page=n;break;
 }
 case 'previous':clearTools();tab='集団分析';return refresh(1);
 case 'submitAsk':return confirmBox('回答を提出しますか？','体験用の実施者画面に反映します。提出後の変更はできません。','submit','提出する');
 case 'submit':await api('submit',{answers:state.answers,extra:state.extra,rev:state.rev});modal.close();return refresh();
 case 'print':return window.print();
 case 'requestAsk':return dialog('面接の希望を伝える',`<form id="request"><p>このタブでの模擬申込みです。実際の医師への連絡や会社への正式な申出は行われません。</p><label>希望の曜日や時間帯<input name="wish" maxlength="80" required placeholder="例　火曜の午後"></label><label class="agree"><input type="checkbox" required>体験用の希望を登録します。</label><button class="primary">希望を登録する（体験）</button></form>`);
 case 'create':return dialog('新しい実施回',`<form id="create"><label>実施回名<input name="name" required maxlength="45" placeholder="例　あおば医院 2026年度"></label><label>調査票<select name="size"><option value="57">標準 57項目</option><option value="80">拡張 80項目</option></select></label><label>回答締切（日本時間・当日まで）<input name="due" type="date" required min="${state.today}"></label><label>本人向け相談窓口<input name="contact" required maxlength="80" placeholder="例　健康相談室（架空）"></label>${settingsFields()}<button class="primary wide">作成して名簿登録へ</button></form>`);
 case 'sample':$('textarea').value=Array.from({length:20},(_,i)=>'T'+(101+i)+','+(state.r.axis==='年代'?(i<10?'30代':'40代'):state.r.axis==='性別'?(i<10?'区分A':'区分B'):(i<10?'業務部':'総務部'))).join('\n');return;
 case 'removeAsk':return dialog('名簿から外しますか？',`<p>受検ID ${h(v)} を今回の名簿から外します。受付開始までは再登録できます。</p>${btn('remove','名簿から外す','primary',v)}`);
 case 'remove':await api('remove',{ref:v,confirm:true});modal.close();return refresh();
 case 'openAsk':return confirmBox('受付を開始しますか？','登録した名簿を確定します。開始後に実施者が受検コードを発行できます。','open','開始する');
 case 'closeAsk':return confirmBox('受付を締め切りますか？','未提出は'+(state.totals.total-state.totals.sent)+'人です。途中保存の方も回答できなくなります。締切は取り消せません。','close','締め切る');
 case 'open':case 'close':await api(op,{confirm:true});tab='';modal.close();return refresh();
 case 'tab':clearTools();tab=v;break;
 case 'filter':query='';stageFilter='すべて';filter=v;break;
 case 'csvMissing':return csv('未提出ID',[['受検ID',state.r.axis],...state.roster.filter(x=>!x.submitted).map(x=>[x.ref,x.team])]);
 case 'csvGroup':return csv('集団分析',groupData());
 case 'refresh':if(detail&&noteBeforeLeave())return confirmBox('未保存の変更があります','変更を残す場合は、戻って下書きを保存してください。','discard','保存せずに戻る');return refresh();
 case 'detail':detail=await api('detail',{id:Number(v)});break;
 case 'issueAsk':return confirmBox('未発行の方へコードを発行','コードの一覧は一度だけ表示します。必ずその場で保存し、各人には自分のコードだけを伝えてください。','issue','発行する');
 case 'reissueAsk':{
  const person=state.rows.find(x=>x.id===Number(v));
  dialog('受検コードの再発行',`<p>${h(person.ref)} の以前のコードは無効になり、ログイン中の画面も使えなくなります。保存済みの回答は残ります。新しいコードは一度だけ表示されます。</p>${btn('reissue','再発行する','primary',v)}`);return;
 }
 case 'reissue':case 'issue':{
  const {list}=await api(op,{id:Number(v),confirm:true});
  modal.close();await refresh();
  dialog('受検コード　'+list.length+'人分',`<p>コードをコピーして、同じタブの入口でお試しください。ページを再読み込みすると無効になります。</p>${btn('codes',icon('down')+'一覧をCSV保存','primary')}${invitationButtons(list)}`);
  modal.querySelector('[data-action="codes"]').onclick=()=>csv('取扱注意_受検コード',[['受検ID','コード'],...list.map(x=>[x.ref,x.code])]);return;
 }
 case 'finishAsk':return confirmBox('面接を実施済みにしますか？','実際に面接を終えた場合だけ記録してください。','finish','実施を記録');
 case 'finish':await api('finish',{id:detail.id,rev:detail.rev,confirm:true});modal.close();return refresh();
 default:return extraAction(op,v);
 }
 render();
}
async function formSubmit(f){
 const data=Object.fromEntries(new FormData(f)),op=f.id;
 if(op==='login'){await api(op,data);return refresh()}
 if(op==='create'){const questions=[data.add1,data.add2,data.add3].map(x=>x?.trim()).filter(Boolean);const {rid}=await api(op,{...data,questions,prior:Number(data.prior)||null,size:Number(data.size)});clearTools();modal.close();tab='';return refresh(rid)}
 if(op==='enroll'){const items=data.items.trim().split(/\r?\n/).filter(x=>x.trim()).map(x=>x.split(/[,\t、，]/).map(x=>x.trim()));await api(op,{items});clearTools();notice(items.length+'人を登録しました。');return refresh()}
 if(op==='request'){await api(op,{...data,agree:true,rev:state.rev});modal.close();return refresh()}
 if(op==='publish'||op==='schedule'){const id=detail.id;await api(op,{...data,id,rev:detail.rev,confirm:true});notice(op==='publish'?'本人の結果画面に公開しました。':'面接日程を登録しました。');requeue=op==='publish'&&!!data.requeue;await refresh();if(requeue){filter='確認待ち';stageFilter='すべて';query='';const next=queue()[0];if(next)detail=await api('detail',{id:next.id});render()}return}
 return extraForm(f,data)
}
function errorMsg(e){return e instanceof TypeError?'接続を確認し、画面を再読み込みしてください。':e.message}
async function task(fn){
 if(busy)return notice('処理中です。少しお待ちください。');
 busy=true;
 try{await fn()}catch(e){const msg=errorMsg(e);if(modal.open){let p=modal.querySelector('.error');if(!p){p=document.createElement('p');p.className='error';modal.append(p)}p.textContent=msg}else notice(msg)}
 finally{busy=false}
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-action]');if(b)task(()=>action(b.dataset.action,b.dataset.val));
});
document.addEventListener('submit',e=>{e.preventDefault();task(()=>formSubmit(e.target))});
document.addEventListener('change',e=>{
 const el=e.target;
 if(el.id==='round'&&noteBeforeLeave()){el.value=state.r.id;return notice('判定の下書きを保存するか、一覧に戻ってください。')}
 if(el.id==='round')return task(async()=>{clearTools();tab='';filter='確認待ち';await refresh(Number(el.value))});
 if(el.type!=='radio')return;if(el.name.startsWith('x'))return task(()=>saveExtra(Number(el.name.slice(1)),Number(el.value)));
 if(busy){render(true);return notice('保存中です。もう一度お選びください。')}
 task(async()=>{
  const a=state.answers.slice(),index=Number(el.name.slice(1));a[index]=Number(el.value);
  $('#saved').textContent='保存中…';
  try{
   const {rev}=await api('save',{answers:a,extra:state.extra,rev:state.rev});state.answers=a;state.rev=rev;
  }finally{
   render(true);
   if(state&&tab==='answer')$('input[name="q'+index+'"]:checked')?.focus({preventScroll:true});
  }
 });
});
modal.addEventListener('close',()=>{if(!modal.open)modal.innerHTML=''});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
render();
function criteriaBox(){
 dialog('高ストレスの評価と医師面接',`<p>標準57項目の合計点数法を使用します。点数が高いほど、仕事の負担や心身の反応が大きく、支援が少ない方向です。</p>
 <p><b>A</b>　仕事のストレス要因（17問）<br><b>B</b>　心身のストレス反応（29問）<br><b>C</b>　周囲のサポート（9問）</p>
 <div class="hint"><div><b>次のどちらかで高ストレス候補</b><br>① B が 77 点以上<br>② B が 63 点以上、かつ A＋C が 76 点以上</div></div>
 <p>厚労省の選定例です。満足度の2問、80項目版の追加23問、任意設問はこの計算に含みません。</p>
 <h3>面接は実施者が一人ずつ判断</h3><p>候補者ごとに実施者が医師面接の必要性を確認します。必要と判断された人が事業者に申し出ると、事業者は医師による面接指導を実施します。</p>
 <p>結果は診断ではありません。基準に届かなくても、不調や心配があれば産業保健スタッフや医療機関に相談できます。</p><a href="./criteria.pdf" target="_blank" rel="noreferrer">採点方法と判定例を開く（PDF） ↗</a>`)
}
function priceBox(){
 dialog('料金を試算する',`<p>Web実施代行　年1回・有資格の実施者込み（税込）</p>
 <label>対象人数（人）<input id="people" type="number" min="1" step="1" value="100"></label>
 <div class="columns"><label>医師面接の予定件数<input id="visits" type="number" min="0" step="1" value="0"></label><label>うち既存契約に含む件数<input id="covered" type="number" min="0" step="1" value="0"></label></div>
 <div id="amount" class="hint" aria-live="polite"></div>
 <small>50〜200人は基本料26,400円 ＋ 1人495円、上限74,800円です。医師の面接指導は1件24,200円、既存契約の対象分は追加0円です。試算による契約や請求は発生しません。</small>`);
 const update=()=>{
  const [n,v,k]=['people','visits','covered'].map(id=>$('#'+id).valueAsNumber);
  const box=$('#amount'),yen=x=>x.toLocaleString('ja-JP')+'円';
  if(![n,v,k].every(x=>Number.isSafeInteger(x)&&x>=0&&x<=999999)||!n||k>v){box.textContent='人数と件数を整数で入力してください。契約内の件数は面接件数までです。';return}
  if(n<50||n>200){box.textContent='この人数は個別にお見積もりします。';return}
  const a=Math.min(74800,26400+n*495),b=(v-k)*24200;
  box.innerHTML=`<div>実施代行　${yen(a)}<br>面接指導　${yen(b)}（追加 ${v-k} 件）<br><strong>合計　${yen(a+b)}</strong></div>`;
 };
 modal.querySelectorAll('input').forEach(el=>el.addEventListener('input',update));update();
}
