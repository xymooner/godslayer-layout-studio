(function vehicleUI(root){
  'use strict';
const layoutNames={ff:'前置前驱（FF）',fr:'前置后驱（FR）',awd:'前置四驱（AWD）',mr:'中置后驱（MR）'};
const archDefaults={baseline:'ff',cgHeight:null};
function markup(){
  function input(key,label,options={}){
    const {text=false,optional=false,unit='',placeholder='',max='',year=false}=options;
    const attributes=text?`type="text" maxlength="${max||64}"${year?' inputmode="numeric"':''}`:'type="number" inputmode="decimal" step="any"';
    return `<label class="vh-field"><span>${label}${optional?' <small>选填</small>':''}${unit?` <small>${unit}</small>`:''}</span><input data-vh-field="${key}" ${attributes}${key==='name'?' required':''} placeholder="${placeholder}" autocomplete="off" aria-label="${label}${unit?'，'+unit:''}"></label>`;
  }
  const summaries=[['轮距','frontTrack','rearTrack'],['标称胎宽','widthF','widthR'],['原轮眉总宽','baseFront','baseRear']];
  return `<div class="vh-heading"><div><div class="micro">VEHICLE PROFILE</div><h2>车辆档案</h2></div><div class="vh-actions"><button type="button" class="button primary" data-vh-architecture>原车与移植 ↗</button><button type="button" class="button" data-vh-mods>比较单项改装</button><button type="button" class="button" data-vh-widebody>看轮距与宽体</button><button type="button" class="button quiet" data-vh-undo>撤销上次修改</button></div></div>
    <div class="vh-grid"><aside class="vh-card"><div class="vh-card-top"><div class="vh-identity-header"><span>当前车辆</span><span data-vh-kind></span></div><h3 data-vh-current></h3><p data-vh-ident></p><div data-vh-diagram></div><div class="vh-wb"><span>基准轴距</span><strong><b data-vh-summary="wheelbase"></b> <small>mm</small></strong></div></div>
      <details class="vh-facts"><summary>当前档案数据</summary><div><table><thead><tr><th>尺寸 / mm</th><th>前轴</th><th>后轴</th></tr></thead><tbody>${summaries.map(([l,f,r])=>`<tr><th scope="row">${l}</th><td data-vh-summary="${f}"></td><td data-vh-summary="${r}"></td></tr>`).join('')}</tbody></table><dl><div data-vh-arch-fact><dt>原车布局</dt><dd data-vh-current-baseline></dd></div><div data-vh-arch-fact><dt>原车整车质心高度校准</dt><dd data-vh-current-cg></dd></div><div><dt>整车称重</dt><dd data-vh-summary="massKg"></dd></div><div><dt>前轴占比</dt><dd data-vh-summary="frontPct"></dd></div></dl></div></details>
      <p class="vh-facts-note vh-estimated" data-vh-assumed></p><p class="vh-facts-note" data-vh-facts-note></p><p class="vh-facts-note">保留原动力总成时，可在「比较单项改装」中单独试改轮眉或簧下质量。</p></aside>
    <section class="panel vh-editor"><div class="vh-mode" role="group" aria-label="车辆档案操作"><button type="button" data-vh-mode="edit">修改当前车辆</button><button type="button" data-vh-mode="new">新建车辆</button><button type="button" data-vh-mode="preset">选用 207 预设</button></div>
      <form data-vh-form novalidate><h3 data-vh-form-title></h3><p data-vh-form-intro></p>
      <div class="vh-identity-fields">${input('name','车辆名称',{text:true,placeholder:'车型或方案名称'})}${input('make','品牌',{text:true,optional:true,placeholder:'品牌名称'})}${input('year','年份',{text:true,optional:true,year:true,max:4,placeholder:'四位年份'})}</div>
       <fieldset class="vh-weigh" data-vh-arch-fields><legend>原车布局与质心</legend>
         <div><label class="vh-field"><span>原车动力布局</span><select data-vh-field="baseline" aria-label="原车动力布局">${Object.entries(layoutNames).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label>${input('cgHeight','原车整车质心距地高度',{optional:true,unit:'mm',placeholder:'留空时按部件估算'})}</div>
         <p>可填写相同乘员、油量工况下的整车质心高度。留空时根据簧载与簧下部分的质量和高度估算。</p>
       </fieldset>
      <fieldset class="vh-dimensions"><legend>共用底盘基准 <small>mm</small></legend>
        <div class="vh-base-field">${input('wheelbase','轴距')}</div>
        <table class="vh-dimension-table"><thead><tr><th scope="col">横向尺寸</th><th scope="col">前轴</th><th scope="col">后轴</th></tr></thead><tbody>
        ${summaries.map(([l,f,r])=>`<tr><th scope="row">${l}</th><td>${input(f,'前轴'+l)}</td><td>${input(r,'后轴'+l)}</td></tr>`).join('')}</tbody></table>
        <p>轮距量左右轮心之间的距离。原轮眉总宽沿轴线量至左右唇口。</p>
      </fieldset>
      <fieldset class="vh-weigh"><legend>原车称重校准 <small>选填</small></legend>
        <div>${input('massKg','上秤整车质量',{optional:true,unit:'kg',placeholder:'含乘员和燃油'})}${input('frontPct','前轴占整车质量',{optional:true,unit:'%',placeholder:'可留空'})}</div>
        <p>填写原车上秤时的总质量，计入当时的乘员和燃油。有前轴称重数据时可再填占比。</p>
      </fieldset>
      <div class="vh-submit"><button class="button primary" type="submit" data-vh-apply></button><p data-vh-status role="status" aria-live="polite"></p></div>
      </form></section></div>`;
}
function diagram(v){
  const mid=60;
  const half=Math.max(v.baseFront,v.baseRear,v.frontTrack+v.widthF,v.rearTrack+v.widthR)/2;
  const scale=Math.min(227/(v.wheelbase+440),83/(2*half));
  const px=x=>159+(x-v.wheelbase/2)*scale,py=y=>mid-y*scale;
  const front=px(0),rear=px(v.wheelbase),f=py(v.frontTrack/2),r=py(v.rearTrack/2);
  const axle=(x,t,w,b)=>{
    const at=px(x),gate=b*scale/2,h=w*scale,halfTyreLength=180*scale;
    return `<path d="M${at} ${mid-gate}V${mid+gate} M${at-4} ${mid-gate}h8 M${at-4} ${mid+gate}h8" stroke="#92bbb9" stroke-width="1"/>
    ${[-1,1].map(sign=>{const cy=py(sign*t/2);return `<rect x="${at-halfTyreLength}" y="${cy-h/2}" width="${2*halfTyreLength}" height="${h}" rx="1" fill="#426269" stroke="#a9ded7"/><circle cx="${at}" cy="${cy}" r="2" fill="#e0eadb"/>`;}).join('')}`;
  };
  return `<svg viewBox="0 0 318 110" role="img" aria-label="按当前档案轴距、前后轮距和胎宽绘制的四轮俯视图"><defs><pattern id="vh-grid" width="12" height="12" patternUnits="userSpaceOnUse"><path d="M12 0H0V12" stroke="#354c4e" stroke-width=".7" fill="none"/></pattern></defs><rect width="318" height="110" fill="url(#vh-grid)"/><path d="M${front} ${f} L${rear} ${r} V${2*mid-r} L${front} ${2*mid-f} Z" fill="#99cbc2" fill-opacity=".08" stroke="#6d8a86" stroke-dasharray="3 4"/><path d="M19 ${mid}H299" stroke="#698482" stroke-dasharray="7 5"/><g fill="#b7c9c4" font-size="10" text-anchor="middle"><text x="${front}" y="12">前轴</text><text x="${rear}" y="12">后轴</text></g>${axle(0,v.frontTrack,v.widthF,v.baseFront)}${axle(v.wheelbase,v.rearTrack,v.widthR,v.baseRear)}</svg>`;
}
function init(section,bridge){
  const V=root.GodslayerVehicle;
  const fields=['name','make','year','wheelbase','frontTrack','rearTrack','widthF','widthR','baseFront','baseRear','massKg','frontPct'];
  const dimensions=fields.slice(3,10);
  const preset=V.defaults(),editExplicit=new Set();
  const flagsOf=p=>Array.isArray(p.assumedFields)?p.assumedFields:(p.kind==='207'?preset.assumedFields||['widthF','widthR','baseFront','baseRear']:[]);
  const labels={name:'车辆名称',make:'品牌',year:'年份',wheelbase:'轴距',frontTrack:'前轮距',rearTrack:'后轮距',widthF:'前轮胎宽',widthR:'后轮胎宽',baseFront:'前轴原轮眉总宽',baseRear:'后轴原轮眉总宽',massKg:'上秤整车质量',frontPct:'前轴占比'};
  const changeNote='切换成功后，当前车辆及其工作方案会保存到版本车库。';
  const modes={
    edit:{title:'修改当前档案',description:'保存原车的布局、底盘尺寸及称重数据。「原车与移植」沿用这份档案比较不同动力布局。',action:'应用到当前车辆'},
    new:{title:'新建自定义车辆',description:'只填名称即可开始。想单独改宽体或簧下质量时，未知尺寸可留空。空项使用框内的 207 模板示例值，并在档案标记为估算。'+changeNote,action:'创建并切换车辆'},
    preset:{title:'使用 2010 款标致 207 两厢',description:'轴距、前后轮距采用车型公开参数。胎宽、轮眉宽度和部件质量采用概念初值，应用后可修改。'+changeNote,action:'应用 207 预设'}
  };
  let activeMode='edit',renderedProfile='';
  const drafts={};
  section.classList.add('vh-studio');
  section.innerHTML=markup();
  const q=selector=>section.querySelector(selector),qa=selector=>Array.from(section.querySelectorAll(selector));
  const inputs=Object.fromEntries(fields.map(k=>[k,q(`[data-vh-field="${k}"]`)]));
  const archInputs={baseline:q('[data-vh-field="baseline"]'),cgHeight:q('[data-vh-field="cgHeight"]')};
  const archEdited=new Set();
  const hasArch=typeof bridge.getArch==='function';
  const currentArch=()=>bridge.getArch?.()??archDefaults;
  q('[data-vh-arch-fields]').hidden=!hasArch;
  for(const el of qa('[data-vh-arch-fact]'))el.hidden=!hasArch;
  const archLink=q('[data-vh-architecture]');
  archLink.hidden=typeof bridge.openArchitecture!=='function';
  archLink.addEventListener('click',()=>bridge.openArchitecture?.());
  archInputs.cgHeight.min=0;archInputs.cgHeight.max=2000;
  const form=q('[data-vh-form]'),status=q('[data-vh-status]');
  q('.vh-facts').open=!root.matchMedia || !root.matchMedia('(max-width: 719px)').matches;
  const format=n=>Number(n).toLocaleString('zh-CN',{maximumFractionDigits:2});
  const report=(message,bad=false)=>{status.textContent=message;status.classList.toggle('vh-error',bad);};
  function clearInvalid(){for(const input of [...Object.values(inputs),...Object.values(archInputs)])input.removeAttribute('aria-invalid');}
  function fill(mode,values){
    activeMode=mode;const conf=modes[mode];
    for(const k of fields){
      const el=inputs[k];el.value=values[k]??'';el.readOnly=mode==='preset';
      if(V.bounds[k]){el.min=V.bounds[k][0];el.max=V.bounds[k][1];}
      if(dimensions.includes(k))el.placeholder='示例 '+preset[k];
    }
    const arch=mode==='edit'?currentArch():archDefaults;
    for(const [k,input] of Object.entries(archInputs)){
      const useDraft=mode!=='preset' && (mode==='new'||archEdited.has(k)) && Object.hasOwn(values,k);
      input.value=(useDraft?values[k]:arch[k])??'';
    }
    archInputs.baseline.disabled=mode==='preset';
    archInputs.cgHeight.readOnly=mode==='preset';
    for(const button of qa('[data-vh-mode]'))button.setAttribute('aria-pressed',String(button.dataset.vhMode===mode));
    q('[data-vh-form-title]').textContent=conf.title;
    q('[data-vh-form-intro]').textContent=conf.description;
    q('[data-vh-apply]').textContent=conf.action;
    clearInvalid();
  }
  function render(){
    const current=bridge.getProfile(),signature=JSON.stringify(current);
    if(signature!==renderedProfile){
      renderedProfile=signature;
      delete drafts.edit;delete drafts.new;
      editExplicit.clear();archEdited.clear();
      fill('edit',current);
      report('');
    }
    q('[data-vh-current]').textContent=current.name;
    q('[data-vh-kind]').textContent=current.kind==='207'?'207 起始档案':'自定义车辆';
    q('[data-vh-ident]').textContent=[current.make,current.year&&current.year+' 年'].filter(Boolean).join(' · ');
    if(hasArch){
      const arch=currentArch();
      q('[data-vh-current-baseline]').textContent=layoutNames[arch.baseline]??'—';
      q('[data-vh-current-cg]').textContent=arch.cgHeight==null?'按质量和高度估算':format(arch.cgHeight)+' mm';
      if(activeMode==='edit'){
        for(const [k,input] of Object.entries(archInputs)){
          if(!archEdited.has(k))input.value=arch[k]??'';
        }
      }
    }
    q('[data-vh-diagram]').innerHTML=diagram(current);
    for(const el of qa('[data-vh-summary]')){
      const k=el.dataset.vhSummary,v=current[k],unit=k==='massKg'?' kg':k==='frontPct'?'%':'';
      el.textContent=v==null?'未提供':format(v)+unit;
    }
    q('[data-vh-facts-note]').textContent=current.kind==='207'
      ?'207 预设的轴距和轮距来自公开参数。初始胎宽、轮眉尺寸和部件质量用于概念比较。'
      :'自定义档案使用填写的尺寸。动力总成外廓、悬架参数和各部件质量仍从概念模板起步。';
    const estimated=flagsOf(current);
    q('[data-vh-assumed]').textContent=estimated.length?'概念估算尺寸　'+estimated.map(k=>labels[k]).join('、'):'七项底盘尺寸均已有明确输入。';
    q('[data-vh-undo]').disabled=!bridge.canUndo();
  }
  function reject(k,message){
    report(message,true);
    if(k){const el=inputs[k]??archInputs[k];el.setAttribute('aria-invalid','true');el.focus();}
    return null;
  }
  function readForm(){
    clearInvalid();
    const prior=bridge.getProfile(),known=flagsOf(prior);
    const draft={kind:activeMode==='new'?'custom':activeMode==='preset'?'207':prior.kind,assumedFields:[]};
    for(const k of fields){
      const el=inputs[k],raw=el.value.trim();
      if(k==='name'&&!raw)return reject(k,'请填写车辆名称。');
      if(V.bounds[k]){
        const [lo,hi]=V.bounds[k],n=el.valueAsNumber;
        if(el.validity.badInput || raw&&(!Number.isFinite(n)||n<lo||n>hi)){
          return reject(k,labels[k]+'的可用范围为 '+format(lo)+' 至 '+format(hi)+'。');
        }
        if(dimensions.includes(k)){
          draft[k]=raw?n:preset[k];
          const retained=activeMode==='edit'&&known.includes(k)&&!editExplicit.has(k)&&n===prior[k];
          if(!raw||retained||(activeMode==='preset'&&flagsOf(preset).includes(k)))draft.assumedFields.push(k);
        }else draft[k]=raw?n:null;
      }else draft[k]=raw;
    }
    if(draft.year&&!/^\d{4}$/.test(draft.year))return reject('year','年份请填写四位数字。');
    if(draft.frontPct!==null&&draft.massKg===null)return reject('massKg','使用前轴占比时，请同时填写上秤整车质量。');
    if(!V.validate(draft))return reject(null,'请核对名称、年份及底盘尺寸。');
    return V.clean(draft);
  }
  function readArch(){
    const previous=activeMode==='edit'?currentArch():archDefaults;
    const edited=k=>activeMode!=='edit'||archEdited.has(k);
    const baseline=edited('baseline')?archInputs.baseline.value:previous.baseline;
    if(!Object.hasOwn(layoutNames,baseline))return reject('baseline','请选择原车动力布局。');
    let cgHeight=previous.cgHeight??null;
    if(edited('cgHeight')){
      const el=archInputs.cgHeight;
      cgHeight=el.value.trim()?el.valueAsNumber:null;
      if(el.validity.badInput || cgHeight!==null&&(!Number.isFinite(cgHeight)||cgHeight<0||cgHeight>2000)){
        return reject('cgHeight','整车质心高度需在 0 至 2,000 mm 内，也可以留空。');
      }
    }
    return {baseline,cgHeight};
  }
  for(const button of qa('[data-vh-mode]'))button.addEventListener('click',()=>{
    const mode=button.dataset.vhMode;
    if(mode===activeMode)return;
    if(activeMode!=='preset')drafts[activeMode]=Object.fromEntries(Object.entries({...inputs,...archInputs}).map(([k,el])=>[k,el.value]));
    fill(mode,mode==='preset'?V.defaults():drafts[mode]||(mode==='edit'?bridge.getProfile():{}));
    report('');
  });
  function trackEdit(event){
    const k=event.target.dataset.vhField;
    if(activeMode==='edit'&&dimensions.includes(k))editExplicit.add(k);
    if(activeMode==='edit'&&Object.hasOwn(archInputs,k))archEdited.add(k);
    event.target.removeAttribute('aria-invalid');report('');
  }
  form.addEventListener('input',trackEdit);
  form.addEventListener('change',trackEdit);
  form.addEventListener('submit',event=>{
    event.preventDefault();const draft=readForm();if(!draft)return;
    const mode=activeMode;
    const arch=hasArch?readArch():undefined;
    if(hasArch&&!arch)return;
    const result=bridge.apply(draft,mode,arch);
    if(result!==true){report(typeof result==='string'?result:'档案未能应用，请核对输入。',true);return;}
    delete drafts.edit;delete drafts.new;editExplicit.clear();archEdited.clear();render();fill('edit',bridge.getProfile());
    report(mode==='edit'?'已更新当前车辆档案。':'当前车辆已切换至 '+bridge.getProfile().name+'，上一辆车已存入版本车库。');
  });
  q('[data-vh-undo]').addEventListener('click',()=>{
    const result=bridge.undo();render();report(result===false?'当前没有可撤销的修改。':'已撤销上次修改。');
  });
  q('[data-vh-widebody]').addEventListener('click',()=>bridge.openWidebody());
  q('[data-vh-mods]').addEventListener('click',()=>bridge.openMods());
  render();
  return {render};
}
  root.GodslayerVehicleUI=Object.freeze({init});
})(window);
