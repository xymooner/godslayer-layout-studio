(function architectureStudio(root){
  'use strict';
  const sideNames={baseline:'原车',candidate:'对照'};
  const kindLabels={ff:'FF · 前置前驱',fr:'FR · 前置后驱',awd:'AWD · 前置四驱',mr:'MR · 718 式中置后驱'};
  const shortName={engine:'发动机',gearbox:'变速箱',transfer:'取力机构',propShaft:'传动轴',rearDiff:'后差速器'};
  const driveColors={engine:'#ffb776',gearbox:'#8dc6ef',differential:'#d4a3df',transfer:'#b8c980',propShaft:'#d5c3a5',rearDiff:'#d4a3df'};
  const fieldLabels={mass:['部件质量','kg'],x:['纵向 x','mm'],y:['横向 y','mm'],z:['离地高度 z','mm'],kz:['回转半径 kz','mm']};
  const metrics=[['mass','整车质量','kg'],['cgX','纵向质心 x','mm'],['cgY','横向质心 y','mm'],['cgZ','质心高度 z','mm'],['frontKg','前轴静载','kgf'],['rearKg','后轴静载','kgf'],['frontPct','前轴占比','%'],['rearPct','后轴占比','%'],['yawInertia','横摆惯量','kg·m²'],['frontTransferKg','制动向前转移','kgf'],['rightTransferKg','横向向右转移','kgf']];
  const flow={ff:'发动机 → 变速箱 → 前差速器 → 前轮',fr:'发动机 → 变速箱 → 传动轴 → 后差速器 → 后轮',awd:'变速箱 → 前差速器 → 前轮　｜　取力机构 → 传动轴 → 后差速器 → 后轮',mr:'中置发动机 → 纵置变速箱 → 主减速器与后差速器 → 后轮'};
  const num=(v,d=1)=>Number.isFinite(v)?(Math.abs(v)<.5*10**(-d)?0:v).toLocaleString('zh-CN',{maximumFractionDigits:d}):'—';
  const signed=(v,d=1)=>v>=.5*10**(-d)?'+'+num(v,d):num(v,d);
  const clone=v=>JSON.parse(JSON.stringify(v));
  const partName=(p,kind)=>p.id==='differential'?(['ff','awd'].includes(kind)?'前差速器':'后差速器'):(shortName[p.id]||p.label||p.name||p.id);

function markup(){
  const kinds=Object.entries(kindLabels).map(([k,label])=>`<option value="${k}">${label}</option>`).join('');
  const row=(metric,label,unit)=>`<tr><th scope="row">${label} <small>${unit}</small></th>${['baseline','candidate','delta'].map(s=>`<td data-ar-value="${s}" data-ar-metric="${metric}">—</td>`).join('')}</tr>`;
  return `<div class="ar-head"><div><div class="micro">DRIVETRAIN ARCHITECTURE</div><h2>原车与移植</h2></div><div class="ar-actions"><button type="button" class="button quiet" data-ar-undo>撤销上次修改</button><button type="button" class="button" data-ar-open-mods>比较单项改装</button></div></div>
    <div class="ar-lead"><p><strong data-ar-vehicle></strong>　选定原车与对照布局。两侧可选相同架构，以比较部件移动或减重。</p><div class="ar-lead-buttons"><button type="button" class="button" data-ar-copy>复制原车到对照</button><div class="ar-views" role="group" aria-label="示意图视角"><button type="button" data-ar-view="plan">俯视 x–y</button><button type="button" data-ar-view="side">侧视 x–z</button></div></div></div>
    <div class="ar-pair">${Object.entries(sideNames).map(([key,name])=>`<article class="ar-card" data-ar-card="${key}"><div class="ar-card-head"><label>${name}<select data-ar-kind="${key}" aria-label="${name}驱动布局">${kinds}</select></label></div><div data-ar-map="${key}"></div><p data-ar-flow="${key}"></p><div class="ar-summary"><div><small>前 / 后静载</small><strong data-ar-split="${key}">—</strong></div><div><small>整车质心高</small><strong data-ar-z="${key}">—</strong></div></div></article>`).join('')}</div>
    <div class="ar-caption"><span class="ar-cg-symbol">⊕</span> 整车质心　·　车身轮廓为示意。点线显示传动连接，色块定位部件质心。两图采用相同比例。</div>
    <p class="ar-error" role="status" data-ar-error hidden></p>
    <div class="ar-work"><section class="panel ar-edit"><div class="micro">COMPONENT GEOMETRY</div><h3>部件位置与质量</h3>
      <div class="ar-selects"><label>编辑哪一侧<select data-ar-edit-side><option value="candidate">对照方案</option><option value="baseline">原车方案</option></select></label><label>部件<select data-ar-part></select></label></div>
      <div class="ar-fields">${Object.entries(fieldLabels).map(([k,[name,unit]])=>`<label>${name} <small>${unit}</small><input type="number" step="any" inputmode="decimal" data-ar-field="${k}" aria-label="${name}，${unit}"></label>`).join('')}</div>
      <p>前轴中心线为 x = 0，向车尾为正。y 自车辆中线向右，z 自地面向上。kz 为部件绕自身垂直轴的回转半径。</p>
      <div class="ar-actions"><button type="button" class="button" data-ar-lower>发动机降低 20 mm</button><button type="button" class="button quiet" data-ar-reset>撤回此部件校正</button></div>
      <p data-ar-part-note></p><p class="ar-inherit">对照沿用原车校准后的车身、驾驶员、油箱和车桥。同架构沿用原车全部部件。换架构时，保留单独填写的发动机质量和回转半径，并采用该架构的安装位置。</p>
      <details class="ar-cal"><summary>原车实测整车质心高度</summary><label>含乘员和油量的原车质心高 <small>mm</small><input type="number" step="any" min="0" max="2000" inputmode="decimal" data-ar-height aria-label="原车实测整车质心高度" placeholder="未测量可留空"></label><p>原车部件修改后，模型按测量目标拟合共同车身。填写实测质心高时，车身的 z 由拟合决定。留空使用各部件的示例高度。</p></details>
      <p class="ar-status" data-ar-info role="status" aria-live="polite"></p>
    </section><section class="panel ar-results"><div class="micro">GEOMETRY &amp; LOAD TRANSFER</div><div class="ar-result-head"><h3>质量与轴荷差值</h3><button type="button" class="button" data-ar-dynamics>查看两方案四轮载荷</button></div>
      <table class="ar-table"><thead><tr><th scope="col">指标</th><th scope="col">原车</th><th scope="col">对照</th><th scope="col">对照 − 原车</th></tr></thead><tbody>
      ${metrics.map(([k,l,u])=>row(k,l,u)).join('')}
      </tbody></table><p data-ar-condition></p><p data-ar-contact hidden></p>
    </section></div>
    <div class="panel ar-sense"><div><div class="micro">HEIGHT SENSITIVITY</div><h3>动力总成安装高度的影响</h3></div><p data-ar-sense></p>
      <details class="ar-range"><summary>整车质心高度未知时，按范围估算制动转移</summary><p>输入原车整车质心高的上下限。区间读数使用当前原车质量、轴距和制动 g 值，单独估算向前轴转移的载荷。</p><div class="ar-range-fields"><label>下限 <small>mm</small><input type="number" step="any" min="0" max="2000" data-ar-range="low" aria-label="原车整车质心高度下限，毫米"></label><label>上限 <small>mm</small><input type="number" step="any" min="0" max="2000" data-ar-range="high" aria-label="原车整车质心高度上限，毫米"></label><button type="button" class="button" data-ar-range-apply>应用范围</button><button type="button" class="button quiet" data-ar-range-clear>清除</button></div><p data-ar-range-result aria-live="polite"></p></details></div>
    <details class="ar-notes"><summary>架构假设与 718 参考资料</summary><div><p>FF 将动力送往前轮。FR 由纵向传动轴带动后差速器。前置 AWD 通过取力机构分流，前、后桥各有差速器。布局切换时保留相应方案独立的部件校正。</p><p>MR 参考 2017 年起 718 Cayman（982）G82.00 / G82.20 六速手动传动桥。发动机在后轴前，差速输出近后轴，齿轮箱壳段向车尾延伸。变速齿轮组与主减速器、后差速器分别计入质量，可共壳安装。总成质量、安装坐标和部件形状使用当前车辆的概念模板，未按保时捷实车测绘。</p><p><a data-ar-source href="https://newsroom.porsche.com/en_US/products/porsche-718-cayman-718-cayman-s-19875.html" target="_blank" rel="noopener">Porsche 718 Cayman 官方资料 ↗</a>　<a href="https://www.design911.co.uk/uploads/global/gallery/718_982_Cayman_2017.pdf#page=112" target="_blank" rel="noopener">PET 302-00 壳体图 · 第 112 页 ↗</a>　<a href="https://www.design911.co.uk/uploads/global/gallery/718_982_Cayman_2017.pdf#page=114" target="_blank" rel="noopener">PET 302-05 差速器图 · 第 114 页 ↗</a></p></div></details>`;
}
function frameFor(results,view){
  const xs=[],ys=[],zs=[];
  for(const s of Object.keys(sideNames)){
    const b=results[s];if(!b?.scenario)continue;
    const {wheelbase,components}=b.scenario;
    xs.push(-270,wheelbase+270);ys.push(b.setup.frontTrack/2+100,b.setup.rearTrack/2+100);
    for(const c of components){xs.push(c.x);ys.push(Math.abs(c.y));zs.push(c.z);}
    xs.push(b.metrics.cgX);ys.push(Math.abs(b.metrics.cgY));zs.push(b.metrics.cgZ);
  }
  if(!xs.length)return null;
  const min=Math.min(...xs)-100,max=Math.max(...xs)+100;
  const scale=Math.min(438/(max-min),view==='plan'?99/(2*Math.max(200,...ys)):90/Math.max(1000,...zs));
  return {scale,px:x=>241+(x-(min+max)/2)*scale,py:v=>view==='plan'?88-v*scale:132-v*scale};
}
function geometry(side,data,frame,view,selected){
  if(!data?.scenario||!frame)return '<div class="ar-empty">当前输入无法生成此布局。</div>';
  const {scenario,setup,kind,metrics:m}=data,{px,py,scale}=frame,plan=view==='plan',L=scenario.wheelbase;
  const byId=Object.fromEntries(scenario.components.map(c=>[c.id,c]));
  const yy=c=>py(plan?c.y:c.z);
  const pxy=(x,y)=>`${x.toFixed(2)},${y.toFixed(2)}`;
  const pos=p=>pxy(px(p.x),yy(p));
  const xy=(x,v)=>pxy(px(x),py(v)),F=setup.frontTrack/2+68,R=setup.rearTrack/2+68;
  // Generic silhouette only. The component, axle and CG locations come from the model.
  const shell=plan?
    `M${xy(-313,0)} Q${xy(-327,F*.78)} ${xy(0,F)} Q${xy(L*.11,F*1.05)} ${xy(L*.25,F*.91)} L${xy(L*.70,R*.91)} Q${xy(L*.93,R*1.03)} ${xy(L,R)} Q${xy(L+290,R*.93)} ${xy(L+309,R*.56)} Q${xy(L+334,0)} ${xy(L+309,-R*.56)} Q${xy(L+290,-R*.93)} ${xy(L,-R)} Q${xy(L*.93,-R*1.03)} ${xy(L*.70,-R*.91)} L${xy(L*.25,-F*.91)} Q${xy(L*.11,-F*1.05)} ${xy(0,-F)} Q${xy(-327,-F*.78)} ${xy(-313,0)} Z`:
    `M${xy(-310,190)} Q${xy(-320,410)} ${xy(0,495)} L${xy(L*.18,575)} Q${xy(L*.28,895)} ${xy(L*.42,955)} Q${xy(L*.60,1020)} ${xy(L*.74,915)} L${xy(L*.94,610)} L${xy(L+250,530)} Q${xy(L+325,430)} ${xy(L+300,205)} Z`;
  const glass=plan?`M${xy(L*.31,F*.69)} Q${xy(L*.24,0)} ${xy(L*.31,-F*.69)} L${xy(L*.70,-R*.67)} Q${xy(L*.77,0)} ${xy(L*.70,R*.67)} Z`:
    `M${xy(L*.25,585)} Q${xy(L*.33,862)} ${xy(L*.43,900)} Q${xy(L*.58,959)} ${xy(L*.72,868)} L${xy(L*.87,620)} Z`;
  const links=[['engine','gearbox']];
  if(kind==='fr')links.push(['gearbox','propShaft'],['propShaft','differential']);
  else if(kind==='awd')links.push(['gearbox','differential'],['gearbox','transfer'],['transfer','propShaft'],['propShaft','rearDiff']);
  else links.push(['gearbox','differential']);
  const axles=[{x:0,name:'前轴',track:setup.frontTrack,z:setup.frontUnsprungHeight,diff:['ff','awd'].includes(kind)?byId.differential:null},{x:L,name:'后轴',track:setup.rearTrack,z:setup.rearUnsprungHeight,diff:kind==='ff'?null:kind==='awd'?byId.rearDiff:byId.differential}];
  let route=links.filter(([a,b])=>byId[a]&&byId[b]).map(([a,b])=>`M${pos(byId[a])} L${pos(byId[b])}`).join(' ');
  const wheels=axles.map(({x,name,track,z,diff})=>{
    // The wheel markers locate the hub station. Their drawn diameters are symbolic.
    const cx=px(x),rows=plan?[-track/2,track/2]:[0];
    let out=`<path d="M${cx} 33V141" stroke="#789196" stroke-width=".8" stroke-dasharray="4 4"/>`;
    for(const y of rows){
      const cy=py(y);
      if(diff&&plan)route+=` M${pos(diff)} L${pxy(cx,cy)}`;
      out+=plan?`<rect x="${cx-13}" y="${cy-3.5}" width="26" height="7" rx="1.5" fill="#344956" stroke="#96a9b1"/>`:`<path d="M${cx-7} ${cy}h14 M${cx} ${cy-4}v4" stroke="#a4b6bb" stroke-width="2"/>`;
      out+=`<circle cx="${cx}" cy="${cy}" r="1.7" fill="#c9d5d0"/>`;
    }
    out+=`<text x="${cx}" y="155" text-anchor="middle" font-size="9" fill="#adbdc0">${name}</text>`;return out;
  }).join('');
  const masses=scenario.components.filter(c=>driveColors[c.id]);
  const callouts=masses.slice().sort((a,b)=>a.x-b.x||a.y-b.y);
  const bands=[[],[]];callouts.forEach((c,i)=>bands[i%2].push(c));
  const labels=bands.map((parts,band)=>parts.map((c,i)=>{
    const anchor=parts.length===1?241:69+i*344/(parts.length-1);
    const y=band?178:19,elbow=band?155:34,color=driveColors[c.id];
    return `<path d="M${pos(c)} L${pxy(anchor,elbow)} V${band?y-11:y+3}" stroke="${color}" stroke-opacity=".72" stroke-width=".8" fill="none"/><text x="${anchor}" y="${y}" text-anchor="middle" font-size="11" fill="${color}" stroke="#16262d" stroke-width="2.5" paint-order="stroke">${partName(c,kind)}</text>`;
  }).join('')).join('');
  const dots=scenario.components.map(c=>{
    const cx=px(c.x),cy=yy(c),color=driveColors[c.id];
    const glyph=color?`<rect x="${cx-3.5}" y="${cy-3.5}" width="7" height="7" rx="1" fill="${color}" stroke="#192932"/>`:`<circle cx="${cx}" cy="${cy}" r="2.6" fill="#a9b5ac"/>`;
    // Arbitrary vehicle labels are not inserted into SVG markup.
    return '<g>'+glyph+(selected===c.id?`<circle cx="${cx}" cy="${cy}" r="7" fill="none" stroke="#f7f5da" stroke-width="1"/>`:'')+'</g>';
  }).join('');
  const cx=px(m.cgX),cy=py(plan?m.cgY:m.cgZ),ground=plan?'车辆右侧 ↑':'离地高度 ↑';
  return `<svg viewBox="0 0 482 185" role="img" aria-label="${sideNames[side]}${kindLabels[kind]}${plan?'俯视':'侧视'}传动和质心示意"><defs><pattern id="ar-grid-${side}" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M16 0H0V16" fill="none" stroke="#344750" stroke-width=".65"/></pattern></defs>
  <rect width="482" height="185" fill="#17282f"/><rect width="482" height="185" fill="url(#ar-grid-${side})"/>
  <path d="${shell}" fill="#30424a" stroke="#637980" stroke-width=".9"/><path d="${glass}" fill="#22363f" stroke="#526a72" stroke-width=".7"/>
  <path d="M17 ${py(0)}H465" stroke="#8aa3a6" stroke-width=".8" stroke-dasharray="${plan?'6 5':'0'}"/>
  ${wheels}<path d="${route}" fill="none" stroke="#8ad2c9" stroke-width="1.5" stroke-dasharray="3 2"/>
  ${labels}${dots}<g transform="translate(${cx} ${cy})" fill="#173538" stroke="#8ff2de" stroke-width="1.5"><circle r="5.2"/><path d="M-8 0H8 M0 -8V8"/></g>
  <text x="5" y="46" fill="#a9bdc0" font-size="8">← 车头</text><text x="477" y="46" text-anchor="end" fill="#a9bdc0" font-size="8">${ground}</text></svg>`;
}
function init(section,bridge){
  const A=root.GodslayerArchitecture;
  section.classList.add('ar-studio');section.innerHTML=markup();
  const q=s=>section.querySelector(s),qa=s=>Array.from(section.querySelectorAll(s));
  const sidePicker=q('[data-ar-edit-side]'),partPicker=q('[data-ar-part]'),height=q('[data-ar-height]'),status=q('[data-ar-info]');
  let view='plan',selectedId='engine',results=null,lastRange='';
  const compared=config=>A.compare(bridge.getPair(),{setups:bridge.getSetups(),condition:bridge.getCondition()},config,bridge.getVehicle());
  const message=(text,error=false)=>{status.textContent=text;status.classList.toggle('ar-error',error);};
  function redraw(){
    const cfg=bridge.getState(),frame=frameFor(results,view),vehicle=bridge.getVehicle();
    q('[data-ar-vehicle]').textContent=vehicle?.name||'当前车辆';
    for(const k of Object.keys(sideNames)){
      const b=results[k],kind=cfg[k];
      q(`[data-ar-kind="${k}"]`).value=kind;
      q(`[data-ar-map="${k}"]`).innerHTML=geometry(k,b,frame,view,k===sidePicker.value?selectedId:null);
      q(`[data-ar-flow="${k}"]`).textContent=flow[kind];
      q(`[data-ar-split="${k}"]`).textContent=b?num(b.metrics.frontPct)+' / '+num(b.metrics.rearPct)+' %':'—';
      q(`[data-ar-z="${k}"]`).textContent=b?num(b.metrics.cgZ)+' mm':'—';
    }
    for(const btn of qa('[data-ar-view]'))btn.setAttribute('aria-pressed',String(btn.dataset.arView===view));
  }
  function currentSide(){return results?.[sidePicker.value];}
  function currentPart(){return currentSide()?.scenario.components.find(c=>c.id===partPicker.value);}
  function render(){
    const config=bridge.getState();results=compared(config);
    const side=sidePicker.value,b=results[side];
    const error=q('[data-ar-error]');error.textContent=results.error||'';error.hidden=!results.error;
    const choices=b?.scenario.components||[];
    partPicker.replaceChildren(...choices.map(c=>new Option(partName(c,b.kind),c.id)));
    if(!choices.some(c=>c.id===selectedId))selectedId=choices.find(c=>c.id==='engine')?.id||choices[0]?.id||'engine';
    partPicker.value=selectedId;partPicker.disabled=!choices.length;
    const c=currentPart(),over=config.overrides[side][config[side]]||{};
    for(const el of qa('[data-ar-field]')){
      const k=el.dataset.arField,range=A.bounds[k];el.min=range[0];el.max=range[1];el.disabled=!c;el.value=c?c[k]:'';
    }
    const engine=choices.find(p=>p.id==='engine');
    q('[data-ar-lower]').disabled=!engine||engine.z<20;
    q('[data-ar-reset]').disabled=!over[selectedId]||!Object.keys(over[selectedId]).length;
    q('[data-ar-part-note]').textContent=c?(over[c.id]&&Object.keys(over[c.id]).length?'此部件已单独校正。其余字段沿用此布局的基准。':'当前部件沿用此布局的基准值。'):'';
    height.value=config.cgHeight??'';
    for(const [k] of metrics){
      const read=s=>s?(s.metrics[k]??s.loads[k]):null;
      const a=read(results.baseline),d=read(results.candidate);
      for(const [key,value] of [['baseline',a],['candidate',d],['delta',Number.isFinite(a)&&Number.isFinite(d)?d-a:null]]){
        const el=q(`[data-ar-value="${key}"][data-ar-metric="${k}"]`);
        el.textContent=Number.isFinite(value)?(key==='delta'?signed:num)(value,k.endsWith('Pct')?2:1):'—';
      }
    }
    const condition=bridge.getCondition();
    q('[data-ar-condition]').textContent=`当前工况　制动 ${num(condition.brakeG,2)} g · 横向 ${signed(condition.lateralG,2)} g。占比差值单位为百分点。`;
    const flags=Object.keys(sideNames).filter(k=>results[k]&&results[k].loads.validContact===false).map(k=>sideNames[k]);
    const note=q('[data-ar-contact]');note.hidden=!flags.length;
    note.textContent=flags.length?flags.join('、')+'已到达四轮接地边界，载荷数值仅用于识别卸载。':'';
    const sweep=q('[data-ar-sense]');
    const boundsRange=config.heightRange||null,rangeKey=JSON.stringify(boundsRange);
    if(lastRange!==rangeKey){
      lastRange=rangeKey;
      for(const name of ['low','high'])q('[data-ar-range="'+name+'"]').value=boundsRange?.[name]??'';
    }
    const interval=results.baseline?.heightRange;
    const display=q('[data-ar-range-result]');
    display.classList.remove('ar-error');
    display.textContent=interval?'原车整车质心 '+num(interval.low)+'–'+num(interval.high)+' mm，当前制动向前转移 '+num(interval.brakeLowKg)+'–'+num(interval.brakeHighKg)+' kgf。':boundsRange?'当前原车参数无法计算这组区间。':'可留空。区间估算独立于上方的标称质心和轴荷结果。';
    const ranges=Object.keys(sideNames).filter(k=>results[k]?.sensitivity).map(k=>{
      const s=results[k].sensitivity;
      return sideNames[k]+'质心高 '+num(s.lowCgZ)+'–'+num(s.highCgZ)+' mm，制动前移 '+num(s.lowFrontTransferKg)+'–'+num(s.highFrontTransferKg)+' kgf';
    });
    sweep.textContent=ranges.length?'动力总成各部件高度同步 ±30 mm，受离地高度范围约束。'+ranges.join('。')+'。':'改变所选部件高度，可在差值表查看整车质心高及制动载荷转移。';
    q('[data-ar-undo]').disabled=!bridge.canUndo();
    redraw();
  }
  function save(next,ok){
    if(!A.validate(next)){message('参数超出该布局的可用范围。',true);render();return false;}
    const result=bridge.change(next);
    if(result===false||typeof result==='string'){message(typeof result==='string'?result:(compared(next).error||'修改未能应用，请核对质量、位置和校准值。'),true);render();return false;}
    render();message(ok);return true;
  }
  function changePart(id,field,value){
    const config=clone(bridge.getState()),side=sidePicker.value,group=config.overrides[side][config[side]],range=A.bounds[field];
    if(!Number.isFinite(value)||value<range[0]||value>range[1]){message('请输入 '+num(range[0])+' 至 '+num(range[1])+' 之间的数值。',true);render();return;}
    group[id]={...group[id],[field]:value};
    save(config,'已更新'+sideNames[side]+'的部件校正。');
  }
  for(const el of qa('[data-ar-kind]'))el.addEventListener('change',()=>{
    const next=clone(bridge.getState());next[el.dataset.arKind]=el.value;save(next,'已更新驱动布局。');
  });
  sidePicker.addEventListener('change',()=>{bridge.onSelectSide?.(sidePicker.value);selectedId='engine';message('');render();});
  partPicker.addEventListener('change',()=>{selectedId=partPicker.value;message('');render();});
  for(const el of qa('[data-ar-field]'))el.addEventListener('change',()=>changePart(partPicker.value,el.dataset.arField,el.valueAsNumber));
  for(const el of qa('input[type=number]'))el.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();el.blur();}});
  height.addEventListener('change',()=>{
    const cfg=clone(bridge.getState()),v=height.valueAsNumber;
    if(height.validity.badInput||height.value!==''&&(!Number.isFinite(v)||v<0||v>2000)){message('质心高度范围为 0 至 2,000 mm。',true);render();return;}
    cfg.cgHeight=height.value===''?null:v;save(cfg,'已更新原车质心高度基准。');
  });
  q('[data-ar-reset]').addEventListener('click',()=>{
    const cfg=clone(bridge.getState()),side=sidePicker.value;delete cfg.overrides[side][cfg[side]][partPicker.value];save(cfg,'此部件已恢复布局基准。');
  });
  q('[data-ar-lower]').addEventListener('click',()=>{
    const engine=currentSide()?.scenario.components.find(p=>p.id==='engine');if(!engine)return;
    view='side';selectedId='engine';changePart('engine','z',engine.z-20);
  });
  for(const btn of qa('[data-ar-view]'))btn.addEventListener('click',()=>{view=btn.dataset.arView;redraw();});
  q('[data-ar-range-apply]').addEventListener('click',()=>{
    const low=q('[data-ar-range="low"]').valueAsNumber,high=q('[data-ar-range="high"]').valueAsNumber;
    if(!Number.isFinite(low)||!Number.isFinite(high)||low<0||high>2000||low>high){
      const display=q('[data-ar-range-result]');display.textContent='请填写 0 至 2,000 mm 的上下限，并确保下限不大于上限。';display.classList.add('ar-error');return;
    }
    const cfg=clone(bridge.getState());cfg.heightRange={low,high};save(cfg,'已更新原车整车质心高度范围。');
  });
  q('[data-ar-range-clear]').addEventListener('click',()=>{
    const cfg=clone(bridge.getState());cfg.heightRange=null;lastRange='';save(cfg,'已清除整车质心高度范围。');
  });
  q('[data-ar-undo]').addEventListener('click',()=>{bridge.undo();render();message('已撤销上次修改。');});
  q('[data-ar-copy]').addEventListener('click',()=>{
    const ok=bridge.copyBaseline();
    if(ok!==true){message(ok||'复制失败。',true);return;}
    sidePicker.value='candidate';selectedId='engine';
    render();message('对照已复制原车布局和底盘参数，可以单独调整。');
  });
  q('[data-ar-dynamics]').addEventListener('click',()=>bridge.openDynamics(sidePicker.value));
  q('[data-ar-open-mods]').addEventListener('click',()=>bridge.openMods());
  render();return {render,selectPart(side,id){if(!Object.hasOwn(sideNames,side))return;sidePicker.value=side;selectedId=id||'engine';render();}};
}
  root.GodslayerArchitectureUI=Object.freeze({init});
})(window);
