(function sensitivityUI(root){
  'use strict';
  const model=root.GodslayerSensitivity;
  const modes={auto:'自动识别共用部件',shared:'两边使用同一偏差',independent:'两边分别变化',baseline:'仅改变 A',candidate:'仅改变 B'};
  const sources={estimate:'估算',reference:'参考资料',measured:'实测'};
  const effective={shared:'A、B 同向变化',independent:'A、B 分别变化',baseline:'只变化 A',candidate:'只变化 B',absent:'两车均无此项',fixed:'此项固定'};
  const advice={x:'从前轴量到部件质心',y:'从车身中线量到部件质心',z:'从地面量到部件质心'};
  const overview={
    rearPct:['后轴静载占比更高','后轴静载占比更低'],
    cgZ:['质心更高','质心更低'],
    mass:['整车更重','整车更轻'],
    frontTransferKg:['制动时向前转移的载荷更多','制动时向前转移的载荷更少'],
    yawInertia:['横摆惯量更大','横摆惯量更小']
  };
  function fmt(v,digits=1,signed=false){
    if(!Number.isFinite(v))return '—';
    if(Math.abs(v)<1e-8)v=0;
    const decimals=v!==0&&Math.abs(v)<.5*10**-digits?Math.min(6,Math.ceil(-Math.log10(Math.abs(v)))+1):digits;
    return (signed&&v>0?'+':'')+v.toLocaleString('zh-CN',{maximumFractionDigits:decimals,minimumFractionDigits:digits});
  }
  function renderNumber(el,value,digits){
    el.dataset.value=Number.isFinite(value)?String(value):'';
    el.textContent=fmt(value,digits,true);
  }
  function nameFor(value){return typeof value==='string'?value:value?.label||'';}
  function options(select,records){
    select.replaceChildren(...Object.entries(records).map(([k,v])=>new Option(nameFor(v),k)));
  }
  function markup(){
    return `<section class="su-panel" aria-label="估算值对结论的影响">
      <header class="su-head"><h3>估算值对结论的影响</h3><label><span class="visually-hidden">要分析的差值指标</span><select data-su-metric></select></label></header>
      <div class="su-verdict"><span class="su-dot" aria-hidden="true"></span><strong data-su-status role="status"></strong></div>
      <div class="su-values"><div><span>标称 B − A</span><strong data-su-nominal>—</strong></div>
      <div><span>测试所得 B − A 范围</span><strong><b data-su-low>—</b> ～ <b data-su-high>—</b></strong></div>
      <span data-su-unit></span></div>
      <p class="su-cases" data-su-cases></p>
      <div class="su-drivers"><h4>优先核实</h4><ol data-su-drivers></ol><p data-su-tip></p></div>
      <details class="su-details" data-su-witness><summary>查看极值情景</summary>
        <div class="su-witness-list"><section><h4>最小差值</h4><p data-su-witness-min></p></section><section><h4>最大差值</h4><p data-su-witness-max></p></section></div>
      </details>
      <details class="su-details" data-su-inputs><summary>调整估算范围</summary>
        <div class="su-form">
          <label class="su-full"><span>待核实输入</span><select data-su-parameter></select></label>
          <label><span>部件</span><select data-su-part></select></label><label><span>参数</span><select data-su-field></select></label>
          <label><span>数据来源</span><select data-su-source></select></label>
          <label><span>上下浮动 ± <small data-su-margin-unit></small></span><input type="number" data-su-margin min="0" step="any" inputmode="decimal"></label>
          <label class="su-full"><span>两方案中的误差关系</span><select data-su-mode></select></label>
          <p class="su-full su-form-hint" data-su-centers></p>
          <p class="su-full su-form-hint">数据来源记录取值依据。上下浮动量决定测试范围，填 0 可固定一项。默认浮动量均为示例假设。</p>
          <div class="su-full su-actions"><button type="button" data-su-apply>应用范围</button><button type="button" data-su-undo>撤销上次修改</button></div>
          <p class="su-full su-feedback" data-su-feedback role="status"></p>
        </div>
      </details>
    </section>`;
  }

  function init(container,bridge){
    container.innerHTML=markup();
    const q=sel=>container.querySelector(`[data-su-${sel}]`);
    const metric=q('metric'),parameter=q('parameter'),details=q('inputs'),feedback=q('feedback');
    options(metric,model.metricDefs);metric.value='rearPct';
    options(q('part'),model.partDefs);options(q('field'),model.fieldDefs);
    options(q('mode'),modes);options(q('source'),sources);
    let report=null,index=0,lastDraft='',lastChoices='';
    function partLabel(row){
      return row?(nameFor(model.partDefs[row.part])||row.part)+' · '+(nameFor(model.fieldDefs[row.field])||row.field):'';
    }
    function showForm(force=false){
      const rows=bridge.getConfig().rows;
      const choices=rows.map((r,i)=>`${i+1}. ${partLabel(r)}　±${String(r.margin)} ${model.fieldDefs[r.field]?.unit||''}`);
      const choicesKey=JSON.stringify(choices);
      if(choicesKey!==lastChoices){
        parameter.replaceChildren(...choices.map((label,i)=>new Option(label,String(i))));
        lastChoices=choicesKey;
      }
      if(!rows[index])index=0;
      parameter.value=String(index);
      const row=rows[index];if(!row)return;
      const signature=index+JSON.stringify(row);
      if(force||signature!==lastDraft){
        lastDraft=signature;
        for(const key of ['part','field','mode','source'])q(key).value=row[key];
        q('margin').value=row.margin;
        q('margin-unit').textContent=model.fieldDefs[row.field]?.unit||'';
      }
      const data=report?.inputs?.find(i=>i.index===index);
      const value=v=>Number.isFinite(v)?fmt(v,1)+' '+(model.fieldDefs[row.field]?.unit||''):'无此项';
      q('centers').textContent=data?'已应用标称值：A '+value(data.baseline)+'，B '+value(data.candidate)+'。'+(effective[data.effectiveMode]||'')+'。':'';
      q('undo').disabled=!bridge.canUndo?.();
    }
    function editInput(i){
      index=i;details.open=true;feedback.textContent='';showForm(true);
      parameter.focus();
    }
    function textForStatus(entry,key){
      if(!entry||!Number.isFinite(entry.nominal))return '当前布局无法比较';
      const [positive,negative]=overview[key]||['数值更高','数值更低'];
      switch(entry.status){
        case 'positive':return '已测试情景中，B '+positive;
        case 'negative':return '已测试情景中，B '+negative;
        case 'zero':return '已测试情景中，两方案相同';
        case 'touches':return '测试中既有差异，也有两方案持平的情景';
        case 'reverses':return '结论可翻转，B − A 出现正值和负值';
        case 'incomplete':return '部分情景无解，方向待核实';
        default:return '当前布局无法比较';
      }
    }
    function witnessText(entries){
      if(!Array.isArray(entries))return '当前情景不可用。';
      if(!entries.length)return '各输入均取标称值。';
      return entries.map(w=>{
        const row=report.inputs?.find(i=>i.index===w.index);
        const unit=row?.unit||'';
        return `${w.side==='baseline'?'A':'B'} ${w.label||partLabel(row)} ${fmt(w.value,2)} ${unit}`;
      }).join('，')+'。';
    }
    function showReport(){
      const key=metric.value,def=model.metricDefs[key],m=report?.metrics?.[key],cases=report?.cases;
      const digits=def.digits??1,unit=def.unit;
      const status=q('status'),state=m?.status||'unavailable';
      status.dataset.state=state;status.closest('.su-verdict').dataset.state=state;status.textContent=textForStatus(m,key);
      renderNumber(q('nominal'),m?.nominal,digits);renderNumber(q('low'),m?.min,digits);renderNumber(q('high'),m?.max,digits);
      q('unit').textContent=unit;
      if(report?.error&&!Number.isFinite(m?.nominal))q('cases').textContent=report.error;
      else if(cases){
        const active=report.inputs.filter(i=>i.effectiveMode!=='absent'&&i.effectiveMode!=='fixed');
        let note=active.length?`仅对选中的三项输入测试标称值、单项端点及端点组合，其余沿用当前模型。${cases.valid}/${cases.total} 组可计算，范围仅覆盖已测试组合。`:'三项输入均固定或未用于所选方案，仅计算标称情景。';
        if(cases.invalid>0)note+=`${cases.invalid} 组无效。`+(cases.firstError||'');
        if(key==='frontTransferKg'&&cases.contactWarnings>0)note+=`${cases.contactWarnings} 组涉及车轮卸载，制动载荷为该模型下的估计。`;
        q('cases').textContent=note;
      }else q('cases').textContent='';
      const drivers=m?.drivers?.filter(v=>Number.isFinite(v.impact)&&v.impact>1e-8).slice().sort((a,b)=>b.impact-a.impact)||[];
      const list=q('drivers');list.replaceChildren();
      list.closest('.su-drivers').hidden=!Number.isFinite(m?.nominal);
      for(const driver of drivers){
        const row=report.inputs?.find(i=>i.index===driver.index);
        const li=document.createElement('li'),button=document.createElement('button');
        button.type='button';button.dataset.suImpact=String(driver.index);
        const label=document.createElement('span'),number=document.createElement('b'),bar=document.createElement('i');
        label.textContent=driver.label||partLabel(row);
        const assumption=document.createElement('small');
        if(row){
          assumption.textContent=' · '+sources[row.source]+' ±'+row.margin+' '+row.unit;
          label.append(assumption);
        }
        number.textContent=fmt(driver.impact,digits)+' '+unit;
        bar.setAttribute('aria-hidden','true');bar.style.width=(driver.impact/drivers[0].impact*100)+'%';
        button.setAttribute('aria-label','调整'+label.textContent+'的估算范围，单项影响 '+number.textContent);
        button.append(label,number,bar);button.onclick=()=>editInput(driver.index);li.append(button);list.append(li);
      }
      const first=report?.inputs?.find(i=>i.index===drivers[0]?.index);
      const incomplete=m?.drivers?.filter(d=>d.invalid>0)||[];
      let tip=first?'单独改变每项输入，按差值偏离标称值的最大幅度排序。可先'+
        (first.field==='mass'?'称量'+nameFor(model.partDefs[first.part]):'核实'+nameFor(model.partDefs[first.part])+'的'+nameFor(model.fieldDefs[first.field]))+
        (first.field==='x'||first.field==='y'||first.field==='z'?'，'+advice[first.field]:'')+'。':
        Number.isFinite(m?.nominal)?'当前可计算的单项测试中，所选差值均保持标称值。':'';
      if(incomplete.length){
        if(!first)tip='';
        tip+=(tip?' ':'')+incomplete.map(d=>d.label+'有 '+d.invalid+' 组单项情景无解').join('，')+'。影响量仅覆盖可计算的端点。';
      }
      q('tip').textContent=tip;
      q('witness').hidden=!Number.isFinite(m?.min)||!Number.isFinite(m?.max);
      q('witness-min').textContent=witnessText(m?.witnesses?.min);
      q('witness-max').textContent=witnessText(m?.witnesses?.max);
    }
    function render(precomputed){
      report=precomputed||bridge.getReport();
      showReport();showForm();
    }
    metric.addEventListener('change',showReport);
    parameter.addEventListener('change',()=>{index=Number(parameter.value);feedback.textContent='';showForm(true);});
    q('field').addEventListener('change',()=>{q('margin-unit').textContent=model.fieldDefs[q('field').value]?.unit||'';});
    q('margin').addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();q('apply').click();}});
    q('apply').onclick=()=>{
      const config=bridge.getConfig(),part=q('part').value,field=q('field').value;
      const margin=q('margin').valueAsNumber;
      if(!Number.isFinite(margin)||margin<0){feedback.textContent='请输入大于或等于 0 的浮动量。';q('margin').focus();return;}
      if(config.rows.some((r,i)=>i!==index&&r.part===part&&r.field===field)){
        feedback.textContent='已有一项使用相同的部件和参数，请更换其中一项。';return;
      }
      const row={part,field,margin,mode:q('mode').value,source:q('source').value};
      const next={...config,rows:config.rows.map((r,i)=>i===index?row:{...r})};
      try{
        const checked=model.clean(next),result=bridge.changeConfig(checked);
        if(result===false||typeof result==='string'){feedback.textContent=typeof result==='string'?result:'参数无法应用。';return;}
        render();feedback.textContent='已应用估算范围。';
      }catch(e){feedback.textContent=e.message||'参数无法应用。';}
    };
    q('undo').onclick=()=>{if(bridge.undo?.()){lastDraft='';render();feedback.textContent='已撤销上次修改。';}};
    render();return {render};
  }
  root.GodslayerSensitivityUI=Object.freeze({init});
})(window);
