import {matches,clean,key,merge,seed,coverPath} from './films.mjs';
const $=id=>document.getElementById(id);
const store='movie-library.preview.v1';
let films=seed.slice(),category='',editing=null,cover=0,opener;
let canStore=false;
try {
  const saved=localStorage.getItem(store);
  if (saved) films=merge([],saved);
  canStore=true;
} catch {}
function storageNote(){
  $('session').textContent=canStore?'Saved in this browser · Sample library':'Demo · Export to keep edits before reloading.';
}
function el(tag,text,cls='') {
  const n=document.createElement(tag);n.textContent=text;n.className=cls;return n;
}
function setList(list,message,reset=true){
  const previous=films;
  films=list;
  if(canStore)try{localStorage.setItem(store,JSON.stringify(list))}catch{canStore=false;storageNote()}
  hide();
  if(reset) {category='';$('search').value=''}
  paint();
  const undo=el('button','Undo');
  $('notice').replaceChildren(el('span',message),undo);
  undo.onclick=()=>{setList(previous,'Undone');$('notice').replaceChildren('Last change undone.');$('search').focus()};
  undo.focus({preventScroll:true});
}
function paint(){
  const genres=[...new Set(films.map(f=>f[2]))].sort();
  if(!genres.includes(category)) category='';
  $('options').replaceChildren(...genres.map(g=>new Option(g,g)));
  $('total').textContent=films.length+(films.length===1?' film':' films');
  const available=films.filter(f=>matches(f,$('search').value));
  $('categories').replaceChildren(...['',...genres].map(g=>{
    const b=el('button',g||'All films');
    b.append(el('span',available.filter(f=>!g||f[2]===g).length));
    b.setAttribute('aria-pressed',category===g);b.onclick=()=>{category=g;paint();$('categories').querySelector('[aria-pressed=true]').focus({preventScroll:true})};return b;
  }));
  const visible=available.filter(f=>!category||f[2]===category);
  const order=$('order').value;
  if(order!=='original') visible.sort((a,b)=>order==='name'?a[0].localeCompare(b[0]):(order==='old'?1:-1)*(a[1]-b[1]));
  $('count').textContent=`${visible.length} films shown`;
  $('output').replaceChildren(...visible.map(f=>{
    const [title,year,genre,art]=f;
    const card=el('button','','film');card.setAttribute('aria-label',`Edit ${title} ${year}, ${genre}`);
    const img=el('img','');setCover(img,f);img.alt='';img.loading='lazy';
    const cap=el('strong','');cap.append(el('span',String(films.indexOf(f)+1).padStart(2,'0')),title);
    card.append(img,cap,el('small',[year,genre].filter(Boolean).join('   /   ')));
    card.onclick=()=>edit(f,card);return card;
  }));
  if(!visible.length){
    const empty=el('div',films.length?'No films match these filters.':'Your shelf is empty.','empty');
    const reset=el('button',films.length?'Show all films':'Add a film');
    reset.onclick=()=>{if(!films.length)return edit(null,$('add'));$('search').value='';category='';paint();$('search').focus()};
    empty.append(reset);$('output').append(empty);
  }
}
function hide(){ $('editor').hidden=$('exchange').hidden=true;editing=null }
function cancel(){hide();(opener?.isConnected?opener:$('add')).focus()}
function setCover(img,row) {
  const src=coverPath(row);
  img.src=src;
}
function sample(){ setCover($('sample'),[$('title').value,$('year').value,'',cover]); }
$('title').oninput=$('year').oninput=()=>{if(cover===12)sample()};
function edit(f,from){
  hide();editing=f;opener=from;
  if(!$('notice').querySelector('button')) $('notice').replaceChildren();
  $('editor').hidden=false;$('remove').hidden=!f;$('error').textContent='';
  $('editLabel').textContent=f?'Edit film':'Add film';
  [$('title').value,$('year').value,$('genre').value,cover]=f||['','',category,12];
  sample();$('title').focus({preventScroll:true});$('editor').scrollIntoView({block:'nearest'});
}
$('editor').oninput=()=>{$('error').textContent=''};
$('cover').onclick=()=>{const old=$('sample').getAttribute('src');do{cover=(cover+1)%13}while(coverPath([$('title').value,$('year').value,'',cover])===old);sample()};
$('add').onclick=()=>edit(null,$('add'));
$('cancel').onclick=$('dismiss').onclick=cancel;
$('remove').onclick=()=>{if(editing)setList(films.filter(f=>f!==editing),`Removed ${editing[0]}.`,false)};
$('save').onclick=()=>{
  try{
    const item=clean([$('title').value,$('year').value,$('genre').value,cover]);
    if(films.some(f=>f!==editing&&key(f)===key(item)))throw Error('That film is already in this category.');
    if(!editing&&films.length>=500)throw Error('This library holds 500 films.');
    setList(editing?films.map(f=>f===editing?item:f):[item,...films],`Saved ${item[0]}.`);
  }catch(e){$('error').textContent=e.message}
};
$('transfer').onclick=()=>{hide();opener=$('transfer');$('exchange').hidden=false;$('importError').textContent='';$('selectAll').click()};
$('selectAll').onclick=()=>{$('data').value=JSON.stringify(films);$('data').focus();$('data').select()};
$('blank').onclick=()=>{$('data').value='';$('data').focus()};
$('merge').onclick=()=>{
  try{const next=merge(films,$('data').value);const n=next.length-films.length;
    if(!n)throw Error('No new films to add. Duplicates are skipped.');
    setList(next,`Imported ${n} ${n===1?'film':'films'}.`);
  }catch(e){$('importError').textContent=e instanceof SyntaxError?'Check the JSON or use one title per line.':e.message}
};
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&(!$('exchange').hidden||!$('editor').hidden)) cancel();
  if(e.key==='Enter'&&e.target.matches('#editor input'))$('save').click();
});
$('search').oninput=$('order').onchange=paint;
storageNote();paint();
if(location.hash==='#find'){
  $('search').value='bby drver';paint();
  $('search').focus({preventScroll:true});$('search').select();
}