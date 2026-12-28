// 12 = automatic title/year match; 0–11 = explicit illustrated artwork (legacy backup format).
export const seed = [
  ['Baby Driver','2017','Action',12], ['Inception','2010','Sci-fi',12],
  ['Blade Runner 2049','2017','Sci-fi',12], ['Real Steel','2011','Action',12],
  ['John Wick','2014','Action',12], ['Glass','2019','Thriller',12],
  ['Logan','2017','Action',12], ['Scott Pilgrim vs. the World','2010','Comedy',12],
  ['American Made','2017','Thriller',12], ['Divergent','2014','Sci-fi',12],
  ['Nobody','2021','Action',12], ['Interstellar','2014','Sci-fi',12]
];
const normalize = s => s.normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
export function coverPath([title,year,,choice]) {
  if (choice===12) {
    const index=seed.findIndex(([name,date])=>normalize(title)===normalize(name) && year===date);
    if(index!==-1) return `posters/${index}.webp`;
  }
  return `art/${choice===12?0:choice}.webp`;
}
export function clean(row) {
  if (!Array.isArray(row) || row.length!==4 || !row.slice(0,3).every(s=>typeof s==='string')) throw Error('Check the film format.');
  const [title,year,genre] = row.map(s=>typeof s==='string'?s.trim().replace(/\s+/g,' '):s);
  if (!normalize(title) || title.length>120) throw Error('Enter a title (up to 120 characters).');
  if (year && !/^[12]\d{3}$/.test(year)) throw Error('Use a four-digit year or leave it blank.');
  if (genre.length>40 || !Number.isInteger(row[3]) || row[3]<0 || row[3]>12) throw Error('Check the category and cover.');
  return [title,year,genre||'My films',row[3]];
}
export const key = f => [normalize(f[0]), f[1],normalize(f[2])].join(':');
function near(a,b) {
  if(a.includes(b)) return true;
  if(b.length<3 || /^\d+$/.test(b)) return false;
  for(let i=1;i<b.length;i++){
    const left=b.slice(0,i),right=b.slice(i);
    for(let j=0;j<a.length-b.length;j++) if(a.startsWith(left,j)&&a.startsWith(right,j+i+1))return true;
  }
  // Skip one wrong or missing letter; two-letter queries stay precise.
  for(let i=0;i<b.length;i++) {
    const left=b.slice(0,i),right=b.slice(i+1);
    if(a.includes(left+right))return true;
    for(let j=0;j<=a.length-b.length;j++) {
      if(a.startsWith(left,j)&&a.startsWith(right,j+i+1))return true;
    }
  }
  return false;
}
export function matches(row,query){
  const fields=row.slice(0,3).map(normalize);
  const tokens=query.trim().split(/\s+/).map(normalize).filter(Boolean);
  return !query.trim() || (tokens.length>0 && tokens.every(part=>fields.some(a=>near(a,part))));
}
export function merge(list,str) {
  if(!str.trim()||str.length>250000)throw Error('Paste film titles or a collection backup.');
  const raw=str.trim().startsWith('[')?JSON.parse(str):str.trim().split(/\n+/).filter(x=>x.trim()).map((line,i)=>{
    const [,t,y]=line.trim().match(/^(.+?)(?:\s+\(?([12]\d{3})\)?)?$/);
    return [t,y||'','My films',12];
  });
  const known=new Set(list.map(key)); const out=list.slice();
  for (const f of raw.map(clean)) if(!known.has(key(f))){out.push(f);known.add(key(f))}
  if(out.length>500) throw Error('This preview holds 500 films.');
  return out;
}