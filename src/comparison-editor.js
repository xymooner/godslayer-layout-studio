(function comparisonEditor(root) {
  'use strict';

  const sides=['baseline','candidate'];
  const sideNames={baseline:'A 原车',candidate:'B 对照'};
  const fields=[
    ['x','纵向位置 x','mm'],['y','横向位置 y','mm'],['z','距地高度 z','mm'],
    ['mass','部件质量','kg'],['kz','横摆回转半径 k','mm']
  ];
  const metrics=[
    ['mass','整车质量','kg',1],['cgX','纵向质心','mm',1],['cgY','横向质心','mm',1],
    ['cgZ','质心高度','mm',1],['rearPct','后轴静载占比','%',2],
    ['rearKg','后轴静载','kgf',1],['yawInertia','横摆惯量','kg·m²',1]
  ];
  const tracks=[['frontTrack','前轮距','mm',1],['rearTrack','后轮距','mm',1]];
  const wheelLoads=[['fl','左前轮','kgf',1],['fr','右前轮','kgf',1],['rl','左后轮','kgf',1],['rr','右后轮','kgf',1]];
  const readouts=[...metrics,...tracks,...wheelLoads];

  function markup(){
    const field=([key,label,unit])=>`<label><span>${label} <small>${unit}</small></span><input type="number" step="any" inputmode="decimal" data-ce-field="${key}"></label>`;
    const metric=([key,label,unit])=>`<tr data-ce-metric="${key}"><th scope="row">${label} <small>${unit}</small></th>${['baseline','candidate','delta'].map(k=>`<td data-ce-col="${k}">—</td>`).join('')}</tr>`;
    return `<section class="work-grid"><article class="panel" data-ce-panel>
      <div class="panel-heading"><div><div class="micro">COMPONENT EDITOR</div><h2>部件参数</h2></div><label><span class="visually-hidden">正在编辑的布局</span><select data-ce-side>${sides.map(k=>`<option value="${k}">${sideNames[k]}</option>`).join('')}</select></label></div>
      <div class="component-list" data-ce-parts aria-label="选择要编辑的部件"></div>
      <div class="fields inputs">${fields.map(field).join('')}</div>
      <p class="field-hint">x 从前轴向车尾增加，y 向车辆右侧增加，z 从地面向上增加。回转半径描述部件自身的质量分布。</p>
      <div class="wheel-field"><label for="ce-wheelbase">本方案轴距 <small>mm</small></label><input id="ce-wheelbase" type="number" inputmode="decimal" step="any" data-ce-wheelbase></div>
      <div class="editor-actions"><button type="button" class="button quiet" data-ce-wheelbase-reset>恢复继承轴距</button></div>
      <div class="editor-actions"><button type="button" class="button" data-ce-nudge>部件后移 100 mm</button><button type="button" class="button quiet" data-ce-reset>恢复本部件基准</button><button type="button" class="button quiet" data-ce-undo>撤销上次修改</button><button type="button" class="button quiet" data-ce-restore>恢复车辆基准</button></div>
      <div class="editor-actions"><button type="button" class="button" data-ce-718>套用 718 式中置后驱布置</button><button type="button" class="button quiet" data-ce-widebody>调轮距与宽体</button><button type="button" class="button quiet" data-ce-architecture>原车与移植工作台 ↗</button></div>
      <p class="field-hint" role="status" aria-live="polite" data-ce-status></p>
    </article><article class="panel readout"><div class="panel-heading"><div><div class="micro">DELTA ANALYSIS</div><h2>布局差值</h2></div><span class="pill">B − A</span></div>
      <div id="estimate-impact" data-ce-sensitivity tabindex="-1"></div>
      <table class="result-table ce-layout-results"><thead><tr><th scope="col">指标</th><th scope="col">A 原车</th><th scope="col">B 对照</th><th scope="col">B − A</th></tr></thead>
        <tbody>${metrics.map(metric).join('')}</tbody>
        <tbody id="comparison-track-loads" tabindex="-1"><tr class="ce-section-row"><th scope="rowgroup" colspan="4">前后轮距 <small>左右车轮中心距</small></th></tr>${tracks.map(metric).join('')}</tbody>
        <tbody><tr class="ce-section-row"><th scope="rowgroup" colspan="4">四轮垂向载荷 <small>kgf · 公斤力</small><span class="ce-condition" data-ce-condition></span></th></tr>${wheelLoads.map(metric).join('')}</tbody>
      </table>
      <p class="ce-contact-warning" data-ce-contact hidden></p>
      <button type="button" class="ce-open-dynamics" data-ce-open-dynamics>调整 A、B 共用工况 ↗</button>
      <p class="field-hint">后轴占比的差值按百分点计。</p><p class="insight" data-ce-insight></p>
    </article></section>`;
  }

  const number=(n,decimals,sign=false)=>{
    if(!Number.isFinite(n))return '—';
    const value=Math.abs(n)<0.5*10**-decimals?0:n;
    return (sign&&value>0?'+':'')+value.toLocaleString('zh-CN',{minimumFractionDigits:decimals,maximumFractionDigits:decimals});
  };
  function init(container,bridge){
    container.innerHTML=markup();
    const q=sel=>container.querySelector(sel);
    const qa=sel=>Array.from(container.querySelectorAll(sel));
    const bounds=root.GodslayerArchitecture.bounds;
    const sideSelect=q('[data-ce-side]'),wheelbase=q('[data-ce-wheelbase]'),status=q('[data-ce-status]');
    [wheelbase.min,wheelbase.max]=root.GodslayerModel.limits.wheelbase;
    const say=msg=>{status.textContent=msg;};
    const openArch=q('[data-ce-architecture]'),openWide=q('[data-ce-widebody]');
    openArch.hidden=!bridge.openArchitecture;openWide.hidden=!bridge.openWidebody;
    openArch.onclick=()=>bridge.openArchitecture?.(current().side);
    openWide.onclick=()=>bridge.openWidebody?.(current().side);
    const openDynamics=q('[data-ce-open-dynamics]');
    openDynamics.hidden=!bridge.openDynamics;
    openDynamics.onclick=()=>bridge.openDynamics(current().side);
    const shortcut=q('[data-ce-718]');
    shortcut.hidden=!bridge.apply718;
    const reset=q('[data-ce-reset]');
    reset.hidden=!bridge.resetPart;
    const resetWheelbase=q('[data-ce-wheelbase-reset]'),restore=q('[data-ce-restore]');
    restore.hidden=!bridge.restoreVehicle;
    const valueOf=(result,key)=>key==='cgZ'?result?.loads?.cgZ:
      result?.metrics?.[key]??result?.setup?.[key]??result?.loads?.wheels?.[key];
    const describe=kind=>root.GodslayerArchitecture.names[kind]??kind;
    let partStructure='';
    function current(results=bridge.getResults()){
      const selection=bridge.getSelection();
      const side=selection.side==='candidate'?'candidate':'baseline';
      const result=results[side],components=result?.scenario.components??[];
      const part=components.find(c=>c.id===selection.part)||components.find(c=>c.id==='engine')||components[0]||null;
      return {side,result,part,components,results};
    }
    function writeInput(input,value,context){
      const modelValue=value==null?'':String(value);
      // Avoid replacing an unfinished number if another panel repaints this
      // same scenario with identical input data while the field has focus.
      if(input!==document.activeElement||input.dataset.context!==context||input.dataset.committed!==modelValue)input.value=modelValue;
      input.dataset.context=context;input.dataset.committed=modelValue;
      input.disabled=value==null;
    }
    function render(results=bridge.getResults()){
      const {side,result,part,components}=current(results),cfg=bridge.getConfig();
      sideSelect.value=side;
      openWide.textContent='调 '+sideNames[side]+'的轮距与宽体';
      for(const k of sides){
        const kind=results[k]?.kind??cfg[k];
        sideSelect.querySelector(`option[value="${k}"]`).textContent=sideNames[k]+' · '+describe(kind);
      }
      const context=side+'/'+cfg[side]+'/'+(part?.id??'');
      const structure=side+'/'+cfg[side]+'/'+components.map(c=>c.id).join(',');
      if(structure!==partStructure){
        partStructure=structure;
        q('[data-ce-parts]').replaceChildren(...components.map(c=>{
          const button=document.createElement('button');button.type='button';button.dataset.cePart=c.id;
          const dot=document.createElement('i');dot.className='component-dot';dot.style.background=c.color;
          button.append(dot,document.createTextNode(c.name||c.label||c.id));
          button.addEventListener('click',()=>{say('');bridge.select(side,c.id);render();});
          return button;
        }));
      }
      for(const b of qa('[data-ce-part]'))b.setAttribute('aria-pressed',String(b.dataset.cePart===part?.id));
      for(const input of qa('[data-ce-field]'))writeInput(input,part?.[input.dataset.ceField],context);
      writeInput(wheelbase,result?.scenario.wheelbase,context);
      resetWheelbase.parentElement.hidden=cfg.wheelbases?.[side]==null;
      resetWheelbase.textContent=side==='baseline'?'恢复 A 车辆基准轴距':'B 轴距重新沿用 A';
      q('[data-ce-undo]').disabled=!bridge.canUndo();
      q('[data-ce-nudge]').disabled=!part||part.x+100>bounds.x[1];
      const override=part&&cfg.overrides?.[side]?.[cfg[side]]?.[part.id];
      reset.disabled=!override||!Object.keys(override).length;
      for(const [key,,,digits] of readouts){
        const before=valueOf(results.baseline,key), after=valueOf(results.candidate,key);
        const delta=Number.isFinite(before)&&Number.isFinite(after)?after-before:null;
        const row=q(`[data-ce-metric="${key}"]`);
        for(const [k,n] of [['baseline',before],['candidate',after],['delta',delta]]){
          const cell=row.querySelector(`[data-ce-col="${k}"]`);
          cell.dataset.value=Number.isFinite(n)?String(n):'';
          cell.textContent=number(n,digits,k==='delta');
          if(k==='delta' && (key==='frontTrack'||key==='rearTrack') && Number.isFinite(n) && n!==0){
            const half=document.createElement('small');half.dataset.ceHalfTrack=String(n/2);
            half.textContent='每侧 '+number(n/2,digits,true)+' mm';cell.append(half);
          }
        }
      }
      const condition=bridge.getCondition?.();
      const direction=condition?.lateralG>0?'左弯':condition?.lateralG<0?'右弯':'直线';
      q('[data-ce-condition]').textContent=condition?'A、B 共用工况 · 制动 '+number(condition.brakeG,2)+' g · '+direction+' '+number(Math.abs(condition.lateralG),2)+' g':'';
      const lifted=sides.filter(k=>results[k]?.loads?.validContact===false);
      const warning=q('[data-ce-contact]');warning.hidden=!lifted.length;
      warning.textContent=lifted.length?lifted.map(k=>sideNames[k]).join('、')+'有车轮卸载，表内轮荷仅用于识别四轮接地边界。':'';
      const insight=q('[data-ce-insight]');
      if(results.error){insight.textContent=results.error;return;}
      if(!result||!part){insight.textContent='当前布局尚无可计算的部件。';return;}
      const m=result.metrics;
      if(sides.some(k=>results[k]&&(results[k].metrics.frontKg<0||results[k].metrics.rearKg<0))){
        insight.textContent='存在负静态轴荷，质心投影已越过轴线。请核对部件质量与坐标。';
      }else if(part.mass>0&&m.mass>part.mass){
        const target=(m.cgX*m.mass-part.x*part.mass)/(m.mass-part.mass);
        insight.textContent='在'+sideNames[side]+'方案中，仅移动'+(part.name||part.label)+'的纵向位置时，x ≈ '+number(target,0)+' mm 可使横摆惯量最低。该位置是其余部件的纵向质心。';
      }else{
        insight.textContent='在这组质量下，移动当前部件不会改变整车绕自身质心的横摆惯量。';
      }
    }
    function commit(action,message,input){
      let outcome;
      try{outcome=action();}catch(e){outcome=e.message||false;}
      const ok=outcome===true||outcome===undefined;
      if(input)delete input.dataset.committed;
      say(ok?message:typeof outcome==='string'?outcome:'未能应用这次修改，原有参数已保留。');
      render();
    }
    sideSelect.addEventListener('change',()=>{
      const side=sideSelect.value,selected=bridge.getSelection(),parts=bridge.getResults()[side]?.scenario.components??[];
      const part=parts.find(c=>c.id===selected.part)||parts.find(c=>c.id==='engine')||parts[0];
      say('');bridge.select(side,part?.id??'engine');render();
    });
    function bindNumeric(input,key){
      const [lo,hi]=key==='wheelbase'?root.GodslayerModel.limits.wheelbase:bounds[key];
      input.min=lo;input.max=hi;
      input.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();input.blur();}});
      input.addEventListener('change',()=>{
        const {side,result,part}=current(),value=input.valueAsNumber;
        if(!result||key!=='wheelbase'&&!part)return;
        if(!Number.isFinite(value)||value<lo||value>hi){
          delete input.dataset.committed;say('请输入 '+lo+' 至 '+hi+' 之间的数值。');render();return;
        }
        if(value===(key==='wheelbase'?result.scenario.wheelbase:part[key]))return;
        commit(()=>key==='wheelbase'?bridge.changeWheelbase(side,value):bridge.changeComponent(side,part.id,{[key]:value}),
          key==='wheelbase'?'已更新本方案轴距。':'已更新所选部件。',input);
      });
    }
    for(const input of qa('[data-ce-field]'))bindNumeric(input,input.dataset.ceField);
    bindNumeric(wheelbase,'wheelbase');
    q('[data-ce-nudge]').onclick=()=>{
      const {side,part}=current();if(part)commit(()=>bridge.changeComponent(side,part.id,{x:part.x+100}),'部件已后移 100 mm。');
    };
    reset.onclick=()=>{const {side,part}=current();if(part)commit(()=>bridge.resetPart(side,part.id),'已恢复此部件的基准参数。');};
    resetWheelbase.onclick=()=>commit(()=>bridge.changeWheelbase(current().side,null),'本方案轴距已恢复继承。');
    restore.onclick=()=>commit(()=>bridge.restoreVehicle(),'已恢复车辆基准，可撤销。');
    q('[data-ce-undo]').onclick=()=>commit(()=>bridge.undo(),'已撤销上次修改。');
    shortcut.onclick=()=>commit(()=>bridge.apply718(current().side),'已为所选方案载入 718 式中置后驱参考布置。');
    render();
    return {render};
  }
  root.GodslayerComparisonEditor=Object.freeze({init});
})(window);
