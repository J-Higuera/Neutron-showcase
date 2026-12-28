/* Chewa local concept store. No network, order or payment integrations. */
(function () {
  'use strict';
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const money = n => new Intl.NumberFormat('en-US', {style:'currency',currency:'USD',maximumFractionDigits:0}).format(n);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const make = (id,name,category,price,display,ports,power,fit,plan=0) => ({id,name,category,price,display,ports,power,fit,plan});
  const products = [
    make('aero','AeroBook Pro 14','laptops',1449,'14 inch OLED / P3 / 32GB / 1TB','Thunderbolt 4, HDMI, SD, Wi-Fi 7','65W USB-C input / 18h rated','Creative work; check real display mode and cable capability.',79),
    make('transit','TransitBook Air','laptops',1199,'Travel laptop / LTE','USB-C; video support unspecified','18h rated; charger specification unverified','Travel connectivity; verify carrier bands and USB-C video.',79),
    make('rift','RiftStation 16','gaming',1899,'16 inch / 240Hz / RTX-class','Display outputs unspecified','AC adapter; charging requirement unspecified','Gaming; no claim of one-cable charging without wattage proof.',79),
    make('studio','StudioView 5K Dock','monitors',799,'27 inch 5K IPS / 60Hz / HDR600','USB-C video + 96W PD, HDMI, Ethernet, 3× USB','AC powered; supplies up to 96W','Desk work; verify host 5K mode and a video-rated USB-C cable.',49),
    make('pulse','PulsePanel 27','monitors',429,'27 inch / 240Hz / 1ms claimed','Display connector specification unverified','AC powered; no USB-C charging specified','Gaming; verify cable, GPU and refresh-rate support.',49),
    make('mesh','MeshCore Wi-Fi 7 Kit','networking',349,'Tri-band mesh / MLO / 3 nodes','2.5GbE WAN/LAN; wired backhaul','AC powered','Wi-Fi 7 benefits need compatible clients; walls affect coverage.',29),
    make('pixel','Pixel-class Pro','phones',899,'5× zoom camera / unlocked','Carrier bands and USB-C mode unverified','Battery rating unspecified','Unlocked does not guarantee carrier support; check bands and IMEI.'),
    make('canvas','CanvasTab 12','tablets',799,'12 inch / P3 / stylus-ready','Stylus generation and USB-C mode unverified','Battery rating unspecified','Verify keyboard and stylus model; accessories not included.'),
    make('quiet','QuietBand Pro','audio',299,'ANC / over-ear','Bluetooth; codec and multipoint unverified','40h rated','Verify source codecs and comfort; battery depends on ANC use.'),
    make('vault','VaultDrive 2TB','storage',189,'2TB / NVMe','Host interface and enclosure unverified','Host powered; specification unverified','NVMe alone does not identify connector or enclosure compatibility.'),
    make('home','HomeHub Matter','smart',129,'Matter / Thread bridge','Thread; supported Matter devices unverified','AC powered','Matter support varies by device type and firmware; verify both.'),
    make('focus','FocusCam Mini','cameras',159,'Privacy shutter','Host connector and OS support unverified','Power specification unverified','Verify operating system and meeting-app compatibility.')
  ];
  const byId = Object.fromEntries(products.map(p=>[p.id,p]));
  const key='chewa-local-v1';
  let state={cart:{},compare:[],category:'all',query:''}, storageOK=false, restoreError='';
  function sanitize(raw) {
    if (!raw || raw.v!==1 || typeof raw.cart!=='object' || !Array.isArray(raw.compare)) throw Error('Invalid saved state');
    const clean={cart:{},compare:[...new Set(raw.compare.filter(x=>typeof x==='string'&&Object.hasOwn(byId,x)))].slice(0,3),category:'all',query:''};
    for(const [id,line] of Object.entries(raw.cart)) if(Object.hasOwn(byId,id) && line && Number.isInteger(line.qty) && line.qty>=1 && line.qty<=99) clean.cart[id]={qty:line.qty,protected:!!line.protected && byId[id].plan>0};
    return clean;
  }
  try { localStorage.setItem(key+'-test','1'); localStorage.removeItem(key+'-test'); storageOK=true; } catch (_) {}
  const initialFragment=location.hash.slice(1);
  const allowedAnchors=new Set(['main','categories','compare','checkout','featured','support','protection']);
  let routeAnchor=allowedAnchors.has(initialFragment.split('&')[0])?initialFragment.split('&')[0]:'';
  const hashData=initialFragment.split('&').find(part=>part.startsWith('chewa='))?.slice(6)||null;
  try { const saved=hashData ? decodeURIComponent(hashData) : storageOK ? localStorage.getItem(key) : null; if(saved) state=sanitize(JSON.parse(saved)); } catch (_) { restoreError='Saved shortlist could not be read. A safe empty shortlist is shown.'; }
  let toastTimer;
  function announce(text) { $('#action-status').textContent=text; clearTimeout(toastTimer); toastTimer=setTimeout(()=>$('#action-status').textContent='',4500); }
  function save() {
    const value=JSON.stringify({v:1,cart:state.cart,compare:state.compare});
    if(storageOK) try {localStorage.setItem(key,value);} catch(_){storageOK=false;}
    // URL fragment is the canonical reload fallback in an opaque CSP sandbox.
    const hash=routeAnchor && !Object.keys(state.cart).length && !state.compare.length ? '#'+routeAnchor : '#'+(routeAnchor?routeAnchor+'&':'')+'chewa='+encodeURIComponent(value);
    try {history.replaceState(null,'',hash);} catch(_) { if(location.hash!==hash) location.hash=hash; }
    $('#persistence-note').textContent=storageOK?'Saved in this browser and in this page URL. Clear shortlist removes saved items.':'Sandbox storage is unavailable. Your items are saved in this page URL; keep the URL to restore them. Do not share it if your choices are private.';
  }
  function total() { return Object.entries(state.cart).reduce((a,[id,l])=>{a.items+=byId[id].price*l.qty;a.protection+=(l.protected?byId[id].plan:0)*l.qty;a.count+=l.qty;return a;},{items:0,protection:0,count:0}); }
  function scrollTo(id) { const node=document.getElementById(id); if(!node)return; if(allowedAnchors.has(id)){routeAnchor=id;save();} node.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'}); if(!node.hasAttribute('tabindex'))node.tabIndex=-1;node.focus({preventScroll:true}); }
  function results() {
    const terms=state.query.toLowerCase().trim().split(/\s+/).filter(Boolean);
    const found=products.filter(p=>(state.category==='all'||p.category===state.category||(state.category==='laptops'&&p.id==='rift'))&&terms.every(t=>Object.values(p).join(' ').toLowerCase().includes(t)));
    $('[data-rec-title]').textContent=state.query ? `Results for “${state.query}”` : state.category==='all'?'Explore the demo inventory':`${state.category==='smart'?'Smart home':state.category[0].toUpperCase()+state.category.slice(1)} to consider`;
    $('#results-status').textContent=`${found.length} demo product${found.length===1?'':'s'} · ${state.category==='all'?'all categories':state.category}`;
    $('[data-rec-list]').innerHTML=found.length?found.map((p,i)=>`<article class="recommend-row"><span>${String(i+1).padStart(2,'0')}</span><div><h4>${esc(p.name)}</h4><strong>${money(p.price)}</strong><p>${esc(p.display)}</p><small>${esc(p.ports)}</small></div><div class="result-actions"><button type="button" data-add-item="${p.id}" aria-label="Add to shortlist: ${esc(p.name)}">Add to shortlist</button><button type="button" data-compare="${p.id}" aria-pressed="${state.compare.includes(p.id)}">${state.compare.includes(p.id)?'✓ Comparing':'Compare'}</button></div></article>`).join(''):'<div class="empty-state"><h4>No matching devices.</h4><p>Try a product name or port such as “USB-C”, or reset your search and category.</p></div>';
    $$('.category-card').forEach(c=>{const active=c.dataset.category===state.category;c.classList.toggle('is-active',active);c.setAttribute('aria-pressed',String(active));});
    $('[data-all]').setAttribute('aria-pressed',String(state.category==='all'));
  }
  function compare() {
    const chosen=state.compare.map(id=>byId[id]);
    $('#chosen-products').innerHTML=chosen.length?chosen.map(p=>`<button type="button" class="button secondary" data-compare="${p.id}" aria-label="Remove ${esc(p.name)} from comparison">${esc(p.name)} ×</button>`).join(''):'<p class="empty-state">No products chosen yet. Use Compare beside a search result.</p>';
    $('#hero-comparison').innerHTML=chosen.length?chosen.map(p=>`<p>${esc(p.name)}</p>`).join(''):'<p>Your choices will appear here. Choose up to three devices below.</p>';
    const rows=[['Price',p=>money(p.price)],['Display / specification',p=>p.display],['Ports / compatibility',p=>p.ports],['Power / battery',p=>p.power],['Fit / risk note',p=>p.fit],['Optional demo protection',p=>p.plan?`${money(p.plan)} / unit / illustrative two-year plan`:'Not offered in this demo']];
    $('#comparison-table').innerHTML=chosen.length?`<caption>Side-by-side chosen demo product specifications</caption><thead><tr><th scope="col">Decision point</th>${chosen.map(p=>`<th scope="col">${esc(p.name)}</th>`).join('')}</tr></thead><tbody>${rows.map(([label,get])=>`<tr class="${new Set(chosen.map(get)).size>1?'diff':''}"><th scope="row">${label}</th>${chosen.map(p=>`<td>${esc(get(p))}</td>`).join('')}</tr>`).join('')}</tbody>`:'';
    $('.matrix-wrap').hidden=!chosen.length;
    $('#comparison-table').classList.toggle('highlight-differences',$('[data-compare-toggle]').checked);
    const notes=[];
    for(let i=0;i<chosen.length;i++) for(let j=i+1;j<chosen.length;j++) {
      const a=chosen[i],b=chosen[j],ids=[a.id,b.id];let note;
      if(ids.includes('aero')&&ids.includes('studio')) note='Conditional fit: StudioView’s modeled 96W USB-C output exceeds AeroBook’s 65W input. USB-C carries power and video in this demo. Confirm actual 5K/60Hz host support, cable rating and firmware before buying; this is not a real-device certification.';
      else if(ids.includes('mesh')&&ids.includes('aero')) note='Modeled network fit: both list Wi-Fi 7. Router internet service and configuration are still required; MLO availability, region, firmware and wall materials affect speed. A maximum standard is not a throughput guarantee.';
      else if(a.category===b.category) note='Alternative choices, not an accessory pairing. Compare the listed differences; matching category does not guarantee accessory interchangeability.';
      else note='Compatibility not established. No verified connector, power or protocol match is recorded for this pair. Check both manufacturers’ exact model specifications; do not infer compatibility from a shared marketing term.';
      notes.push(`<article><h3>${esc(a.name)} + ${esc(b.name)}</h3><p>${note}</p></article>`);
    }
    $('#compatibility').innerHTML=`<span class="mono">COMPATIBILITY / EXPLAINED, NOT CERTIFIED</span>${notes.join('')||'<p>Choose at least two products to see a pair-by-pair compatibility explanation.</p>'}`;
  }
  function cart(focusToken) {
    const entries=Object.entries(state.cart), t=total();
    $('#cart-items').innerHTML=entries.length?entries.map(([id,l])=>{const p=byId[id];return `<article class="cart-line"><div><h3>${esc(p.name)}</h3><p>${money(p.price)} each · ${money(p.price*l.qty)} items</p></div><div class="quantity-row"><label for="qty-${id}">Quantity</label><input id="qty-${id}" type="number" inputmode="numeric" min="1" max="99" step="1" value="${l.qty}" data-quantity="${id}"><button class="button secondary" type="button" data-remove="${id}" aria-label="Remove ${esc(p.name)} from shortlist">Remove</button></div>${p.plan?`<label class="plan-option"><input type="checkbox" data-plan="${id}" ${l.protected?'checked':''}> Add illustrative two-year protection · ${money(p.plan)} / unit (${money(p.plan*l.qty)} for this line)</label>`:'<p class="fine-print">No protection plan offered for this demo item.</p>'}</article>`;}).join(''):'<div class="empty-state"><h3>Your shortlist is empty.</h3><p>Add a product from the catalog to begin. Nothing is reserved.</p><a href="#categories" class="button secondary">Explore demo products</a></div>';
    $('#cart-totals').innerHTML=`<dl class="total-lines"><div><dt>Items (${t.count})</dt><dd>${money(t.items)}</dd></div><div><dt>Optional protection</dt><dd>${money(t.protection)}</dd></div><div><dt>Tax / delivery</dt><dd>Not calculated</dd></div></dl><div class="bundle-total"><span>Demo total</span><strong>${money(t.items+t.protection)}</strong></div>`;
    $$('[data-cart-count]').forEach(n=>n.textContent=t.count);$$('[data-live-total]').forEach(n=>n.textContent=money(t.items+t.protection));$$('.cart-chip').forEach(n=>n.setAttribute('aria-label',`Shortlist contains ${t.count} items`));
    $('#review-checkout').disabled=!t.count;$('[data-clear]').disabled=!t.count;
    if(focusToken) $(focusToken)?.focus({preventScroll:true});
  }
  function update(focusToken) {save();cart(focusToken);compare();results();}
  const dialog=$('#detail-dialog');let opener;
  function openDialog(title,body) {opener=document.activeElement;$('#dialog-title').textContent=title;$('#dialog-body').innerHTML=body;dialog.showModal();$('[data-close]').focus();}
  dialog.addEventListener('close',()=>{if(opener?.isConnected)opener.focus({preventScroll:true});});
  const guides={
    delivery:['Delivery & returns — concept only','No live inventory, delivery estimates, ZIP coverage or pickup service is connected. All items are fictional. The displayed 30-day return idea is illustrative, not a binding policy. No stock is reserved by a shortlist.'],
    protection:['Illustrative protection terms','Optional demo cost per unit: laptop $79, monitor $49, networking kit $29. The modeled term is two years. No provider, insurance, accidental-damage coverage or repair service is contracted. Exclusions, deductibles and claims terms would need a real provider before sale.'],
    support:['Support guide, not live chat','There is no human chat or messaging backend. Start with the chosen-product comparison and its pair-by-pair compatibility notes. For a real device, consult the actual manufacturer or an authorized retailer.'],
    repair:['Repair planning','No repair booking is accepted. Before seeking real service, back up your data, record the exact model and serial number, and ask an authorized provider about costs, warranty and data handling.'],
    privacy:['Privacy & reset guide','This preview makes no account, tracks no purchase and sends no form data. Shortlist IDs, quantities and comparison choices are saved locally when storage is permitted and in the URL fragment. Email preview input is never saved. Reset real devices using their manufacturer’s current instructions; this site does not certify data erasure.'],
    trade:['Trade-in is not connected','No valuations or trade-in submissions are available here. Do not send devices or identity documents. A real provider would need condition checks, ownership verification and an explicit offer.'],
    recycle:['Recycling guide','No collection or recycling service is provided. Use an authorized local electronics recycler, remove accounts and personal data, and follow local battery-handling guidance.'],
    company:['About this concept','Chewa Electronics is a fictional marketplace concept. Website design and development © 2026 Juan Higuera. Product names, inventory, prices, delivery, warranty, verification and support claims are illustrative—not evidence of a real operating retailer. Retained imagery is illustrative; see Licenses for asset notices.']
  };
  function search() {state.query=$('#site-search').value.trim().slice(0,120);state.category='all';results();scrollTo('categories');$('#results-status').setAttribute('tabindex','-1');$('#results-status').focus({preventScroll:true});}
  $('[data-search]').addEventListener('click',search);$('.search').addEventListener('submit',e=>{e.preventDefault();search();});$('#site-search').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();search();}});
  function newsletter() { const input=$('#stock-email');$('#newsletter-status').textContent=!input.value.trim()?'Enter an example email to preview the validation.':!input.validity.valid?'Please enter a valid email format. Nothing was sent.':'Valid format. Demo only: no subscription created and nothing was sent or saved.'; }
  $('[data-newsletter]').addEventListener('click',newsletter);$('.stock-alerts').addEventListener('submit',e=>{e.preventDefault();newsletter();});$('#stock-email').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();newsletter();}});
  document.addEventListener('click',e=>{
    const b=e.target.closest('button,a');if(!b)return;
    if(b.matches('[data-add-item]')) {const id=b.dataset.addItem;if(!byId[id])return;const old=state.cart[id];if(old?.qty===99){announce('Maximum 99 units per demo product.');return;}state.cart[id]={qty:(old?.qty||0)+1,protected:old?.protected||false};const inResults=!!b.closest('[data-rec-list]');update();if(inResults)document.querySelector(`[data-rec-list] [data-add-item="${id}"]`)?.focus({preventScroll:true});announce(`${byId[id].name} added. Shortlist now has ${total().count} items.`);}
    if(b.matches('[data-compare]')) {const id=b.dataset.compare;if(state.compare.includes(id))state.compare=state.compare.filter(x=>x!==id);else if(state.compare.length<3)state.compare.push(id);else {announce('Compare up to three products. Remove a selected product first.');return;}update();const replacement=document.querySelector(`[data-compare="${id}"]`);replacement?.focus({preventScroll:true});announce(`${state.compare.length} products selected for comparison.`);}
    if(b.matches('[data-category],[data-filter]')) {state.category=b.dataset.category||b.dataset.filter;results();if(b.dataset.filter)scrollTo('categories');}
    if(b.matches('[data-all]')){state.category='all';results();}
    if(b.matches('[data-reset]')){state.query='';state.category='all';$('#site-search').value='';results();}
    if(b.matches('[data-remove]')){const id=b.dataset.remove;delete state.cart[id];update();$('#review-checkout').disabled?$('#checkout-title').focus():$('#review-checkout').focus({preventScroll:true});announce(`${byId[id].name} removed.`);}
    if(b.matches('[data-clear]')){state.cart={};update();$('#checkout-title').focus({preventScroll:true});announce('Shortlist cleared.');}
    if(b.matches('[data-info]')){const [title,text]=guides[b.dataset.info];openDialog(title,`<p>${text}</p>${b.dataset.info==='company'?'<p><a class="button secondary" href="licenses.html">Read retained asset licenses</a></p>':''}`);}
    if(b.matches('[data-close]'))dialog.close();
    if(b.id==='review-checkout') {const t=total();if(!t.count)return;openDialog('Sandbox checkout — review only',`<p>No order or payment is possible. This is your actual local shortlist, not a preset bundle.</p><ul class="checkout-list">${Object.entries(state.cart).map(([id,l])=>`<li><strong>${esc(byId[id].name)} × ${l.qty}</strong><span>${money(byId[id].price*l.qty)}${l.protected?` + ${money(byId[id].plan*l.qty)} demo protection`:''}</span></li>`).join('')}</ul><div class="bundle-total"><span>Demo total</span><strong>${money(t.items+t.protection)}</strong></div><p>Tax and delivery not calculated. No inventory reservation, delivery promise, payment collection or transmission occurs.</p><button type="button" class="button primary" data-confirm>Finish local walkthrough</button><p id="sandbox-status" role="status"></p>`);}
    if(b.matches('[data-confirm]')){$('#sandbox-status').textContent='Walkthrough finished locally. No order was placed, no payment was taken and nothing was sent. Your shortlist remains editable.';b.disabled=true;}
    const href=b.getAttribute('href');if(href?.startsWith('#')){e.preventDefault();const id=href.slice(1)||'main';scrollTo(id);$('#mobile-nav').hidden=true;$('.menu-button').setAttribute('aria-expanded','false');}
  });
  document.addEventListener('change',e=>{const n=e.target;
    if(n.matches('[data-quantity]')) {const qty=Number(n.value),id=n.dataset.quantity;if(!Number.isInteger(qty)||qty<1||qty>99){n.value=state.cart[id].qty;$('#cart-status').textContent='Quantity must be a whole number from 1 to 99. Previous quantity retained.';n.focus();return;}state.cart[id].qty=qty;$('#cart-status').textContent='Quantity updated. Totals recalculated.';update(`#qty-${id}`);}
    if(n.matches('[data-plan]')){state.cart[n.dataset.plan].protected=n.checked;update(`[data-plan="${n.dataset.plan}"]`);announce('Demo protection and total updated.');}
    if(n.matches('[data-compare-toggle]'))compare();
  });
  $('.menu-button').addEventListener('click',()=>{const open=$('.menu-button').getAttribute('aria-expanded')==='true';$('.menu-button').setAttribute('aria-expanded',String(!open));$('#mobile-nav').hidden=open;});
  const tabCopy={display:['Illustrative display','AeroBook’s concept specification is a 14 inch OLED with P3 color. This is not a measurement or certification of a real product.'],ports:['Inspect the connection','The demo lists Thunderbolt 4, HDMI and SD. Match host video modes, power and cables in the comparison; connector shape alone does not establish compatibility.'],delivery:guides.delivery,protection:guides.protection};
  const tabs=$$('.spec-tab');tabs.forEach((tab,i)=>{tab.id=`evidence-tab-${i}`;tab.setAttribute('aria-controls','spec-panel');tab.tabIndex=i? -1:0;tab.addEventListener('click',()=>{tabs.forEach(t=>{const active=t===tab;t.classList.toggle('is-active',active);t.setAttribute('aria-selected',String(active));t.tabIndex=active?0:-1;});const [title,text]=tabCopy[tab.dataset.spec];$('[data-spec-panel]').innerHTML=`<span class="mono">CONCEPT EVIDENCE / ${tab.dataset.spec}</span><h3>${title}</h3><p>${text}</p>`;$('[data-spec-panel]').setAttribute('aria-labelledby',tab.id);$('[data-spec-panel]').classList.remove('is-swapping');void $('[data-spec-panel]').offsetWidth;$('[data-spec-panel]').classList.add('is-swapping');});tab.addEventListener('keydown',e=>{let index=i;if(e.key==='ArrowRight')index=(i+1)%tabs.length;else if(e.key==='ArrowLeft')index=(i+tabs.length-1)%tabs.length;else if(e.key==='Home')index=0;else if(e.key==='End')index=tabs.length-1;else return;e.preventDefault();tabs[index].click();tabs[index].focus();});});
  $('[data-spec-panel]').id='spec-panel';$('[data-spec-panel]').setAttribute('role','tabpanel');tabs[0].click();
  $$('[data-delivery]').forEach(n=>n.textContent='Demo only · no live delivery');
  $('#checkout-title').tabIndex=-1;
  const resize=()=>document.documentElement.style.setProperty('--header-h',`${Math.ceil($('.site-header').getBoundingClientRect().height)}px`);
  new ResizeObserver(resize).observe($('.site-header'));
  addEventListener('scroll',()=>$('.site-header').classList.toggle('is-scrolled',scrollY>6),{passive:true});
  update();if(restoreError)$('#cart-status').textContent=restoreError;
  // One-shot cold deep-link placement after the preserved arrival has settled.
  // Keep the destination and saved choices together; never fight user input.
  if(routeAnchor){
    let cancelled=false;const expectedHash=location.hash;
    const cancel=()=>{cancelled=true;};
    const inputs=['pointerdown','wheel','touchstart','keydown'];
    inputs.forEach(type=>addEventListener(type,cancel,{once:true,passive:true}));
    const loaded=document.readyState==='complete'?Promise.resolve():new Promise(resolve=>addEventListener('load',resolve,{once:true}));
    Promise.all([loaded,document.fonts.ready,...document.getAnimations().map(a=>a.finished.catch(()=>{}))]).then(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{
      inputs.forEach(type=>removeEventListener(type,cancel));
      if(cancelled||location.hash!==expectedHash)return;
      const target=document.getElementById(routeAnchor);if(!target)return;
      target.scrollIntoView({behavior:'instant',block:'start'});target.tabIndex=-1;target.focus({preventScroll:true});
    })));
  }
})();
