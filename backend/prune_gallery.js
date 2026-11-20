const fs=require('fs');
const REMOVE=['bangkok-2','bora-2','bora-3','bora-4','goa-2','goa-4','iceland-4','jaipur-3','london-3','newyork-3','newyork-4','paris-2','paris-3','paris-4','rio-2','rio-3','rome-2','rome-3','rome-4','serengeti-2','sydney-4','udaipur-2','venice-2','venice-3','venice-4'];
const p='/home/user/travelnest/src/media.js';
const src=fs.readFileSync(p,'utf8');
const sandbox={window:{}}; new Function('window',src)(sandbox.window);
const M=sandbox.window.MEDIA;
let removed=0;
for(const [id,arr] of Object.entries(M.gallery)){
  const keep=arr.filter(g=>{const base=g.src.split('/').pop().replace('.jpg',''); return !REMOVE.includes(base);});
  removed+=arr.length-keep.length; M.gallery[id]=keep;
}
const out='window.MEDIA = '+JSON.stringify(M)+';\n';
fs.writeFileSync(p,out);
let del=0; for(const r of REMOVE){const f='/home/user/travelnest/images/gallery/'+r+'.jpg'; if(fs.existsSync(f)){fs.unlinkSync(f);del++;}}
const total=Object.values(M.gallery).reduce((a,b)=>a+b.length,0);
console.log('removed entries',removed,'files deleted',del,'gallery total',total, 'goa',M.gallery.goa.length);
