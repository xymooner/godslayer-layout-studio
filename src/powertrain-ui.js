(function powerUI(){
'use strict';
const names={engine:'发动机',gearbox:'变速器齿轮组及余部',differential:'主减速器与差速器'},fields={mass:['质量','kg'],x:['纵向 x','mm'],y:['横向 y','mm']},parts=Object.keys(names);
const fmt=(n,d=0)=>Number(n).toLocaleString('zh-CN',{minimumFractionDigits:d,maximumFractionDigits:d});
function stationPlot(items,axleX,axleName) {
 const short={engine:'发动机',differential:'主减及差速器',gearbox:'变速器齿轮组'};
 const points=items.map(p=>({...p,dx:p.x-axleX})).sort((a,b)=>a.dx-b.dx);
 const lo=Math.min(0,...points.map(p=>p.dx)),hi=Math.max(0,...points.map(p=>p.dx)),pad=Math.max(75,(hi-lo)*.09);
 const px=n=>105+316*(n-lo+pad)/(hi-lo+2*pad);
 const rows=points.map((p,i)=>{
   const x=px(p.dx),y=39+i*27,rtl=x>290;
   const offset=(p.dx>0?'+':'')+fmt(p.dx,1)+' mm';
   return `<g><text x="10" y="${y+4}" fill="#d8e2e0">${short[p.id]}</text><path d="M103 ${y} H430" stroke="#435861" stroke-width=".8"/><circle cx="${x}" cy="${y}" r="4.8" fill="${({engine:'#fab373',gearbox:'#80bded',differential:'#d6a7e6'})[p.id]}"/><text x="${x+(rtl?-9:9)}" y="${y-3}" text-anchor="${rtl?'end':'start'}" stroke="#17272f" paint-order="stroke" stroke-width="3" fill="#f3ede1">${offset}</text></g>`;
 }).join('');
 return `<svg width="100%" style="max-width:40rem;display:block" viewBox="0 0 442 116" role="img" aria-label="三个部件质心沿车长的位置；车头向左，按实际坐标排列"><rect width="442" height="116" rx="3" fill="#17272f"/><g font-family="system-ui,sans-serif" font-size="12"><text x="10" y="17" fill="#adbfbd">车头 ←</text><text x="430" y="17" text-anchor="end" fill="#adbfbd">→ 车尾</text><path d="M${px(0)} 22 V101" stroke="#a3bdb6" stroke-dasharray="3 3"/>${rows}<text x="${px(0)}" y="111" fill="#ccd8d2" text-anchor="middle">${axleName}轴 0</text></g></svg>`;
}
function row(id){
 const cells=Object.entries(fields).map(([key,[label,unit]])=>{const [min,max]=window.GodslayerModel.limits[key];return `<td><input type="number" step="any" data-power-field="${key}" data-id="${id}" min="${min}" max="${max}" aria-label="${names[id]} ${label}（${unit}）"></td>`;}).join('');
 return `<tr><th scope="row"><button type="button" class="pt-select-part" data-select-part="${id}">${names[id]}</button></th>${cells}</tr>`;
}
function init(panel,b){
 panel.classList.add('panel','pt-panel');panel.innerHTML=`<div class="panel-heading"><div><div class="micro">POWERTRAIN PACKAGING</div><h2>动力总成布置 · 旧草案</h2></div><label class="pt-layout">编辑方案<select data-pt="layout"><option value="ff">旧 A · 前置前驱</option><option value="mr">旧 B · 中置后驱</option></select></label></div>
 <div data-pt="mrReference" hidden><button type="button" class="button" data-pt="preset718">718 式纵置 · 六速手动结构参考</button><p class="pt-hint">套用后，发动机位于后轴前方，变速驱动桥的差速输出对齐后轴，主齿轮组布置在其后方。部件质量沿用 B 方案，图中的尺寸和质心取模型估算。<a href="https://www.design911.co.uk/diagrams/d/46192/0/" target="_blank" rel="noopener">982 六速手动总成图 ↗</a> · <a href="https://www.design911.co.uk/diagrams/d/46194/0/" target="_blank" rel="noopener">差速器与法兰 ↗</a></p></div>
 <div class="pt-controls"><label>发动机曲轴方向<select data-pt="orientation"><option value="transverse">横置 · 曲轴左右向</option><option value="longitudinal">纵置 · 曲轴前后向</option></select></label><label>变速齿轮组相对发动机<select data-pt="gearboxSide"></select></label><label>主减速器与差速器<select data-pt="differentialMount"><option value="integrated">集成在变速驱动桥内</option><option value="separate">独立壳体</option></select></label></div>
 <div class="pt-figure"><svg class="pt-zoom" aria-label="当前动力总成与驱动半轴的俯视示意"></svg><div class="pt-legend"><span style="--c:#F39555">发动机</span><span style="--c:#67AEF4">变速齿轮组</span><span style="--c:#D1A1EA">主减与差速器</span><span style="--c:#6ddfd0">驱动半轴</span></div></div>
 <section data-pt="stationPanel"><h3>三个质心的纵向位置</h3><div data-pt="stations"></div><p class="pt-hint" data-pt="housing"></p></section><p class="pt-flow" data-pt="flow"></p><p class="pt-change" data-pt="status" role="status"></p>
 <div class="pt-stats"><div><small>总成质量</small><strong data-pt="mass"></strong></div><div><small>总成质心 (x, y)</small><strong data-pt="cg"></strong></div><div><small>绕总成质心的横摆惯量</small><strong data-pt="inertia"></strong></div></div>
 <table class="pt-table"><caption>三个部件分别计量</caption><thead><tr><th>部件</th><th>质量 kg</th><th>纵向 x mm</th><th>横向 y mm</th></tr></thead><tbody>${parts.map(row).join('')}</tbody></table>
 <p class="pt-hint">表中坐标均从前轴和车身中心线起算，向后与向右为正。切换朝向时以发动机质心为基准。蓝色质量项包括挡位齿轮、轴、壳体等余部，紫色质量项单列主减速器与差速器。</p>
 <p class="pt-shafts" data-pt="shafts"></p><p class="pt-hint">绿色线连接差速器输出端和驱动轮，长度为俯视投影。部件初始质量拆分和安装偏移为估算，可替换为实测值。接口、球笼角度及悬架全行程需用三维硬点校核。</p>`;
 const get=k=>panel.querySelector('[data-pt="'+k+'"]');let sideOrientation='';
 function edit(fn){try{if(fn()===false)throw Error();get('status').textContent='';}catch{get('status').textContent='本次修改超出模型范围，已保留原值。';}render();}
 function render(){
  const layout=b.getLayout(),scenario=b.getPair()[layout],config=scenario.powertrain;const items=parts.map(id=>scenario.components.find(c=>c.id===id));get('layout').value=layout;
  if(sideOrientation!==config.orientation){const list=config.orientation==='transverse'?[['left','发动机左侧'],['right','发动机右侧']]:[['front','发动机前方'],['rear','发动机后方']];get('gearboxSide').replaceChildren(...list.map(([v,l])=>new Option(l,v)));sideOrientation=config.orientation;}
  for(const key of ['orientation','gearboxSide','differentialMount'])get(key).value=config[key];
  const axle=layout==='ff'?'前':'后';
  get('mrReference').hidden=layout!=='mr';
  get('stationPanel').hidden=config.orientation!=='longitudinal';
  if(config.orientation==='longitudinal') get('stations').innerHTML=stationPlot(items,layout==='mr'?scenario.wheelbase:0,axle);
  get('housing').textContent=config.differentialMount==='integrated'?'蓝色齿轮组和紫色差速器属于同一变速驱动桥。两个点表示各质量组的质心，齿轮组的挡位选择与差速器两侧的输出法兰分处不同位置。':'蓝色齿轮组与紫色主减、差速器各有独立壳体，橙色虚线标出壳体间的连接。';
  window.GodslayerDrawing.render(panel.querySelector('.pt-zoom'),scenario,null,layout,b.getTrack(layout),b.getDrawingOptions?.(layout));
  get('flow').textContent=config.differentialMount==='integrated'?'动力路径　发动机 → 变速齿轮组 → 同壳主减速器与差速器 → 左右半轴 → '+axle+'轮。移动同壳任一件时，另一件随动。':'动力路径　发动机 → 变速箱 → 连接轴 → 独立主减速器与差速器 → 左右半轴 → '+axle+'轮。现在可以单独移动差速器；连接轴和支架质量须自行计入。';
  const mass=items.reduce((m,p)=>m+p.mass,0);get('mass').textContent=fmt(mass,1)+' kg';
  if(mass){const x=items.reduce((m,p)=>m+p.mass*p.x,0)/mass,y=items.reduce((m,p)=>m+p.mass*p.y,0)/mass;const iz=items.reduce((m,p)=>m+p.mass*(p.kz**2+(p.x-x)**2+(p.y-y)**2)/1e6,0);get('cg').textContent='('+fmt(x)+', '+fmt(y)+') mm';get('inertia').textContent=fmt(iz,1)+' kg·m²';}else{get('cg').textContent='—';get('inertia').textContent='—';}
  for(const el of panel.querySelectorAll('[data-power-field]')){const p=items.find(c=>c.id===el.dataset.id);el.value=String(Number(p[el.dataset.powerField].toFixed(4)));}
  const g=window.GodslayerPowertrain.geometry(scenario,layout,b.getTrack(layout));get('shafts').textContent=axle+'轴驱动　左半轴 '+fmt(g.shaftLeftMm)+' mm　/　右半轴 '+fmt(g.shaftRightMm)+' mm';
 }
 get('layout').onchange=e=>{b.selectLayout(e.target.value);get('status').textContent='';render();};
 get('preset718').onclick=()=>{if(b.getLayout()!=='mr')return;let ok=false;try{ok=b.apply718()!==false;}catch{}render();get('status').textContent=ok?'已套用 718 式纵置结构，B 方案的差速输出已对齐后轴。':'未能套用结构。请核对当前轴距与部件坐标范围。';};
 for(const k of ['orientation','gearboxSide','differentialMount'])get(k).onchange=e=>edit(()=>b.changeArchitecture(b.getLayout(),{[k]:e.target.value}));
 for(const btn of panel.querySelectorAll('[data-select-part]'))btn.onclick=()=>b.selectPart(b.getLayout(),btn.dataset.selectPart);
 for(const el of panel.querySelectorAll('[data-power-field]')){el.onchange=()=>{const n=el.valueAsNumber,k=el.dataset.powerField,[lo,hi]=window.GodslayerModel.limits[k];if(!Number.isFinite(n)||n<lo||n>hi){get('status').textContent='可用范围为 '+lo+' 至 '+hi+'。';render();return;}edit(()=>b.changeComponent(b.getLayout(),el.dataset.id,{[k]:n}));};el.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();el.blur()}};}
 panel.querySelector('.pt-zoom').onclick=e=>{const marker=e.target.closest('[data-id]');if(marker)b.selectPart(b.getLayout(),marker.dataset.id);};
 render();return {render};
}window.GodslayerPowerUI=Object.freeze({init});
})();
