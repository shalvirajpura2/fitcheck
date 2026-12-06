const PAL={sneaker:['#E8DCC4','#C8102E','#F4EFE6','#121212'],jacket:['#A7C7E7','#121212','#D4FF00','#F4EFE6'],tee:['#FF8A3D','#F4EFE6','#3B5B92','#121212'],kurta:['#7A1F3D','#F2C14E','#B8860B','#FFF4D6']};
function art(kind,c){
  const [bg,a,b,k]=c||PAL[kind]||PAL.sneaker;let g='';const S='stroke="#121212" stroke-width="4" stroke-linejoin="round"';
  if(kind==='sneaker'){
    g=`<ellipse cx="205" cy="372" rx="160" ry="14" fill="#121212" opacity=".18"/>
    <path d="M52 330Q50 356 80 358L338 358Q362 356 360 330L360 318L52 318Z" fill="#fff" ${S}/>
    <path d="M62 318L62 268Q64 236 104 228L160 216Q180 166 226 156L262 154Q284 156 288 178L294 228Q338 248 354 290L358 318Z" fill="${a}" ${S}/>
    <path d="M232 244Q306 246 354 290L358 318L244 318Q226 282 232 244Z" fill="${b}" ${S}/>
    <path d="M118 302Q210 296 318 250Q236 314 124 318Z" fill="${k}"/>
    ${[0,1,2,3].map(i=>`<path d="M${182+i*20} ${214+i*8}l18-6" stroke="${k}" stroke-width="5" stroke-linecap="round"/>`).join('')}`;
  }else if(kind==='jacket'){
    g=`<ellipse cx="200" cy="420" rx="150" ry="12" fill="#121212" opacity=".16"/>
    <path d="M60 192L104 158L104 270L88 392L44 388Z" fill="${b}" ${S}/><path d="M340 192L296 158L296 270L312 392L356 388Z" fill="${b}" ${S}/>
    <path d="M138 128L262 128L300 158L300 404L100 404L100 158Z" fill="${a}" ${S}/>
    <rect x="100" y="384" width="200" height="20" fill="${k}" ${S}/>
    <path d="M152 128Q200 176 248 128L236 116Q200 150 164 116Z" fill="${k}" ${S}/><path d="M200 150V384" stroke="${k}" stroke-width="4"/>`;
  }else if(kind==='tee'){
    g=`<ellipse cx="200" cy="440" rx="120" ry="10" fill="#121212" opacity=".16"/>
    <path d="M136 300L264 300L280 434L214 434L200 340L186 434L120 434Z" fill="${b}" ${S}/>
    <path d="M116 98L168 84Q200 106 232 84L284 98L338 158L300 190L284 174L284 312L116 312L116 174L100 190L62 158Z" fill="${a}" ${S}/>
    <circle cx="200" cy="200" r="46" fill="${k}" ${S}/>`;
  }else{
    let dots='';for(let r=0;r<6;r++)for(let i=0;i<5;i++)dots+=`<circle cx="${140+i*30+(r%2?15:0)}" cy="${300+r*20}" r="4" fill="${k}"/>`;
    g=`<ellipse cx="200" cy="440" rx="130" ry="12" fill="#121212" opacity=".16"/>
    <path d="M150 104L250 104L304 136L330 268L296 276L286 206L294 430L106 430L114 206L104 276L70 268L96 136Z" fill="${a}" ${S}/>
    <rect x="170" y="92" width="60" height="20" rx="4" fill="${b}" ${S}/><rect x="194" y="112" width="12" height="120" fill="${b}" stroke="#121212" stroke-width="3"/>
    <path d="M106 418L294 418" stroke="${b}" stroke-width="10"/>${dots}`;
  }
  return `<svg viewBox="0 0 400 500" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="400" height="500" fill="${bg}"/><circle cx="330" cy="90" r="120" fill="#fff" opacity=".22"/>${g}</svg>`;
}
function cover(it,cls){
  const u=safeUrl(it.img);
  return u?`<img src="${esc(u)}" alt="${esc(it.title)}" loading="lazy" data-art="${it.id}" class="${cls}">`:`<div class="card-art ${cls}">${art(it.art,it.c)}</div>`;
}
// any photo that fails to load is swapped for its illustrated cover
document.addEventListener('error',e=>{
  const img=e.target;if(img.tagName!=='IMG'||!img.dataset.art)return;
  const it=items.find(x=>String(x.id)===img.dataset.art);if(!it)return;
  const d=document.createElement('div');d.className='card-art '+img.className;d.innerHTML=art(it.art,it.c);img.replaceWith(d);
},true);
