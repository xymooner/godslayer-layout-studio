(() => {
  'use strict';
  const M = window.GodslayerModel;
  const D = window.GodslayerDrawing;
  const Loads = window.GodslayerLoads, Tires = window.GodslayerTires;
  const $ = id => document.getElementById(id);
  const layouts = ['ff', 'mr'];
  const titles = { ff:'前置前驱', mr:'中置后驱' };
  const codes = { ff:'A', mr:'B' };
  const legacySchema = 'godslayer-207/layout-pair/1';
  const oldSchema='godslayer-207/layout-pair/2', powerSchema='godslayer-207/layout-pair/3', packSchema='godslayer-207/layout-pair/4', wideSchema='godslayer-207/layout-pair/5', vehicleSchema='godslayer-207/layout-pair/6', schema='godslayer-207/layout-pair/7';
  const schemas=[schema,vehicleSchema,wideSchema,packSchema,powerSchema,oldSchema,legacySchema];
  const P=window.GodslayerPowertrain, Pack=window.GodslayerPackaging, Wide=window.GodslayerWidebody;
  const Vehicle=window.GodslayerVehicle, Mods=window.GodslayerMods, Arch=window.GodslayerArchitecture;
  const Sensitivity=window.GodslayerSensitivity;
  const Weighing=window.GodslayerValidationRecord;
  const sideKeys=['baseline','candidate'];
  const isSide=key=>sideKeys.includes(key);
  const draftKey = schema + '/draft', garageKey = schema + '/garage';
  const fields = [
    ['x', '纵向位置 x', 'mm'], ['y', '横向位置 y', 'mm'],
    ['mass', '部件质量', 'kg'], ['kz', '回转半径 k', 'mm']
  ];
  const copy = x => JSON.parse(JSON.stringify(x));
  const fmt = (x, n=1) => new Intl.NumberFormat('zh-CN', {minimumFractionDigits:n, maximumFractionDigits:n}).format(Math.abs(x) < 0.5 * 10 ** -n ? 0 : x);
  const signed = (x, n=1) => (x > 0.5 * 10 ** -n ? '+' : '') + fmt(x,n);
  const lengthBound = (value, fallback, max) => typeof value === 'string' ? value.trim().slice(0,max) || fallback : fallback;
  function fresh() { return {ff:M.createScenario('ff'), mr:M.createScenario('mr')}; }
  function defaultSetup() { return {...Loads.defaults(),...Tires.defaults()}; }
  function defaultDynamics() { return {condition:{brakeG:0.5,lateralG:0.25},setups:{ff:defaultSetup(),mr:defaultSetup()}}; }
  function defaultBodies() { return {ff:Wide.defaults(),mr:Wide.defaults()}; }
  function cleanBodyOverrides(value={baseline:{},candidate:{}}) {
    const result={baseline:{},candidate:{}};
    for(const side of sideKeys){
      const patch=value?.[side];
      if(!patch||typeof patch!=='object'||Array.isArray(patch)||
         Object.keys(patch).some(k=>!Object.hasOwn(Wide.defaults(),k))||!Wide.validate({...Wide.defaults(),...patch}))
        throw Error('原车或对照方案的轮拱参数无效。');
      result[side]={...patch};
    }
    return result;
  }
  function nativeFrom(state) {
    return copy({layouts:state.layouts,setups:state.dynamics.setups,bodies:state.widebody});
  }
  function cleanReference(ref) {
    return {layouts:cleanPair(ref.layouts),setups:cleanDynamics({condition:{brakeG:0,lateralG:0},setups:ref.setups}).setups,
      bodies:{ff:Wide.clean(ref.bodies.ff),mr:Wide.clean(ref.bodies.mr)}};
  }
  function defaultMods() { return {ff:Mods.defaults(),mr:Mods.defaults()}; }
  function originalRecipes(saved) {
    return Object.fromEntries(Object.keys(Arch.names).map(key=>[key,saved===undefined?Mods.defaults():Mods.clean(saved?.[key])]));
  }
  function factoryState() {
    return {layouts:fresh(),dynamics:defaultDynamics(),widebody:defaultBodies(),packaging:Pack.defaults()};
  }
  function recoverGeometry(source,version) {
    return {
      packaging:[schema,vehicleSchema,wideSchema,packSchema].includes(version)?Pack.clean(source.packaging):Pack.defaults(),
      widebody:[schema,vehicleSchema,wideSchema].includes(version)?{ff:Wide.clean(source.widebody?.ff),mr:Wide.clean(source.widebody?.mr)}:defaultBodies(),
      vehicle:[schema,vehicleSchema].includes(version)?Vehicle.clean(source.vehicle):Vehicle.defaults(),
      mods:[schema,vehicleSchema].includes(version) && source.mods!==undefined?{ff:Mods.clean(source.mods?.ff),mr:Mods.clean(source.mods?.mr)}:defaultMods(),
      architecture:version===schema?Arch.clean(source.architecture):Arch.defaults(),
      comparisonReference:version===schema && source.comparisonReference!=null?cleanReference(source.comparisonReference):null,
      bodyOverrides:cleanBodyOverrides(version===schema?source.bodyOverrides:undefined),
      validationRecords:Weighing.clean(version===schema?source.validationRecords:undefined),
      sensitivity:version===schema && source.sensitivity!==undefined?Sensitivity.clean(source.sensitivity):Sensitivity.defaults(),
      originalMods:originalRecipes(version===schema?source.originalMods:undefined)
    };
  }
  function pickNumbers(source, keys) { return Object.fromEntries(keys.map(key=>[key,source?.[key]])); }
  function cleanDynamics(source) {
    const condition=pickNumbers(source?.condition,['brakeG','lateralG']);
    if (!Loads.validateCondition(condition)) throw Error('制动工况超出模型范围。');
    const setups={};
    for (const key of layouts) {
      const setup=pickNumbers(source?.setups?.[key],Object.keys(defaultSetup()));
      if (!Loads.validate(setup) || !Tires.validate(setup)) throw Error('轮胎或底盘参数不完整或超出范围。');
      setups[key]=setup;
    }
    return {condition,setups};
  }
  function cleanPair(pair) {
    if (!pair) throw Error('缺少布局。');
    return Object.fromEntries(layouts.map(key=>[key,P.migrate(pair[key],key)]));
  }
  function record(input) {
    if (!schemas.includes(input?.schema)) throw Error('请选择本设计台导出的布局 JSON。');
    return { schema, name:lengthBound(input.name,'设计草稿',64), note:lengthBound(input.note,'',400),
      created:Number.isFinite(input.created) && !isNaN(new Date(input.created)) ? input.created : Date.now(),
      layouts:cleanPair(input.layouts), dynamics:input.schema===legacySchema?defaultDynamics():cleanDynamics(input.dynamics),
      ...recoverGeometry(input,input.schema) };
  }
  function load(key) {
    try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
  }
  function readGarage() {
    const arr = schemas.map(s=>load(s+'/garage')).find(Array.isArray);
    if (!Array.isArray(arr)) return [];
    return arr.flatMap(v => { try { return [record(v)]; } catch { return []; } });
  }
  let pair = fresh(), experiment = defaultDynamics(), packaging=Pack.defaults(), widebody=defaultBodies(), vehicle=Vehicle.defaults(), mods=defaultMods(), active = 'ff', part = 'engine', garage = readGarage(), undo = null;
  let architecture=Arch.defaults(),originalMods=originalRecipes(),modsSource='original';
  let comparisonReference=nativeFrom({layouts:pair,dynamics:experiment,widebody}),bodyOverrides=cleanBodyOverrides();
  let validationRecords=Weighing.defaults(),scalePanel=null,wideScope='baseline',dynamicsScope='baseline';
  let dynPanel=null, powerPanel=null, packPanel=null, widePanel=null, vehiclePanel=null, modsPanel=null, archPanel=null, view='studio', beforeGarage='studio';
  let sensitivity=Sensitivity.defaults(), sensitivityPanel=null, sensitivityCache=null, sensitivityKey=null;
  let comparisonCards=null, comparisonEditor=null, comparisonSide='baseline', comparisonPart='engine';
  const sideForSlot=slot=>slot==='ff'?'baseline':'candidate';
  for(const version of schemas) {
    const draft=load(version+'/draft');
    if(!draft) continue;
    try {
      const recovered={layouts:cleanPair(draft.layouts),
        dynamics:version===legacySchema?defaultDynamics():cleanDynamics(draft.dynamics),
        ...recoverGeometry(draft,version)};
      restore(recovered);
      if (layouts.includes(draft.active)) active = draft.active;
      if (pair[active].components.some(p => p.id === draft.part)) part = draft.part;
      if (version===schema && ['arch','vehicle','mods','widebody','packaging','power','dynamics','studio','garage'].includes(draft.view)) view=draft.view;
      if(version===schema && ['original',...layouts].includes(draft.modsSource)) modsSource=draft.modsSource;
      if(['baseline','candidate'].includes(draft.comparisonSide)) comparisonSide=draft.comparisonSide;
      if(typeof draft.comparisonPart==='string') comparisonPart=draft.comparisonPart;
      wideScope=isSide(draft.wideScope)||layouts.includes(draft.wideScope)?draft.wideScope:comparisonSide;
      dynamicsScope=isSide(draft.dynamicsScope)||layouts.includes(draft.dynamicsScope)?draft.dynamicsScope:comparisonSide;
      break;
    } catch { /* Try the next recoverable draft. */ }
  }
  let timer;
  function tell(msg) {
    $('toast').textContent = msg;
    $('toast').hidden = false;
    clearTimeout(timer);
    timer = setTimeout(() => { $('toast').hidden = true; }, 3600);
  }
  function persist() {
    try { localStorage.setItem(draftKey,JSON.stringify({layouts:pair,dynamics:experiment,packaging,widebody,vehicle,mods,architecture,originalMods,sensitivity,comparisonReference,bodyOverrides,validationRecords,active,part,view,modsSource,comparisonSide,comparisonPart,wideScope,dynamicsScope})); $('draftStatus').textContent = '草稿已暂存'; }
    catch { $('draftStatus').textContent = '仅本次会话 · 可导出 JSON'; }
  }
  const selected = () => pair[active].components.find(p => p.id===part);
  const snapshot = () => copy({layouts:pair,dynamics:experiment,packaging,widebody,vehicle,mods,architecture,originalMods,sensitivity,comparisonReference,bodyOverrides,validationRecords});
  function restore(state) {
    pair=state.layouts; experiment=state.dynamics; packaging=state.packaging; widebody=state.widebody; vehicle=state.vehicle; mods=state.mods;
    architecture=state.architecture; originalMods=state.originalMods; sensitivity=state.sensitivity??Sensitivity.defaults();
    comparisonReference=state.comparisonReference??nativeFrom(state);
    bodyOverrides=state.bodyOverrides??cleanBodyOverrides();
    validationRecords=state.validationRecords??Weighing.defaults();
  }
  function updateIdentity() {
    $('vehicleName').textContent=vehicle.name;
    $('vehicleMeta').textContent=[vehicle.year,vehicle.make].filter(Boolean).join(' · ') || '自定义车辆';
    $('presetSource').hidden=vehicle.kind!=='207';
    const label=window.GodslayerEnglish?.originalText($(view+'Tab'))??$(view+'Tab').textContent;
    document.title=vehicle.name+' · '+(view==='garage'?'版本车库':label)+' · 弑神计划';
  }
  function button(label, action, cls='button') {
    const b=document.createElement('button'); b.type='button'; b.className=cls; b.textContent=label; b.addEventListener('click',action); return b;
  }
  function makeCard(key) {
    const el=document.createElement('article');
    el.className='car-card'; el.dataset.layout=key;
    el.innerHTML='<div class="card-heading"><div><div class="card-code"></div><h2 class="card-name"></h2></div><button class="edit-car"></button></div><div class="drawing"><svg role="img"></svg></div><div class="card-metrics"><div><small>前轴静载</small><strong><span></span><em>%</em></strong></div><div><small>后轴静载</small><strong><span></span><em>%</em></strong></div><div><small>横摆惯量 Iᶻ</small><strong><span></span><em>kg·m²</em></strong></div></div><div class="weight-bar"><div class="bar-track"><div class="bar-fill"></div></div><div class="axle-label"><span></span><span></span></div></div>';
    el.querySelector('.card-code').textContent='LAYOUT '+codes[key]+' / '+key.toUpperCase();
    el.querySelector('.card-name').textContent=titles[key];
    el.querySelector('svg').setAttribute('aria-label',titles[key]+'布局俯视图，可在部件编辑区输入位置');
    el.querySelector('.edit-car').onclick=()=>view==='studio'?selectComparison(sideForSlot(key),comparisonPart):select(key,part);
    $('cars').append(el);
    const stat=document.createElement('div'); stat.className='geometry-caption';
    el.querySelector('.weight-bar').after(stat);
    wireDrag(el.querySelector('svg'),key);
    return el;
  }
  const cards = Object.fromEntries(layouts.map(key=>[key,makeCard(key)]));
  function renderCard(key, data) {
    const el=cards[key], edit=el.querySelector('.edit-car');
    el.dataset.active=String(key===active);
    edit.textContent=key===active?'编辑中':'编辑方案'; edit.setAttribute('aria-pressed',String(key===active));
    const numbers=el.querySelectorAll('.card-metrics strong span');
    numbers[0].textContent=fmt(data.frontPct,1); numbers[1].textContent=fmt(data.rearPct,1); numbers[2].textContent=fmt(data.yawInertia,1);
    const w=Math.max(0,Math.min(100,data.frontPct)); el.querySelector('.bar-fill').style.width=w+'%';
    const captions=el.querySelectorAll('.axle-label span'); captions[0].textContent='前轴 '+fmt(data.frontKg)+' kg'; captions[1].textContent='后轴 '+fmt(data.rearKg)+' kg';
    el.querySelector('.geometry-caption').textContent='总质量 '+fmt(data.mass,1)+' kg　·　CG (x, y) = ('+fmt(data.cgX,1)+', '+fmt(data.cgY,1)+') mm';
    D.render(el.querySelector('svg'),pair[key],key===active?part:null,key,track(key),drawingOptions(key));
  }
  const deltas=[['整车质量','mass','kg',1],['纵向质心','cgX','mm',1],['横向质心','cgY','mm',1],['后轴静载占比','rearPct','百分点',2],['后轴等效质量','rearKg','kg',1],['横摆惯量','yawInertia','kg·m²',1]];
  function renderLegacyCards() {
    const a=M.calculate(pair.ff), b=M.calculate(pair.mr);
    renderCard('ff',a); renderCard('mr',b);
    $('deltaBody').replaceChildren(...deltas.map(([label,key,unit,digits])=>{
      const row=document.createElement('tr'), th=document.createElement('th'), td=document.createElement('td');
      th.scope='row'; th.textContent=label; td.textContent=signed(b[key]-a[key],digits)+' '+unit; row.append(th,td); return row;
    }));
    const cur=active==='mr'?b:a, p=selected();
    const grouped=pair[active].powertrain.differentialMount==='integrated' && ['gearbox','differential'].includes(p.id);
    if ([a,b].some(z => z.frontKg < 0 || z.rearKg < 0)) {
      $('insight').textContent='某方案的质心已越过支撑轴线。负轴荷表示两轴同时接地的静力假设失效。';
    } else if (grouped) {
      $('insight').textContent='共壳布局中，移动变速箱或差速器会带动另一项平移。两项分别计入质量，重算结果可在上方与另一方案对照。';
    } else if (cur.mass > p.mass && p.mass > 0) {
      const optimum=(cur.cgX*cur.mass-p.x*p.mass)/(cur.mass-p.mass);
      $('insight').textContent='仅移动'+p.name+'时，x ≈ '+fmt(optimum,0)+' mm 使当前方案的横摆惯量最低。这是其余部件的纵向质心；继续向后移动仍会增加后轴静载。';
    } else {
      $('insight').textContent='当前质量组合中，移动所选部件不会改变整车绕自身质心的横摆惯量。';
    }
    $('undo').disabled=!undo;
  }
  function render(refreshSensitivity=true) {
    updateIdentity();
    if(view==='studio' && comparisonCards && comparisonEditor){
      const result=projectArchitecture();
      if(!result[comparisonSide]?.scenario.components.some(c=>c.id===comparisonPart)) comparisonPart='engine';
      comparisonCards.render(true,result);
      comparisonEditor.render(result);
      if(sensitivityPanel){
        const mount=$('comparisonEditor').querySelector('[data-ce-sensitivity]');
        mount.setAttribute('aria-busy',String(!refreshSensitivity));
        if(refreshSensitivity) sensitivityPanel.render();
      }
    }
    if(view==='power'){
      comparisonCards?.render(false);
      renderLegacyCards();
    }
    if(view==='dynamics' && dynPanel) dynPanel.render();
    if(view==='power' && powerPanel) powerPanel.render();
    if(view==='packaging' && packPanel) packPanel.render();
    if(view==='widebody' && widePanel) widePanel.render();
    if(view==='vehicle' && vehiclePanel){vehiclePanel.render();scalePanel?.render();}
    if(view==='mods' && modsPanel) modsPanel.render();
    if(view==='arch' && archPanel) archPanel.render();
  }
  function renderEditor() {
    $('layoutSelect').value=active;
    $('parts').replaceChildren(...pair[active].components.map(p=>{
      const btn=button(p.name,()=>select(active,p.id),''); btn.setAttribute('aria-pressed',String(p.id===part));
      const dot=document.createElement('i'); dot.className='component-dot'; dot.style.background=p.color; btn.prepend(dot); return btn;
    }));
    syncInputs();
  }
  function syncInputs() {
    const p=selected();
    for (const [key] of fields) $('input-'+key).value=String(p[key]);
    $('wheelbase').value=String(pair[active].wheelbase);
  }
  function select(key,id) { active=key; part=id; renderEditor(); render(); persist(); }
  function bindInput(input,key) {
    const [min,max]=M.limits[key]; input.min=min; input.max=max; input.step='any';
    input.addEventListener('keydown',e=>{ if(e.key==='Enter') { e.preventDefault(); input.blur(); } });
    input.addEventListener('change',()=>{
      const value=input.valueAsNumber, scenario=pair[active], p=selected();
      if (!Number.isFinite(value)||value<min||value>max) { tell('请输入 '+min+' 至 '+max+' 之间的数值。'); syncInputs(); return; }
      if ((key==='wheelbase'?scenario.wheelbase:p[key])===value) return;
      const before=snapshot();
      try {
        if(key==='wheelbase') M.setWheelbase(scenario,value); else P.setComponent(scenario,p.id,{[key]:value});
        if(!M.validate(scenario)) throw Error();
      } catch { restore(before); tell('此修改会使关联部件坐标或总质量超出范围。'); syncInputs(); return; }
      undo=before; render(); syncInputs(); persist();
    });
  }
  for(const [key,label,unit] of fields) {
    const wrap=document.createElement('label'), span=document.createElement('span'), small=document.createElement('small'), input=document.createElement('input');
    span.textContent=label+' '; small.textContent=unit; span.append(small);
    input.type='number'; input.inputMode='decimal'; input.id='input-'+key;
    wrap.append(span,input); $('fields').append(wrap); bindInput(input,key);
  }
  bindInput($('wheelbase'),'wheelbase');
  const actions=document.createElement('div'); actions.className='editor-actions';
  const nudge=button('部件后移 100 mm',()=>{
    const p=selected();
    if(p.x+100>M.limits.x[1]) return tell('已到纵向坐标上限。');
    editPower(active,()=>P.setComponent(pair[active],p.id,{x:p.x+100}));
  });
  const resetBtn=button('恢复本车基准',()=>{
    const ok=applyVehicle(vehicle,'reset');
    if(ok!==true) tell(ok);
  },'button quiet');
  function undoChange() {
    if(!undo) return false;
    if(undo.selection) ({active,part,modsSource,comparisonSide,comparisonPart,wideScope,dynamicsScope}=undo.selection);
    restore(undo); undo=null; renderEditor(); render(); persist(); return true;
  }
  const undoBtn=button('撤销上次修改',undoChange,'button quiet'); undoBtn.id='undo'; actions.append(nudge,undoBtn,resetBtn);
  document.querySelector('.wheel-field').after(actions);
  $('layoutSelect').onchange=e=>select(e.target.value,part);
  function wireDrag(svg,key) {
    let drag=null;
    svg.addEventListener('pointerdown',e=>{
      const hit=e.target.closest('[data-id]'); if(!hit || e.button!==0 || drag) return;
      const side=view==='studio'?sideForSlot(key):null;
      const scenario=side?projectArchitecture()[side]?.scenario:pair[key];
      const id=hit.dataset.id, comp=scenario?.components.find(p=>p.id===id); if(!comp) return;
      const pos=D.position(svg,e,scenario.wheelbase);
      drag={ptr:e.pointerId,side,id,wheelbase:scenario.wheelbase,ox:comp.x-pos.x,oy:comp.y-pos.y,before:snapshot(),cx:e.clientX,cy:e.clientY,moved:false};
      svg.setPointerCapture(e.pointerId);
      if(side)selectComparison(side,id);else select(key,id);
      e.preventDefault();
    });
    svg.addEventListener('pointermove',e=>{
      if(!drag||e.pointerId!==drag.ptr||(!drag.moved&&Math.hypot(e.clientX-drag.cx,e.clientY-drag.cy)<3)) return;
      const pos=D.position(svg,e,drag.wheelbase);
      const patch={};
      for(const [axis,offset] of [['x',drag.ox],['y',drag.oy]]) {
        const [lo,hi]=M.limits[axis]; patch[axis]=Math.max(lo,Math.min(hi,Math.round((pos[axis]+offset)/5)*5));
      }
      if(drag.side){
        const accepted=changeComparisonPart(drag.side,drag.id,patch,drag.before,false);
        if(accepted!==true)return;
      } else{
        try{ P.setComponent(pair[key],drag.id,patch); } catch { return; }
        undo=drag.before; render(); syncInputs();
      }
      drag.moved=true;
    });
    const end=e=>{ if(!drag||e.pointerId!==drag.ptr) return; const recalculate=drag.side&&drag.moved; drag=null; if(recalculate)render(); persist(); };
    svg.addEventListener('pointerup',end); svg.addEventListener('pointercancel',end); svg.addEventListener('lostpointercapture',end);
  }
  function show(next) {
    if(next==='garage' && view!=='garage') beforeGarage=view;
    view=next;
    for (const tab of ['arch','vehicle','mods','widebody','packaging','studio','dynamics','garage']) {
      $(tab+'View').hidden=tab!==view && !(tab==='studio' && view==='power');
      $(tab+'Tab').setAttribute('aria-selected',String(tab===view));
    }
    $('powerTab').setAttribute('aria-selected',String(view==='power'));
    $('powerPane').hidden=view!=='power';
    $('powerEditor').hidden=view!=='power';
    $('comparisonEditor').hidden=view!=='studio';
    updateIdentity();
    if(view==='arch') archPanel.render();
    if(view==='vehicle'){vehiclePanel.render();scalePanel?.selectSide(comparisonSide);}
    if(view==='mods') modsPanel.render();
    if(view==='garage') renderGarage();
    if(view==='dynamics') dynPanel.render();
    if(view==='packaging') packPanel.render();
    if(view==='widebody') widePanel.render();
    if(view==='power') renderEditor();
    if(view==='studio'||view==='power') render();
    persist();
  }
  function download(rec) {
    const blob=new Blob([JSON.stringify(rec,null,2)],{type:'application/json;charset=utf-8'});
    const link=document.createElement('a'); link.href=URL.createObjectURL(blob);
    link.download='Godslayer-'+[rec.vehicle.name,rec.name].map(v=>v.replace(/[^\p{L}\p{N}_-]+/gu,'-')).join('-')+'.json'; document.body.append(link); link.click(); link.remove();
    setTimeout(()=>URL.revokeObjectURL(link.href),1500);
  }
  function newRecord(name,note) { return {schema,name,note,created:Date.now(),...snapshot()}; }
  function renderGarage() {
    $('garageCount').textContent=String(garage.length);
    const container=$('versions'); container.replaceChildren();
    if(!garage.length) {
      const p=document.createElement('p'); p.className='garage-empty'; p.textContent='车库里还没有版本。点「保存版本」，为第一套布局留个底稿。'; container.append(p);
    }
    garage.forEach(rec=>{
      const el=document.createElement('article'); el.className='version';
      const info=document.createElement('div'), title=document.createElement('h3'), desc=document.createElement('p'), meta=document.createElement('small');
      title.textContent=rec.name; desc.textContent=rec.note; meta.textContent=rec.vehicle.name+' · '+new Date(rec.created).toLocaleString('zh-CN',{hour12:false});
      info.append(title,meta); if(rec.note) info.append(desc);
      const buttons=document.createElement('div'); buttons.className='version-actions';
      buttons.append(button('载入布局',()=>{ undo=snapshot(); restore(copy(rec)); show(beforeGarage); tell('已载入「'+rec.name+'」及其工况与布置尺寸，可撤销。'); }),button('导出 JSON',()=>download(rec),'button quiet'));
      el.append(info,buttons); container.append(el);
    });
  }
  function addVersion(rec) {
    const versions=[rec,...garage];
    try { localStorage.setItem(garageKey,JSON.stringify(versions)); }
    catch { garage=versions; renderGarage(); download(rec); tell('浏览器暂存不可用，已导出 JSON 备份。'); return; }
    garage=versions; renderGarage(); tell('已保存「'+rec.name+'」。');
  }
  function applyVehicle(input,mode,archFields) {
    const freshCar=mode!=='edit', backup=mode==='new'||mode==='preset';
    let next,profile,nextArch,nextReference;
    try {
      profile=Vehicle.clean(mode==='preset'?Vehicle.defaults():input);
      const previousArch=mode==='reset'?{...Arch.defaults(),baseline:architecture.baseline,cgHeight:architecture.cgHeight,heightRange:architecture.heightRange??null}:freshCar?Arch.defaults():architecture;
      nextArch=Arch.clean({...previousArch,...(mode==='preset'?{}:archFields)});
      const legacyProfile=nextArch.baseline==='ff'?profile:{...profile,massKg:null,frontPct:null};
      next=Vehicle.apply(legacyProfile,vehicle,freshCar?factoryState():{layouts:pair,dynamics:experiment,packaging,widebody},{fresh:freshCar});
      const native=freshCar?next:Vehicle.apply(legacyProfile,vehicle,{
        layouts:comparisonReference.layouts,dynamics:comparisonDynamics(),widebody:comparisonReference.bodies,packaging
      });
      nextReference=nativeFrom(native);
      const result=Arch.compare(native.layouts,native.dynamics,nextArch,profile);
      if(!result.baseline) return result.error || '原车称重与部件设定不相容。';
    } catch(error) { return error.message; }
    const before=snapshot();
    before.selection={active,part,modsSource,comparisonSide,comparisonPart,wideScope,dynamicsScope};
    if(backup) {
      const rec=newRecord((vehicle.name+' · 切换前草稿').slice(0,64),'更换试验对象前自动保存。');
      addVersion(rec);
    }
    restore({...next,vehicle:profile,mods:freshCar?defaultMods():mods,sensitivity:backup?Sensitivity.defaults():sensitivity,architecture:nextArch,
      comparisonReference:nextReference,bodyOverrides:freshCar?cleanBodyOverrides():bodyOverrides,validationRecords:backup?[]:validationRecords,originalMods:freshCar?originalRecipes():originalMods});
    if(freshCar) { active='ff'; part='engine'; modsSource='original'; comparisonSide='baseline'; comparisonPart='engine'; wideScope='baseline';dynamicsScope='baseline'; }
    undo=before; renderEditor(); render(); persist();
    tell(backup?'已切换到「'+profile.name+'」，前车草稿已存入版本车库。':mode==='reset'?'已恢复本车档案基准，可撤销。':'已更新「'+profile.name+'」的车辆档案。');
    return true;
  }
  $('vehicleTab').onclick=$('changeVehicle').onclick=()=>show('vehicle');
  $('archTab').onclick=()=>openComparisonDetails(comparisonSide);
  $('modsTab').onclick=()=>show('mods');
  $('widebodyTab').onclick=()=>openWidebody(navigationScope());
  $('wheelGeometry').onclick=()=>openWidebody(active);
  $('packagingTab').onclick=()=>show('packaging'); $('powerTab').onclick=()=>show('power'); $('studioTab').onclick=()=>show('studio'); $('dynamicsTab').onclick=()=>openDynamics(navigationScope());
  $('garageTab').onclick=$('garageShortcut').onclick=()=>show('garage');
  $('save').onclick=()=>{ $('versionName').value=(vehicle.name+(window.GodslayerEnglish?.getLanguage()==='en'?' · Design ':' · 方案 ')+String(garage.length+1)).slice(0,64); $('versionNote').value=''; $('saveDialog').showModal(); $('versionName').select(); };
  $('cancelSave').onclick=()=>$('saveDialog').close();
  $('saveForm').onsubmit=e=>{ e.preventDefault(); const name=$('versionName').value.trim(); if(!name) { $('versionName').focus(); return; } addVersion(newRecord(name,$('versionNote').value.trim())); $('saveDialog').close(); };
  $('exportDraft').onclick=()=>download(newRecord('当前草稿',''));
  $('import').onclick=()=>$('importFile').click();
  $('importFile').onchange=async e=>{
    const file=e.target.files[0]; if(!file) return;
    try {
      if (file.size>1024*1024) throw Error('请选择小于 1 MB 的单版本文件。');
      const rec=record(JSON.parse(await file.text())); addVersion(rec);
    } catch(error) { tell(error instanceof SyntaxError?'文件不是有效的 JSON。':error.message); }
    finally { e.target.value=''; }
  };
  window.addEventListener('storage',e=>{ if(e.key===garageKey) { garage=readGarage(); renderGarage(); } });
  const dynamicsBridge={
    getState:()=>experiment, getPair:()=>pair,getArchitecture:()=>projectArchitecture(),getArchConfig:()=>architecture,
    openArchitecture:side=>openComparisonDetails(isSide(side)?side:comparisonSide),openComparison,
    onSelectLayout:key=>{dynamicsScope=key;if(isSide(key))comparisonSide=key;persist();},
    changeCondition(patch) {
      const next={...experiment.condition,...patch};
      if (!Loads.validateCondition(next)) return false;
      undo=snapshot(); experiment.condition=next; persist(); return true;
    },
    changeSetup(key,patch) {
      if(isSide(key))return changeScopeGeometry(key,{setup:patch})===true;
      if (!layouts.includes(key)) return false;
      const next={...experiment.setups[key],...patch};
      if (!Loads.validate(next) || !Tires.validate(next)) return false;
      undo=snapshot(); experiment.setups[key]=next; persist(); return true;
    },
    changeUnsprung(key,id,mass) {
      if((key==='baseline'||key==='candidate') && ['frontAxle','rearAxle'].includes(id)) {
        const next=copy(architecture),bank=next.overrides[key][next[key]];
        bank[id]={...bank[id],mass};
        return editArchitecture(next);
      }
      if (!layouts.includes(key) || !['frontAxle','rearAxle'].includes(id)) return false;
      const scenario=pair[key], comp=scenario.components.find(c=>c.id===id), before=snapshot();
      comp.mass=mass;
      if (!M.validate(scenario)) { restore(before); return false; }
      undo=before; persist(); return true;
    },
    resetSetup(key) {
      if(isSide(key)){
        const next=copy(architecture);next.chassis[key]={};
        return commitComparison(next)===true;
      }
      if (!layouts.includes(key)) return false;
      undo=snapshot(); experiment.setups[key]={...defaultSetup(),...pickNumbers(vehicle,['frontTrack','rearTrack','widthF','widthR'])}; persist(); return true;
    }
  };
  const track=key=>experiment.setups[key][key==='ff'?'frontTrack':'rearTrack'];
  const comparisonDynamics=()=>({condition:experiment.condition,setups:comparisonReference.setups});
  const projectArchitecture=()=>Arch.compare(comparisonReference.layouts,comparisonDynamics(),architecture,vehicle);
  const chassisSource=()=>architecture.baseline==='mr'?'mr':'ff';
  function actualBody(side,patches=bodyOverrides) {
    return {...comparisonReference.bodies[chassisSource()],...patches.baseline,...(side==='candidate'?patches.candidate:{})};
  }
  function navigationScope() {
    if(view==='widebody')return wideScope;
    if(view==='dynamics')return dynamicsScope;
    if(view==='power')return active;
    if(view==='packaging')return 'mr';
    if(view==='mods')return modsSource==='original'?'baseline':modsSource;
    return comparisonSide;
  }
  function openWidebody(key) {
    wideScope=key;
    if(isSide(key))comparisonSide=key;
    show('widebody');
  }
  function openDynamics(key) {
    dynamicsScope=key;
    if(isSide(key))comparisonSide=key;
    dynPanel.selectLayout(key);show('dynamics');
  }
  function openComparison(key) {
    if(!isSide(key))return;
    comparisonSide=key;show('studio');
    document.getElementById('comparison-track-loads')?.scrollIntoView({block:'center'});
  }
  function changeScopeGeometry(side,{setup,body,wheelbase},clearField) {
    const next=copy(architecture),bodies=copy(bodyOverrides);
    if(setup)Object.assign(next.chassis[side],setup);
    if(body)Object.assign(bodies[side],body);
    if(wheelbase!==undefined)next.wheelbases[side]=wheelbase;
    if(clearField==='wheelbase')next.wheelbases[side]=null;
    else if(clearField){delete next.chassis[side][clearField];delete bodies[side][clearField];}
    try{cleanBodyOverrides(bodies);}catch(err){return err.message;}
    return commitComparison(next,snapshot(),true,bodies);
  }
  function selectComparison(side,id) {
    comparisonSide=side;
    comparisonPart=id;
    render();
    persist();
  }
  function commitComparison(next,before=snapshot(),saveDraft=true,bodies=bodyOverrides) {
    const result=Arch.compare(comparisonReference.layouts,comparisonDynamics(),next,vehicle);
    if(!result.baseline||!result.candidate)return result.error||'无法计算此布局。';
    architecture=Arch.clean(next);
    bodyOverrides=bodies;
    undo=before;
    render(saveDraft);
    if(saveDraft)persist();
    return true;
  }
  function changeComparisonPart(side,id,patch,before,saveDraft=true) {
    const next=copy(architecture),bank=next.overrides[side][next[side]];
    bank[id]={...bank[id],...patch};
    return commitComparison(next,before,saveDraft);
  }
  function openComparisonDetails(side) {
    comparisonSide=side;
    archPanel.selectPart(side,comparisonPart);
    show('arch');
  }
  function copyComparison() {
    const next=copy(architecture);
    next.candidate=next.baseline;
    next.wheelbases.candidate=null;
    next.chassis.candidate={};
    next.reference718.candidate=next.reference718.baseline;
    next.overrides.candidate[next.candidate]=copy(next.overrides.baseline[next.baseline]);
    comparisonSide='candidate';comparisonPart='engine';
    const outcome=commitComparison(next,snapshot(),true,{...bodyOverrides,candidate:{}});
    tell(outcome===true?'已将 A 复制到 B，可单独修改 B。':outcome);
    return outcome;
  }
  function place718(side) {
    const next=copy(architecture);
    next[side]='mr';
    next.reference718[side]=true;
    const bank=next.overrides[side].mr;
    for(const id of ['engine','differential','gearbox']){
      if(!bank[id])continue;
      delete bank[id].x;delete bank[id].y;
      if(!Object.keys(bank[id]).length)delete bank[id];
    }
    return commitComparison(next);
  }
  function openOriginalMods() { modsSource='original'; show('mods'); }
  function editArchitecture(next) {
    if(!Arch.validate(next)) return false;
    const comparison=Arch.compare(comparisonReference.layouts,comparisonDynamics(),next,vehicle);
    if(!comparison.baseline||!comparison.candidate) return false;
    undo=snapshot(); architecture=Arch.clean(next); persist(); return true;
  }
  const drawingOptions=key=>({setup:experiment.setups[key],body:widebody[key]});
  function editPower(key,operation) {
    if(!layouts.includes(key)) return false;
    const before=snapshot();
    try { operation(); if(!M.validate(pair[key])) throw Error(); }
    catch { restore(before); tell('部件或共壳总成超出坐标范围，已保留原布局。'); return false; }
    undo=before; renderEditor(); render(); persist(); return true;
  }
  const bridge={
    getPair:()=>pair,getLayout:()=>active,getTrack:track,getDrawingOptions:drawingOptions,
    openArchitecture:()=>show('arch'),
    apply718:()=>editPower('mr',()=>{
      const mr=pair.mr, positions=Arch.references718(mr.wheelbase);
      for(const c of mr.components) if(Object.hasOwn(positions,c.id)) Object.assign(c,positions[c.id]);
      mr.powertrain={orientation:'longitudinal',gearboxSide:'rear',differentialMount:'integrated'};
      packaging.fixture.flangeX=0; packaging.fixture.flangeY=0;
      packaging.flangeOffsets.longitudinal={dx:0,dy:0}; packaging.provenance.fixture='assumed';
    }),
    selectLayout:key=>select(key,part),
    selectPart:(key,id)=>{select(key,id);show('power');$('powerEditor').scrollIntoView({block:'center'});},
    changeComponent:(key,id,patch)=>editPower(key,()=>P.setComponent(pair[key],id,patch)),
    changeArchitecture:(key,patch)=>editPower(key,()=>P.setArchitecture(pair[key],key,patch))
  };
  powerPanel=window.GodslayerPowerUI.init($('powerPane'),bridge);
  dynPanel=window.GodslayerDynamics.init($('dynamicsView'),dynamicsBridge);
  packPanel=window.GodslayerPackagingUI.init($('packagingView'),{
    getScenario:()=>pair.mr,getTrack:()=>track('mr'),getConfig:()=>packaging,getVehicle:()=>vehicle,
    openWidebody:()=>openWidebody('mr'),
    canUndo:()=>Boolean(undo),undo:undoChange,
    changeConfig(next) {
      if(!Pack.validate(next)) return false;
      undo=snapshot(); packaging=Pack.clean(next); persist(); return true;
    }
  });
  widePanel=window.GodslayerWidebodyUI.init($('widebodyView'),{
    getLayout:()=>wideScope,selectLayout:key=>{wideScope=key;if(isSide(key))comparisonSide=key;persist();},
    getKind:key=>isSide(key)?architecture[key]:key,
    getScenario:key=>isSide(key)?projectArchitecture()[key]?.scenario:pair[key],
    getSetup:key=>isSide(key)?projectArchitecture()[key]?.setup:experiment.setups[key],
    getBody:key=>isSide(key)?actualBody(key):widebody[key],
    getReferenceSetup:key=>key==='candidate'?projectArchitecture().baseline?.setup:vehicle,
    getGeometryOverrideKeys:key=>isSide(key)?[...Object.keys(architecture.chassis[key]),...Object.keys(bodyOverrides[key]),...(architecture.wheelbases[key]===null?[]:['wheelbase'])]:[],
    resetGeometryField:(key,field)=>isSide(key)&&changeScopeGeometry(key,{},field),
    getCondition:()=>experiment.condition,getPack:key=>key==='mr'?packaging:null,canUndo:()=>Boolean(undo),undo:undoChange,
    openDynamics,openComparison,
    change(key,{setup,body,wheelbase}) {
      if(isSide(key))return changeScopeGeometry(key,{setup,body,wheelbase});
      if(!layouts.includes(key)) return false;
      const nextSetup={...experiment.setups[key],...setup}, nextBody={...widebody[key],...body};
      if(!Loads.validate(nextSetup)||!Tires.validate(nextSetup)||!Wide.validate(nextBody)) return false;
      const before=snapshot();
      try {
        if(wheelbase!==undefined) M.setWheelbase(pair[key],wheelbase);
        widebody[key]=Wide.clean(nextBody); experiment.setups[key]=nextSetup;
      } catch { restore(before); return false; }
      undo=before; persist(); return true;
    }
  });
  vehiclePanel=window.GodslayerVehicleUI.init($('vehicleView'),{
    getProfile:()=>vehicle,apply:applyVehicle,canUndo:()=>Boolean(undo),undo:undoChange,
    getArch:()=>architecture,openArchitecture:()=>show('arch'),
    openWidebody:()=>openWidebody('baseline'),openMods:openOriginalMods
  });
  const weighingMount=document.createElement('div');
  weighingMount.id='weighing-records';$('vehicleView').append(weighingMount);
  scalePanel=Weighing.init(weighingMount,{
    getVehicle:()=>vehicle,getRecords:()=>validationRecords,getComparison:projectArchitecture,
    changeRecords(next){
      let clean;
      try{clean=Weighing.clean(next);}catch(err){return err.message;}
      undo=snapshot();validationRecords=clean;persist();return true;
    },
    canUndo:()=>Boolean(undo),undo:undoChange
  });
  modsPanel=window.GodslayerModsUI.init($('modsView'),{
    getLayout:()=>modsSource,selectLayout:key=>{if(['original',...layouts].includes(key)){modsSource=key;persist();}},
    getKind:key=>key==='original'?architecture.baseline:key,
    getLayoutName:key=>key==='original'?'原车 · '+Arch.names[architecture.baseline]:codes[key]+' · '+titles[key],
    getError:key=>{if(key!=='original')return '';const p=projectArchitecture();return p.baseline?'':p.error;},
    getScenario:key=>key==='original'?projectArchitecture().baseline?.scenario:pair[key],
    getSetup:key=>key==='original'?projectArchitecture().baseline?.setup:experiment.setups[key],getBody:key=>key==='original'?actualBody('baseline'):widebody[key],
    getCondition:()=>experiment.condition,getPack:()=>modsSource==='mr'?packaging:null,getMods:key=>key==='original'?originalMods[architecture.baseline]:mods[key],
    canUndo:()=>Boolean(undo),undo:undoChange,openWidebody:()=>openWidebody(modsSource==='original'?'baseline':modsSource),
    openArchitecture:()=>show('arch'),
    openDynamics:()=>openDynamics(modsSource==='original'?'baseline':modsSource),
    changeMods(key,next) {
      if(!['original',...layouts].includes(key)||!Mods.validate(next)) return false;
      undo=snapshot(); if(key==='original') originalMods[architecture.baseline]=Mods.clean(next); else mods[key]=Mods.clean(next);
      persist(); return true;
    }
  });
  archPanel=window.GodslayerArchitectureUI.init($('archView'),{
    getState:()=>architecture,change:editArchitecture,getPair:()=>comparisonReference.layouts,getSetups:()=>comparisonReference.setups,
    getCondition:()=>experiment.condition,getVehicle:()=>vehicle,openMods:openOriginalMods,
    openDynamics,copyBaseline:copyComparison,onSelectSide:side=>{if(isSide(side)){comparisonSide=side;persist();}},
    canUndo:()=>Boolean(undo),undo:undoChange
  });
  comparisonCards=window.GodslayerComparisonUI.init($('cars'),{
    getState:()=>architecture,getComparison:projectArchitecture,getActive:()=>comparisonSide,getPart:()=>comparisonPart,
    getBody:actualBody,getTransmission:kind=>comparisonReference.layouts[kind==='mr'?'mr':'ff'].powertrain,openWidebody,
    openDetails:openComparisonDetails,copyBaseline:copyComparison,
    changeKind(side,kind){
      const next=copy(architecture);
      next[side]=kind;comparisonSide=side;
      return commitComparison(next);
    }
  });
  comparisonEditor=window.GodslayerComparisonEditor.init($('comparisonEditor'),{
    getResults:projectArchitecture,getConfig:()=>architecture,getSelection:()=>({side:comparisonSide,part:comparisonPart}),
    select:selectComparison,changeComponent:changeComparisonPart,apply718:place718,
    changeWheelbase(side,value){
      const next=copy(architecture);next.wheelbases[side]=value;
      return commitComparison(next);
    },
    resetPart(side,id){
      const next=copy(architecture);delete next.overrides[side][next[side]][id];
      return commitComparison(next);
    },
    openArchitecture:openComparisonDetails,
    openWidebody,openDynamics,getCondition:()=>experiment.condition,
    restoreVehicle:()=>applyVehicle(vehicle,'reset'),
    canUndo:()=>Boolean(undo),undo:undoChange
  });
  function sensitivityReport() {
    // Some legacy controls update a component in place. Snapshot its values as
    // part of the key so returning from another tool never reuses stale ranges.
    const dynamics=comparisonDynamics();
    const key=JSON.stringify([comparisonReference.layouts,dynamics,architecture,vehicle,sensitivity]);
    if(key!==sensitivityKey){
      sensitivityCache=Sensitivity.analyze(comparisonReference.layouts,dynamics,architecture,vehicle,sensitivity);
      sensitivityKey=key;
    }
    return sensitivityCache;
  }
  sensitivityPanel=window.GodslayerSensitivityUI.init($('comparisonEditor').querySelector('[data-ce-sensitivity]'),{
    getConfig:()=>sensitivity,getReport:sensitivityReport,canUndo:()=>Boolean(undo),undo:undoChange,
    changeConfig(next){
      let clean;
      try{ clean=Sensitivity.clean(next); }catch(error){return error.message;}
      if(JSON.stringify(clean)===JSON.stringify(sensitivity))return true;
      undo=snapshot();sensitivity=clean;render();persist();return true;
    }
  });
  const entry=document.documentElement.dataset.entry;
  const entries={studio:'studio',arch:'arch',vehicle:'vehicle',mods:'mods',braking:'dynamics',power:'power',packaging:'packaging',widebody:'widebody'};
  if(entry==='braking')dynPanel.selectLayout(dynamicsScope);
  renderGarage(); renderEditor(); show(entries[entry]??'studio');
  if (entry==='braking') requestAnimationFrame(()=>$('dynamicsTab').scrollIntoView({block:'start'}));
})();
