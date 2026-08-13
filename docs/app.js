const PERIODS=[["all","All periods","Combined view of every period"],["1d","1 Day","Latest daily period"],["range","Range","Selected date range"],["7d","7 Days","Rolling week"],["30d","30 Days","Rolling month"],["60d","60 Days","Two-month view"],["90d","90 Days","Quarter view"],["180d","180 Days","Half-year view"],["365d","365 Days","Full-year view"]];
const RANGES={"1d":[6,23],range:[24,41],"7d":[42,59],"30d":[60,77],"60d":[78,95],"90d":[96,113],"180d":[114,131],"365d":[132,149]};
const rgb=(c,f)=>c?'rgb('+c[0]+' '+c[1]+' '+c[2]+')':f;
const align=v=>v==='LEFT'?'flex-start':v==='RIGHT'?'flex-end':'center';
const valign=v=>v==='TOP'?'flex-start':v==='BOTTOM'?'flex-end':'center';
const textalign=v=>v==='LEFT'?'left':v==='RIGHT'?'right':'center';
const isHeaderRow=row=>row[0]&&row[0].v==='IMG'&&row[1]&&row[1].v==='SKU'&&row[2]&&row[2].v==='PRICE'&&row[3]&&row[3].v==='COG';
const CATEGORY_LABELS={PISTACHIO_TOTALS:'PISTACHIO',KATAIFI_TOTALS:'KATAIFI',CHOCO_TOTALS:'CHOCOS'};
const prepareRow=(row,isHeader)=>{const totalCell=row.slice(0,4).find(cell=>cell.v&&cell.v.endsWith('_TOTALS')),totalKey=totalCell&&totalCell.v,categoryLabel=totalKey&&CATEGORY_LABELS[totalKey];return row.map((cell,ci)=>{if(isHeader&&ci===0)return{...cell,v:''};if(categoryLabel&&ci===0)return{...cell,v:categoryLabel,fs:8,h:'CENTER',va:'MIDDLE'};if(categoryLabel&&ci>=1&&ci<=3)return{...cell,v:''};return cell})};
Promise.all([fetch('sheet-data.json').then(r=>r.json()),fetch('sheet-layout.json').then(r=>r.json())]).then(([sheet,layout])=>{
  const columns=layout.columnWidths,rows=layout.rowHeights,images=layout.images;
  const lastUsedRow=sheet.data.reduce((last,row,ri)=>row.some(cell=>String(cell.v||'').trim()!=='')||images[String(ri)]?ri:last,-1);
  const usedRows=sheet.data.slice(0,lastUsedRow+1),headerRowIndex=usedRows.findIndex(isHeaderRow);
  const renderRows=[...(headerRowIndex>=0?[{row:usedRows[headerRowIndex],sourceRowIndex:headerRowIndex,isHeader:true}]:[]),...usedRows.flatMap((row,sourceRowIndex)=>isHeaderRow(row)?[]:[{row,sourceRowIndex,isHeader:false}])].map(entry=>({...entry,row:prepareRow(entry.row,entry.isHeader)}));
  const mount=document.getElementById('sheet'),backdrop=document.getElementById('menu-backdrop'),closeButton=document.getElementById('menu-close'),bottomCloseButton=document.getElementById('menu-close-bottom'),status=document.getElementById('current-period');
  let selected='all',trigger;
  const visibleColumns=()=>selected==='all'?columns.map((_,i)=>i):[0,1,2,3,4,5,...Array.from({length:RANGES[selected][1]-RANGES[selected][0]+1},(_,i)=>RANGES[selected][0]+i)];
  const openMenu=()=>{backdrop.hidden=false;backdrop.setAttribute('aria-hidden','false');requestAnimationFrame(()=>backdrop.classList.add('open'));trigger.setAttribute('aria-expanded','true');closeButton.focus()};
  const closeMenu=()=>{backdrop.classList.remove('open');backdrop.hidden=true;backdrop.setAttribute('aria-hidden','true');trigger.setAttribute('aria-expanded','false');trigger.focus()};
  const render=()=>{
    const visible=visibleColumns(),grid=document.createElement('div');
    grid.className='sheet-grid';grid.setAttribute('role','table');grid.setAttribute('aria-rowcount',renderRows.length);grid.setAttribute('aria-colcount',visible.length);grid.style.gridTemplateColumns=visible.map(i=>columns[i]+'px').join(' ');
    renderRows.forEach(({row,sourceRowIndex,isHeader})=>visible.forEach(ci=>{
      const cell=row[ci],el=document.createElement('div');el.className='sheet-cell'+(isHeader?' header-cell':'')+(ci===0?' frozen-cell':'');el.setAttribute('role',isHeader?'columnheader':'cell');
      Object.assign(el.style,{height:rows[sourceRowIndex]+'px',width:columns[ci]+'px',backgroundColor:rgb(cell.bg,'#fff'),color:rgb(cell.fg,'#111'),fontSize:(cell.fs||9)+'px',fontWeight:cell.b?'700':'400',fontStyle:cell.it?'italic':'normal',textDecoration:cell.u?'underline':'none',justifyContent:align(cell.h),alignItems:valign(cell.va),textAlign:textalign(cell.h),whiteSpace:cell.w==='WRAP'?'pre-line':'pre'});
      if(isHeader&&ci===0){trigger=document.createElement('button');trigger.className='menu-trigger';trigger.type='button';trigger.setAttribute('aria-haspopup','dialog');trigger.setAttribute('aria-expanded','false');trigger.innerHTML='<span class="menu-trigger-icon" aria-hidden="true">☰</span><span>Menu</span>';trigger.addEventListener('click',openMenu);el.append(trigger)}
      else if(ci===0&&images[String(sourceRowIndex)]){const img=document.createElement('img');img.className='product-image';img.src=images[String(sourceRowIndex)].replace(/^\//,'');img.alt=(row[1]&&row[1].v?row[1].v:'Product')+' product';img.loading='lazy';el.append(img)}
      else{const span=document.createElement('span');span.className='cell-value';span.textContent=cell.v||'';el.append(span)}
      grid.append(el)
    }));
    mount.replaceChildren(grid);mount.scrollLeft=0;
  };
  document.querySelectorAll('[data-period]').forEach(button=>button.addEventListener('click',()=>{selected=button.dataset.period;document.querySelectorAll('[data-period]').forEach(item=>{const active=item.dataset.period===selected;item.classList.toggle('selected',active);item.setAttribute('aria-pressed',String(active))});status.textContent='Showing: '+PERIODS.find(p=>p[0]===selected)[1];closeMenu();render()}));
  backdrop.addEventListener('mousedown',event=>{if(event.target===backdrop)closeMenu()});closeButton.addEventListener('click',closeMenu);bottomCloseButton.addEventListener('click',closeMenu);document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!backdrop.hidden)closeMenu()});
  render();
}).catch(error=>{document.querySelector('.loading').textContent='Unable to load the accounting sheet.';console.error(error)});