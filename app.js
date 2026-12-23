'use strict';
const $ = s => document.querySelector(s);
const main = $('#main'), modal = $('#modal'), dock = $('#dock');
const {sum, amount, initial, id, blank, item} = Estimate;
const key = 'avanti-estimate.demo.v1';
const clone = v => JSON.parse(JSON.stringify(v));
const e = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = num => Number(num).toLocaleString('ja-JP',{maximumFractionDigits:6,minimumFractionDigits:2});
const yen = n => '¥' + Number(n).toLocaleString('ja-JP');
const dateJP = d => d ? d.split('-').join('/') : '未定';
const types = ['オフィス','工場','店舗','倉庫','一戸建','マンション','アパート','その他'];
const icons = {
 edit:'<path d="M12 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-7M18 2l4 4L11 17l-5 1 1-5Z"/>',
 list:'<rect x="4" y="4" width="16" height="17" rx="2"/><path d="M8 2v4m8-4v4M8 11h8m-8 5h6"/>',
 layers:'<path d="m2 7 10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5"/>',
 user:'<circle cx="12" cy="7.5" r="4"/><path d="M4 21c0-9 16-9 16 0"/>',
 down:'<path d="m6 9 6 6 6-6"/>',
 plus:'<path d="M5 12h14M12 5v14"/>', minus:'<path d="M5 12h14"/>',
 save:'<path d="M4 3h12l5 5v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM8 3v6h8V3M7 21v-8h10v8"/>',
 print:'<path d="M6 8V3h12v5M6 17H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M18 12h1M6 14h12v7H6Z"/>',
 house:'<path d="m2 11 10-8 10 8M5 9v12h14V9M10 21v-7h4v7"/>',
 ruler:'<path d="M2 16 16 2l6 6L8 22ZM6 12l3 3m1-7 2 2m2-6 3 3"/>',
 copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h1"/>',
 bin:'<path d="M3 6h18M6 6l1 15h10l1-15M9 6V3h6v3m-5 4v7m4-7v7"/>',
 check:'<path d="m4 12 5 5L20 6"/>',
 close:'<path d="M5 5l14 14M5 19 19 5"/>',
 arrow:'<path d="m9 5 7 7-7 7"/>',
 money:'<path d="M5 3h14v18l-3-2-4 2-4-2-3 2ZM9 7l3 4 3-4m-3 4v5m-3-5h6m-6 3h6"/>',
 doc:'<path d="M5 2h9l5 5v15H5ZM14 2v6h5M9 12h6m-6 4h4"/>',
 window:'<rect x="3" y="3" width="18" height="18" rx="1"/><path d="M12 3v18M3 9h18"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',
 reset:'<path d="M3 4v6h6M3 10a9 9 0 1 1 1 7"/>',
 search:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.1"/>'
};
const icon = name => `<svg viewBox="0 0 24 24" class="ic ${name}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
const action = (op,text,ic,cls='',props='') => `<button type="button" data-do="${op}" class="${cls}" ${props}>${ic?icon(ic):''}${text}</button>`;
const smallBtn = (op,ic,title,disabled=false) => action(op,'',ic,'mini',`aria-label="${title}" title="${title}" ${disabled?'disabled':''}`);
const head = (title,ic,extra='') => `<div class="heading">${icon(ic)}<h2>${title}</h2>${extra}</div>`;
let db;
try { db=JSON.parse(localStorage.getItem(key)); } catch {}
if (!db?.current) db=initial();
let q=db.current, page='edit', activeRow=0, catalog='products', contactOpen=false, timer, onConfirm;
function toast(msg) {
  const t=$('#toast'); t.textContent=msg; t.classList.add('show');
  clearTimeout(timer); timer=setTimeout(()=>t.classList.remove('show'),2800);
}
function persist() {
  try { localStorage.setItem(key,JSON.stringify(db)); return true; }
  catch {toast('端末に保存できません。ブラウザの空き容量や設定をご確認ください。');return false;}
}
function mark() {
  db.dirty=true;
  const tag=$('#state'); if(tag) tag.textContent='編集中';
  persist();
}
function header() {
  const tabs=[['edit','見積作成','edit'],['list','見積一覧','list'],['master','マスター管理','layers']];
  $('#header').innerHTML=`<div class="bar wrap">
    <a href="#edit" data-do="edit" class="brand"><img src="./mark.svg" width="37" height="34" alt="">AVANTI</a>
    <nav>${tabs.map(([op,label,ic])=>action(op,label,ic,page===op?'chosen':'',page===op?'aria-current="page"':'')).join('')}</nav>
    <button class="profile" data-do="profile"><span class="demo">デモ</span><span class="avatar">${icon('user')}</span>${db.role}${icon('down')}</button>
  </div>`;
}
function view(next=page, scroll=true) {
  page=next; header(); dock.innerHTML='';
  main.className='wrap '+page;
  if(page==='edit') editor(); else if(page==='list') list(); else master();
  if(scroll) window.scrollTo(0,0);
}
function show(title,body,extra=''){
  modal.className=extra;
  modal.innerHTML=`<div class="dialogHead"><h2>${title}</h2>${smallBtn('close','close','閉じる')}</div>${body}`;
  modal.setAttribute('aria-label',title);
  if(!modal.open) modal.showModal();
  modal.scrollTop=0;
  document.body.classList.add('locked');
}
modal.addEventListener('close',()=>{document.body.classList.remove('locked');modal.innerHTML='';onConfirm=null;});
function ask(title,desc,ok,fn,red=false) {
  onConfirm=fn;
  show(title,`<div class="pad"><p>${desc}</p><div class="actions">${action('close','キャンセル')}${action('yes',ok,'',red?'danger':'primary')}</div></div>`);
}
const buttonPreview=()=>action('preview','印刷プレビュー','print','primary printBtn');
function editor() {
  const saved=db.quotes.some(x=>x.id===q.id);
  main.innerHTML=`<div class="titleRow">
    <h1>採寸見積書</h1><span class="status" id="state">${db.dirty?'編集中':saved?'保存済み':q.title?'サンプル':'新規'}</span>
    <div class="actions">${action('new','新規作成','plus','clean')}${action('save','保存','save')}${buttonPreview()}</div>
  </div>
  <div class="layout">
   <div class="stack">
    <section class="panel property">
      ${head('物件情報','house',`<span class="asideText">作成日　${dateJP(q.created)}</span>`)}
      <div class="properties">
        <label>物件名<input data-prop="title" maxlength="32" value="${e(q.title)}" placeholder="物件名を入力" autocomplete="off"></label>
        <label>建物種類<span class="select"><select data-prop="type"><option value="">選択</option>${types.map(t=>`<option ${q.type===t?'selected':''}>${t}</option>`).join('')}</select>${icon('down')}</span></label>
        <label>施工日<span class="date"><span id="dateText">${dateJP(q.scheduled)}</span>${icon('calendar')}<input aria-label="施工日" data-prop="scheduled" type="date" min="2000-01-01" max="2099-12-31" value="${e(q.scheduled)}"></span></label>
      </div>
      <details id="contact" ${contactOpen?'open':''}><summary>${icon('down')}所在地・連絡先</summary>
        <div class="properties">${[['address','所在地',44,'text'],['tel','電話番号',18,'tel'],['email','メールアドレス',48,'email']].map(([k,label,max,t])=>`<label>${label}<input type="${t}" data-prop="${k}" value="${e(q[k])}" maxlength="${max}" placeholder="任意" autocomplete="off"></label>`).join('')}</div>
      </details>
    </section>
    <section class="panel measures" id="measures"></section>
    <section class="panel" id="expenses"></section>
    <section class="panel">${head('備考','doc')}<textarea data-prop="note" rows="3" maxlength="120" aria-label="備考" placeholder="見積書に記載する内容を入力">${e(q.note)}</textarea></section>
   </div>
   <aside>
    <section class="panel totalCard">
      <div class="grand"><span>お見積金額（税込）</span><strong data-sum="total"></strong></div>
      <div class="totals">
        <div class="metrics"><div>${icon('window')}合計枚数<b data-sum="count"></b></div><div>${icon('ruler')}施工面積<b data-sum="area"></b></div></div>
        ${[['work','施工金額'],['extra','諸経費'],['sub','小計（税抜）'],['tax','消費税（10%）']].map(([k,l])=>`<div class="pair ${k}">${l}<b data-sum="${k}"></b></div>`).join('')}
      </div>
    </section>
    <div class="notice">${icon('info')}<span>デモ版のため、このブラウザ内にのみ保存されます。実際の個人情報は入力しないでください。</span></div>
   </aside>
  </div>`;
  dock.innerHTML=`<div class="bottom"><div>税込合計<strong data-sum="total"></strong></div>${buttonPreview()}</div>`;
  $('#contact').ontoggle=ev=>{ if(ev.target.isConnected) contactOpen=ev.target.open; };
  renderRows(); renderFees(); refresh();
}
function totals() {
  const t=sum(q);
  document.querySelectorAll('[data-sum]').forEach(el=>{
    const k=el.dataset.sum;
    el.textContent=k==='count'?t.count+' 枚':k==='area'?fmt(t.area)+' ㎡':yen(t[k]);
  });
}
function numeric(label,field,value,unit,limit=5,opts=''){
  return `<label>${label}<span class="unit"><input data-num="${field}" inputmode="numeric" pattern="[0-9]*" maxlength="${limit}" value="${e(value)}" placeholder="0" ${opts}><span>${unit}</span></span></label>`;
}
// Scaled elevation of a single pane with horizontal and vertical dimension guides.
function drawing(r) {
  const ratio=r.w && r.h ? Math.min(2.4,Math.max(.38,r.w/r.h)):.76;
  const w=Math.min(134,102*ratio), h=Math.min(102,134/ratio);
  const x=92-w/2,y=67-h/2;
  return `<svg viewBox="0 0 220 164" class="drawing" aria-label="窓の寸法 横 ${r.w||'未入力'} 縦 ${r.h||'未入力'} ミリ" role="img">
    <defs><linearGradient id="glass" x1="0" y1="1" x2="1" y2="0"><stop stop-color="#d4e9ed"/><stop offset="1" stop-color="#9dcdd7"/></linearGradient>
    <clipPath id="pane"><rect x="${x+4}" y="${y+4}" width="${w-8}" height="${h-8}"/></clipPath></defs>
    <g stroke="#55727a" stroke-width="1.4">
      <path fill="#bad0d2" d="M${x} ${y}l4 -3h${w}v${h}l-4 3Z"/>
      <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff"/>
      <rect x="${x+4}" y="${y+4}" width="${w-8}" height="${h-8}" fill="url(#glass)" stroke-width="1"/>
    </g>
    <g clip-path="url(#pane)" fill="#fff" opacity=".42"><path d="M90 0h24L4 150h-24ZM121 0h9L20 150h-9ZM160 0h42L92 150H50Z"/></g>
    <g stroke="#188375" stroke-width="1.05" fill="none">
     <path d="M${x} ${y+h+5}v15m${w} 0v-15M${x} ${y+h+15}h${w}m-4 -3 4 3-4 3M${x+4} ${y+h+12}l-4 3 4 3"/>
     <path d="M${x+w+9} ${y}h16m0 ${h}h-16M${x+w+20} ${y}v${h}m-3 -4 3 4 3-4M${x+w+17} ${y+4}l3 -4 3 4"/>
    </g>
    <g fill="#07695d" font-size="12" font-weight="bold" font-family="Arial" text-anchor="middle">
      <text x="92" y="${y+h+32}">W ${r.w||'—'}</text>
      <text x="${x+w+36}" y="65">H</text><text x="${x+w+36}" y="80">${r.h||'—'}</text>
    </g>
  </svg>`;
}
function activeFields(r) {
  const options=db.products.map(p=>`<option value="${p.id}" ${p.id===r.product&&p.name===r.material?'selected':''}>${e(p.name)}</option>`);
  if(r.material&&!db.products.some(p=>p.id===r.product&&p.name===r.material))
    options.unshift(`<option selected disabled>${e(r.material)}（保存時）</option>`);
  return `<div class="lineBody">
    <div class="rowForm">
      <label>施工場所<input data-row="place" placeholder="例　リビング" maxlength="12" value="${e(r.place)}"></label>
      <label>使用材料<span class="select"><select data-row="product"><option value="">材料を選択</option>${options.join('')}</select>${icon('down')}</span></label>
      ${numeric('横寸法（W）','w',r.w,'mm')}
      ${numeric('縦寸法（H）','h',r.h,'mm')}
      <label>枚数<span class="stepper">${smallBtn('minus','minus','枚数を減らす')}<input aria-label="枚数" data-num="count" inputmode="numeric" maxlength="2" value="${r.count}" placeholder="0">${smallBtn('plus','plus','枚数を増やす')}</span></label>
      ${numeric('平米施工単価','rate',r.rate,'円/㎡',6)}
    </div>
    <div id="diagram"></div>
  </div>
  <div class="lineTotal"><span>施工面積 <strong id="area"></strong></span><span>施工金額 <strong id="cost"></strong></span></div>`;
}
function renderRows() {
  const rows=q.rows, full=rows.length>=15;
  $('#measures').innerHTML=head('採寸明細','ruler',`<span class="counter">${rows.length} / 15</span>`)+
  rows.map((r,i)=>{
    const open=i===activeRow;
    return `<article class="line ${open?'expanded':''}" id="line${i}">
      <div class="lineTop">
        <button class="lineLabel" data-do="row" data-i="${i}" aria-expanded="${open}"><span class="num">${String(i+1).padStart(2,'0')}</span>
          <span class="lineName"><b ${open?'id="room"':''}>${e(r.place)||'施工場所を入力'}</b>${open?'':`<small>${e(r.material)||'材料未選択'}　${r.w||'–'} × ${r.h||'–'} mm　${r.count||0}枚</small>`}</span>
          ${open?'':`<strong>${yen(amount(r).cost)}</strong>${icon('down')}`}</button>
        ${open?`<div class="tools">${action('copy','複製','copy','clean',full?'disabled':'')}${smallBtn('remove','bin','この明細を削除')}${action('row',icon('down'),'','mini up',`data-i="${i}" aria-label="明細を閉じる"`)}</div>`:''}
      </div>${open?activeFields(r):''}</article>`;
  }).join('')+action('add',full?'施工場所は15件までです':'施工場所を追加',full?'':'plus','dashed',full?'disabled':'');
  refresh();
}
function refresh() {
  const r=q.rows[activeRow];
  if(r&&$('#diagram')){
    $('#diagram').innerHTML=drawing(r);
    $('#room').textContent=r.place||'施工場所を入力';
    $('#area').textContent=fmt(amount(r).area)+' ㎡';
    $('#cost').textContent=yen(amount(r).cost);
    $('.stepper .minus').closest('button').disabled=Number(r.count)<=1;
    $('.stepper .plus').closest('button').disabled=Number(r.count)>=99;
  }
  totals();
}
function renderFees(){
  $('#expenses').innerHTML=head('諸経費','money',action('chooseFees','項目を選択','plus','clean green'))+
   (q.fees.length?q.fees.map((f,i)=>`<div class="fee"><span>${e(f.name)}</span>${numeric('', 'fee', f.price, '円',7,`data-i="${i}" aria-label="${e(f.name)}の金額"`)}
   ${action('removeFee',icon('close'),'','mini',`data-i="${i}" aria-label="${e(f.name)}を外す"`)}</div>`).join(''):'<p class="hint">諸経費は選択されていません。</p>')+
   '<div class="pair feeSum">諸経費合計<b data-sum="extra"></b></div>';
}
function chooseFees(){
  const available=[...db.expenses,...q.fees.filter(f=>!db.expenses.some(x=>x.id===f.id))];
  show('諸経費を選択',`<form id="chooseFees"><div class="pad choices">${available.map(f=>{
     const old=q.fees.find(x=>x.id===f.id);
     return `<label><input type="checkbox" name="fees" value="${f.id}" ${old?'checked':''}><span>${e((old||f).name)}</span><b>${yen((old||f).price)}</b></label>`;
   }).join('')||'諸経費マスターに項目を登録してください。'}</div>
   <div class="foot"><span role="status"></span><button class="primary">選択を反映</button></div></form>`);
  $('#chooseFees').onsubmit=ev=>{
    ev.preventDefault();
    const ids=new FormData(ev.target).getAll('fees');
    if(ids.length>12) {ev.target.querySelector('.foot span').textContent='12項目まで選択できます'; return;}
    q.fees=ids.map(k=>({...q.fees.find(f=>f.id===k)||available.find(f=>f.id===k)}));
    modal.close();mark();renderFees();totals();
  };
}
function reveal(i) {
  activeRow=i; renderRows();
  if(i!==-1) $('#line'+i).scrollIntoView({block:'nearest'});
}
function use(next) {
  const go=()=>{db.current=q=clone(next); db.dirty=false;activeRow=0;contactOpen=false;persist(); view('edit');};
  if(db.dirty) ask('編集中の見積があります','未保存の変更を破棄して移動しますか？','破棄して移動',go,true);
  else go();
}
function validate() {
  const fail=(sel,msg)=>{const el=$(sel);el.focus();el.scrollIntoView({block:'center'});toast(msg);return false;};
  if(!q.title.trim()) return fail('[data-prop=title]','物件名を入力してください');
  if(!$('[data-prop=scheduled]').validity.valid) return fail('[data-prop=scheduled]','施工日を確認してください');
  if(!$('[data-prop=email]').validity.valid) {$('#contact').open=true;return fail('[data-prop=email]','メールアドレスを確認してください');}
  for(const [i,r] of q.rows.entries()){
    const invalid = !r.place.trim()?'place':!r.material?'product':!+r.w?'w':!+r.h?'h':!+r.count?'count':r.rate===''?'rate':'';
    if(invalid) {
      reveal(i);
      return fail(`[data-row="${invalid}"],[data-num="${invalid}"]`,(i+1)+'行目の'+({place:'施工場所',product:'使用材料',w:'横寸法',h:'縦寸法',count:'枚数',rate:'単価'}[invalid])+'を確認してください');
    }
  }
  const fi=q.fees.findIndex(f=>f.price==='');
  if(fi>=0) return fail(`[data-num="fee"][data-i="${fi}"]`,'諸経費の金額を入力してください');
  return true;
}
function save() {
  if(!validate())return;
  db.quotes=[clone(q),...db.quotes.filter(x=>x.id!==q.id)];
  db.dirty=false;
  if(persist()){ $('#state').textContent='保存済み'; toast('見積一覧に保存しました'); }
}
function list() {
  main.innerHTML=`<div class="titleRow"><h1>見積一覧</h1>${action('new','新規作成','plus','primary')}</div>
   <section class="panel"><label class="search">${icon('search')}<input type="search" id="search" placeholder="物件名・所在地で検索" aria-label="見積を検索"></label>
   <div id="results"></div></section>`;
  const update=()=>{
    const word=$('#search').value.trim().normalize('NFKC').toLowerCase();
    $('#results').innerHTML=db.quotes.map((x,i)=>[x,i]).filter(([x])=>(x.title+' '+x.address).normalize('NFKC').toLowerCase().includes(word))
    .map(([x,i])=>`<div class="record">
     <button class="entry" data-do="open" data-i="${i}"><div><b>${e(x.title)}</b><small>作成 ${dateJP(x.created)}　施工 ${dateJP(x.scheduled)}</small></div><strong>${yen(sum(x).total)}</strong>${icon('arrow')}</button>
     ${action('deleteQuote',icon('bin'),'','mini',`data-i="${i}" aria-label="${e(x.title)}を削除"`)}</div>`).join('')||'<p>見積が見つかりません。</p>';
  };
  $('#search').oninput=update;update();
}
function master() {
  const products=catalog==='products';
  main.innerHTML=`<div class="titleRow"><h1>マスター管理</h1>${action('manage','新規登録','plus','primary')}</div>
    <section class="panel"><div class="tabs">${action('products','商品マスター','',products?'chosen':'')}${action('expenses','諸経費マスター','',products?'':'chosen')}</div>
    <div class="pair labels">${products?'商品名':'項目名'}<span>${products?'平米施工単価':'金額'}</span></div>
    ${db[catalog].map((p,i)=>`<button class="entry" data-i="${i}" data-do="manage"><b>${e(p.name)}</b><span>${yen(p.price)}${products?' / ㎡':''}</span>${icon('edit')}</button>`).join('')||'<p>登録されている項目はありません。</p>'}
    </section>`;
}
function manage(i) {
  const p=db[catalog][i], product=catalog==='products';
  show((product?'商品':'諸経費')+(p?'の編集':'の登録'),`<form id="manage" class="pad">
    <label>${product?'商品名':'項目名'}<input name="name" value="${e(p?.name)}" required maxlength="16"></label>
    ${numeric(product?'平米施工単価':'金額','price',p?.price??'',product?'円/㎡':'円',product?6:7,'name="price" required')}
    <p class="hint">変更は登録済みの見積には反映されません。</p>
    <div class="actions">${p?action('deleteItem','削除','bin','clean dangerText'):''}<button class="primary">${p?'保存':'登録'}</button></div>
   </form>`);
  $('#manage').onsubmit=ev=>{
    ev.preventDefault();
    const data=new FormData(ev.target), name=data.get('name').trim(), price=+data.get('price');
    if(!name||db[catalog].some(x=>x!==p&&x.name===name)) {ev.target.querySelector('p').textContent='空欄または同じ名称は登録できません';return;}
    if(p)Object.assign(p,{name,price});else db[catalog].push({name,price,id:id()});
    modal.close();master();if(persist())toast('マスターを保存しました');
  };
  if(p) $('[data-do="deleteItem"]').onclick=()=>ask('項目を削除','「'+e(p.name)+'」を削除しますか？','削除',()=>{db[catalog].splice(i,1);persist();master();},true);
}
function paper() {
  const t=sum(q);
  const date=d=>{
    if(!d) return '未定';
    const fmt=new Intl.DateTimeFormat('ja-JP-u-ca-japanese',{era:'long',year:'numeric',month:'numeric',day:'numeric',timeZone:'Asia/Tokyo'});
    const parts=Object.fromEntries(fmt.formatToParts(new Date(d+'T00:00:00Z')).map(x=>[x.type,x.value]));
    return parts.era+parts.year+'年'+parts.month+'月'+parts.day+'日';
  };
  const rows=Array.from({length:15},(_,i)=>{
    const r=q.rows[i];
    const cells=r?[r.place,r.material,r.w,r.h,r.count,fmt(amount(r).area),yen(r.rate),yen(amount(r).cost)]:Array(8).fill('');
    return `<tr><td>${i+1}</td>${cells.map(a=>`<td><span>${e(a)}</span></td>`).join('')}</tr>`;
  }).join('');
  return `<div class="sheet"><div class="pageContent">
    <div class="paperHeader"><h2>採寸見積書</h2><b>AVANTI　/　デモ</b></div>
    <div class="dates"><span>作成日　${date(q.created)}</span><span>施工日　${date(q.scheduled)}</span></div>
    <div class="dataGrid">${[['title','物件名'],['type','建物種類'],['address','所在地'],['tel','電話番号'],['email','メールアドレス']].map(([k,l])=>`<div class="${k}"><b>${l}</b><span>${e(q[k])}</span></div>`).join('')}</div>
    <table><colgroup>${[4,14,18,9,9,6,12,12,16].map(w=>`<col style="width:${w}%">`).join('')}</colgroup>
    <thead><tr>${['No.','施工場所','使用材料','横 W<br>(mm)','縦 H<br>(mm)','枚数','面積<br>(㎡)','平米単価<br>(円/㎡)','施工金額'].map(l=>`<th>${l}</th>`).join('')}</tr></thead>
    <tbody>${rows}</tbody>
    <tfoot><tr><td colspan="5">施工合計</td><td>${t.count}</td><td>${fmt(t.area)}</td><td></td><td>${yen(t.work)}</td></tr></tfoot></table>
    <div class="feeBox"><b>諸経費</b><div class="feeGrid">${q.fees.map(f=>`<div><span>${e(f.name)}</span><b>${yen(f.price)}</b></div>`).join('')||'なし'}</div></div>
    <div class="footGrid"><div class="note"><b>備考</b><div>${e(q.note)}</div></div><div>${[['諸経費合計',t.extra],['小計（税抜）',t.sub],['消費税（10%）',t.tax],['税込合計金額',t.total]].map(([l,v])=>`<div class="paperSum">${l}<b>${yen(v)}</b></div>`).join('')}</div></div>
  </div></div>`;
}
let zoom=false;
function fitPage(sheet) {
  const body=sheet.querySelector('.pageContent');
  body.style.transform='';
  sheet.classList.remove('compact');
  const space=sheet.clientHeight * 272 / 296;
  if(body.offsetHeight>space) sheet.classList.add('compact');
  if(body.offsetHeight>space) body.style.transform='scale('+space/body.offsetHeight+')';
}
function scalePaper(){
  const frame=$('.paperFrame'); if(!frame)return;
  const sheet=frame.querySelector('.sheet');
  fitPage(sheet);
  const viewport=frame.parentElement;
  const style=getComputedStyle(viewport);
  const maxHeight=Math.max(210,(parseFloat(style.maxHeight)||window.innerHeight)-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom)-2);
  const maxWidth=viewport.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight)-1;
  const fit=Math.min(1,maxWidth/sheet.offsetWidth,maxHeight/sheet.offsetHeight);
  const s=zoom?Math.max(1,fit*1.3):fit;
  sheet.style.transform='scale('+s+')';
  frame.style.width=Math.ceil(sheet.offsetWidth*s)+'px';
  frame.style.height=Math.ceil(sheet.offsetHeight*s)+'px';
  viewport.scrollTo(0,0);
}
function preview(){
  if(!validate()) return;
  zoom=false;
  show('印刷プレビュー',`<div class="paperView"><div class="paperFrame">${paper()}</div></div><div class="foot">
    <span>A4 縦</span>${action('zoom','拡大','plus')}${action('print','印刷・PDF保存','print','primary')}</div>`,'preview');
  scalePaper();
}
window.addEventListener('resize',scalePaper);
function preparePrint() {
  $('#output').innerHTML=paper();
  fitPage($('#output .sheet'));
}
window.addEventListener('beforeprint',preparePrint);
window.addEventListener('afterprint',()=>$('#output').innerHTML='');
function profile() {
  show('デモ設定',`<div class="pad">
    <b>利用者の切り替え</b>
    <p class="hint">ログイン後の操作を試せます。デモでは認証や別端末へのデータ共有は行いません。</p>
    ${['現場担当','管理者'].map((name,i)=>action('role',name+(name===db.role?icon('check'):''),'user','entry',`data-i="${i}"`)).join('')}
    ${action('loginDemo','ログイン画面を試す','user','loginDemo')}
    <p class="hint">入力した情報はこのブラウザに保存されます。実際の個人情報は入力しないでください。</p>
    ${action('reset','デモを初期状態に戻す','reset','clean dangerText')}
  </div>`);
}
function loginDemo() {
  show('ログイン画面の見本',`<div class="pad logins">
    <div class="brand"><img src="./mark.svg" width="34" alt="">AVANTI</div>
    <p class="hint">デモ専用の利用者を選択してください。実際の認証情報は不要です。</p>
    <label>ユーザーID<span class="select"><select id="demoUser">
      <option value="現場担当">staff01（現場担当）</option>
      <option value="管理者">admin01（管理者）</option></select>${icon('down')}</span></label>
    <label>パスワード<input readonly value="●●●●●●●●" aria-label="デモ用パスワード" autocomplete="off"></label>
    ${action('demoEnter','デモでログイン','','primary')}
  </div>`);
  $('#demoUser').value=db.role;
}
function processField(target) {
  const {prop,num,row,i}=target.dataset;
  if(num) {
    target.value=target.value.normalize('NFKC').replace(/[^0-9]/g,'').slice(0,target.maxLength);
    if(num==='price')return;
    if(num==='fee')q.fees[i].price=target.value;
    else q.rows[activeRow][num]=target.value;
  } else if(prop) {
    q[prop]=target.value;
    if(prop==='scheduled') $('#dateText').textContent=dateJP(q.scheduled);
  }
  else if(row==='place') q.rows[activeRow].place=target.value;
  else if(row==='product') {
    const p=db.products.find(x=>x.id===target.value);
    Object.assign(q.rows[activeRow],{product:p?.id||'',material:p?.name||'',rate:p?.price??''});
    $('[data-num=rate]').value=p?.price??'';
  } else return;
  mark();refresh();
}
document.addEventListener('input',ev=>{if(!ev.isComposing)processField(ev.target);});
document.addEventListener('compositionend',ev=>processField(ev.target));
document.addEventListener('change',ev=>{if(ev.target.matches('select,input[type=date]'))processField(ev.target);});
document.addEventListener('focusin',ev=>{if(ev.target.dataset.num) ev.target.select();});
document.addEventListener('click',ev=>{
  const b=ev.target.closest('[data-do]'); if(!b || b.disabled)return;
  const op=b.dataset.do, i=Number(b.dataset.i);
  ev.preventDefault();
  switch(op){
    case 'edit':case 'list':case 'master':view(op);break;
    case 'save':save();break;
    case 'new':use(blank());break;
    case 'row':{
      const oldTop=b.getBoundingClientRect().top;
      reveal(activeRow===i?-1:i);
      const nextTop=$('#line'+i).getBoundingClientRect().top;
      if(nextTop<0) window.scrollBy(0,nextTop-Math.min(oldTop,18));
      break;
    }
    case 'plus':case 'minus':{
      const r=q.rows[activeRow];
      r.count=Math.max(1,Math.min(99,Number(r.count)+(op==='plus'?1:-1)));
      $('[data-num=count]').value=r.count;mark();refresh();break;
    }
    case 'copy':case 'add':{
      if(q.rows.length===15) break;
      const copy=op==='copy', next=copy?activeRow+1:q.rows.length;
      q.rows.splice(next,0,copy?clone(q.rows[activeRow]):item());
      mark();reveal(next);const input=$('[data-row=place]');input.focus();input.select();break;
    }
    case 'remove':
      ask('明細を削除','この施工場所の明細を削除しますか？','削除',()=>{
        q.rows.splice(activeRow,1);if(!q.rows.length)q.rows.push(item());
        mark();reveal(Math.min(activeRow,q.rows.length-1));
      },true);break;
    case 'chooseFees':chooseFees();break;
    case 'removeFee':q.fees.splice(i,1);mark();renderFees();totals();break;
    case 'close':modal.close();break;
    case 'yes':{const fn=onConfirm;modal.close();fn?.();break;}
    case 'open':use(db.quotes[i]);break;
    case 'deleteQuote':ask('保存した見積を削除',e(db.quotes[i].title)+' を一覧から削除しますか？','削除',()=>{
      if(q.id===db.quotes[i].id&&!db.dirty){db.current=q=blank();activeRow=0;}
      db.quotes.splice(i,1); persist();list();
    },true);break;
    case 'products':case 'expenses':catalog=op;master();break;
    case 'manage':manage(i);break;
    case 'preview':preview();break;
    case 'zoom':zoom=!zoom;b.innerHTML=zoom?icon('minus')+'全体':icon('plus')+'拡大';scalePaper();break;
    case 'print':preparePrint();window.print();break;
    case 'profile':profile();break;
    case 'loginDemo':loginDemo();break;
    case 'demoEnter':db.role=$('#demoUser').value;persist();modal.close();view(db.role==='管理者'?'list':'edit');toast(db.role+'でデモを開始しました');break;
    case 'role':db.role=['現場担当','管理者'][i];persist();modal.close();header();toast(db.role+'に切り替えました');break;
    case 'reset':ask('デモを初期化','このブラウザで作成した見積やマスターを消去し、初期のサンプルに戻しますか？','初期化',()=>{
      db=initial();q=db.current;activeRow=0;contactOpen=false;catalog='products';persist();view('edit');
    },true);break;
  }
});
view();
