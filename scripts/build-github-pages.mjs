import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const docs = path.join(root, "docs");
fs.mkdirSync(docs, { recursive: true });
fs.cpSync(path.join(root, "public", "product-images"), path.join(docs, "product-images"), { recursive: true });
fs.copyFileSync(path.join(root, "public", "og.png"), path.join(docs, "og.png"));
fs.copyFileSync(path.join(root, "app", "sheet-data.json"), path.join(docs, "sheet-data.json"));
fs.copyFileSync(path.join(root, "app", "sheet-layout.json"), path.join(docs, "sheet-layout.json"));

const periods = [
  ["all", "All periods", "Combined view of every period"],
  ["1d", "1 Day", "Latest daily period"],
  ["range", "Range", "Selected date range"],
  ["7d", "7 Days", "Rolling week"],
  ["30d", "30 Days", "Rolling month"],
  ["60d", "60 Days", "Two-month view"],
  ["90d", "90 Days", "Quarter view"],
  ["180d", "180 Days", "Half-year view"],
  ["365d", "365 Days", "Full-year view"],
];

const periodButtons = periods.slice(1).map(([key, label, detail]) => `
  <button class="period-option" type="button" data-period="${key}" aria-pressed="false">
    <span>${label}</span><small>${detail}</small>
  </button>`).join("");

const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>ACCOUNTING_ALL_PERIODS_V2 — Period Menu</title>
  <meta name="description" content="Public read-only VLADBOT accounting view with an interactive period menu.">
  <meta property="og:title" content="ACCOUNTING_ALL_PERIODS_V2 — Period Menu">
  <meta property="og:description" content="VLADBOT accounting sheet with an interactive period menu">
  <meta property="og:type" content="website">
  <meta property="og:image" content="og.png">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="theme-color" content="#10162c">
  <link rel="stylesheet" href="styles.css?v=3">
</head>
<body>
  <main class="workbook-shell">
    <section id="sheet" class="sheet-viewport" aria-label="ACCOUNTING_ALL_PERIODS_V2 spreadsheet">
      <div class="loading">Loading ACCOUNTING_ALL_PERIODS_V2…</div>
    </section>

    <div id="menu-backdrop" class="menu-backdrop" role="presentation" hidden>
      <aside class="period-menu" role="dialog" aria-modal="true" aria-labelledby="period-menu-title">
        <div class="period-menu-header">
          <div><p class="period-menu-eyebrow">ACCOUNTING VIEW</p><h2 id="period-menu-title">Choose a period</h2></div>
          <button id="menu-close" class="menu-close" type="button" aria-label="Close menu">×</button>
        </div>
        <button class="period-option all-periods-option selected" type="button" data-period="all" aria-pressed="true">
          <span>All periods</span><small>Combined view of every period</small>
        </button>
        <div class="menu-divider"><span>Individual periods</span></div>
        <div class="period-grid">${periodButtons}</div>
        <p id="current-period" class="current-period">Showing: All periods</p>
        <button id="menu-close-bottom" class="menu-close-secondary" type="button">Close menu</button>
      </aside>
    </div>
  </main>
  <script src="app.js?v=3" defer></script>
</body>
</html>`;

const css = fs.readFileSync(path.join(root, "app", "globals.css"), "utf8")
  .replace(/^@import\s+"tailwindcss";\s*/m, "");

const javascript = `const PERIODS=${JSON.stringify(periods)};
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
      else if(ci===0&&images[String(sourceRowIndex)]){const img=document.createElement('img');img.className='product-image';img.src=images[String(sourceRowIndex)].replace(/^\\//,'');img.alt=(row[1]&&row[1].v?row[1].v:'Product')+' product';img.loading='lazy';el.append(img)}
      else{const span=document.createElement('span');span.className='cell-value';span.textContent=cell.v||'';el.append(span)}
      grid.append(el)
    }));
    mount.replaceChildren(grid);mount.scrollLeft=0;
  };
  document.querySelectorAll('[data-period]').forEach(button=>button.addEventListener('click',()=>{selected=button.dataset.period;document.querySelectorAll('[data-period]').forEach(item=>{const active=item.dataset.period===selected;item.classList.toggle('selected',active);item.setAttribute('aria-pressed',String(active))});status.textContent='Showing: '+PERIODS.find(p=>p[0]===selected)[1];closeMenu();render()}));
  backdrop.addEventListener('mousedown',event=>{if(event.target===backdrop)closeMenu()});closeButton.addEventListener('click',closeMenu);bottomCloseButton.addEventListener('click',closeMenu);document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!backdrop.hidden)closeMenu()});
  render();
}).catch(error=>{document.querySelector('.loading').textContent='Unable to load the accounting sheet.';console.error(error)});`;

fs.writeFileSync(path.join(docs, "index.html"), html);
fs.writeFileSync(path.join(docs, "styles.css"), css);
fs.writeFileSync(path.join(docs, "app.js"), javascript);
fs.writeFileSync(path.join(docs, ".nojekyll"), "");
console.log(JSON.stringify({ output: docs, files: fs.readdirSync(docs).length, periods: periods.length }));
