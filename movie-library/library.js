import {matches,clean,key,merge,seed,coverPath} from './films.mjs?v=posters1';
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
  img.onerror=src.startsWith('posters/') ? () => {
    img.onerror=null;
    img.src=src.replace('posters/','art/');
  } : null;
  img.src=src;
}
const notes=[
  "The slant of the red car carries your eye out of the crowded pink portrait and straight to the title.",
  "The street folds upright behind the cast. The red title is the only thing in this blue city that feels level.",
  "Orange and turquoise divide the city in two, but the large faces turn away from each other instead of meeting in the middle.",
  "The robot fills almost the entire frame. The seated man between its arms is still the first face you notice.",
  "The gun barrel replaces the O in John. At shelf size the title doubles as a target.",
  "The fractures cut across the borders of three portraits, making the faces look like pieces of one broken surface.",
  "The tight crop leaves just enough room for one diagonal claw. It reads almost like a line drawn under Logan’s expression.",
  "The curve of the white lettering echoes the musician’s bent back. Even without a stage, the red space feels loud.",
  "The red brushstrokes suggest stripes, while the blue title and scattered bills turn the white background into a flag.",
  "The city sits far below the two figures. The sliver of roof at their feet does more to suggest danger than the skyline.",
  "The fists point inward from every edge. The narrow yellow lettering above them leaves the bruised face almost nowhere to escape.",
  "The white suit nearly disappears into the ice. A dark visor gives the eye a single place to land."
];
function sample(){
  const row=[$('title').value.trim(),$('year').value.trim(),'',cover];
  const match=coverPath([...row.slice(0,3),12]).match(/^posters\/(\d+)\.webp$/);
  $('poster').hidden=!match || cover===12;
  const note=$('art-note');
  note.hidden=!match || cover!==12;
  if(note.hidden)note.open=false;
  note.querySelector('p').textContent=note.hidden?'':notes[Number(match[1])];
  setCover($('sample'),row);
}
$('poster').onclick=()=>{cover=12;sample();$('cover').focus()};
$('title').oninput=$('year').oninput=sample;
function edit(f,from){
  hide();editing=f;opener=from;
  if(!$('notice').querySelector('button')) $('notice').replaceChildren();
  $('editor').hidden=false;$('remove').hidden=!f;$('error').textContent='';
  $('editLabel').textContent=f?'Edit film':'Add film';
  [$('title').value,$('year').value,$('genre').value,cover]=f||['','',category,12];
  $('art-note').open=false;sample();$('title').focus({preventScroll:true});$('editor').scrollIntoView({block:'nearest'});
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