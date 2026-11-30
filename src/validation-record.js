(function validationRecord(root) {
  'use strict';
  const sideNames={baseline:'A 原车',candidate:'B 对照'};
  const layouts={ff:'前置前驱',fr:'前置后驱',awd:'前置四驱',mr:'中置后驱'};
  const display=(v,digits=1)=>v.toLocaleString('zh-CN',{minimumFractionDigits:digits,maximumFractionDigits:digits});
  const nonnegative=v=>Number.isFinite(v)&&v>=0;
  const text=(v,max)=>typeof v==='string'&&v.length<=max;
  const validDate=v=>typeof v==='string'&&/^\d{4}-\d\d-\d\d$/.test(v)&&
    Number.isFinite(Date.parse(v+'T00:00:00Z'))&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;
  const defaults=()=>[];

  function cleanMeasurement(m) {
    if(m===null)return null;
    if(!m||!nonnegative(m.frontKg)||!nonnegative(m.rearKg)||!Number.isFinite(m.frontKg+m.rearKg)||m.frontKg+m.rearKg<=0)
      throw new RangeError('请填写前、后轴的实际秤重读数，两者合计须大于零。');
    if(!validDate(m.date))throw new RangeError('请填写有效的称重日期。');
    if(!text(m.note,400))throw new RangeError('称重备注最多可写 400 字。');
    return {frontKg:m.frontKg,rearKg:m.rearKg,date:m.date,note:m.note.trim()};
  }
  function clean(records) {
    if(records===undefined)return [];
    if(!Array.isArray(records))throw new RangeError('实车称重记录格式无效。');
    const ids=new Set();
    return records.map(r=>{
      if(!r||!text(r.id,100)||!r.id||ids.has(r.id)||!Number.isSafeInteger(r.capturedAt)||
          r.capturedAt<0||!Number.isFinite(new Date(r.capturedAt).getTime())||
          !Object.hasOwn(sideNames,r.side)||!Object.hasOwn(layouts,r.kind)||!text(r.vehicle,64)||!r.vehicle.trim())
        throw new RangeError('称重记录中的方案标识或保存时间无效。');
      ids.add(r.id);
      for(const key of ['wheelbase','frontTrack','rearTrack']) {
        if(!Number.isFinite(r[key])||r[key]<=0)throw new RangeError('称重记录缺少有效的轴距或轮距。');
      }
      const p=r.prediction,c=r.calibration;
      const driverKg=r.driverKg??null,tankKg=r.tankKg??null;
      if([driverKg,tankKg].some(v=>v!==null&&!nonnegative(v)))throw new RangeError('预测中的载荷工况无效。');
      if(!p||!nonnegative(p.frontKg)||!nonnegative(p.rearKg)||!Number.isFinite(p.mass)||p.mass<=0||
          Math.abs(p.frontKg+p.rearKg-p.mass)>1e-8*p.mass)throw new RangeError('当前方案无法提供可核验的静态轴荷。');
      if(!c||!(c.massKg===null||(Number.isFinite(c.massKg)&&c.massKg>0))||
          !(c.frontPct===null||(c.massKg!==null&&nonnegative(c.frontPct)&&c.frontPct<=100)))
        throw new RangeError('称重记录中的原车校准信息无效。');
      return {id:r.id,capturedAt:r.capturedAt,vehicle:r.vehicle,side:r.side,kind:r.kind,
        wheelbase:r.wheelbase,frontTrack:r.frontTrack,rearTrack:r.rearTrack,driverKg,tankKg,
        prediction:{mass:p.mass,frontKg:p.frontKg,rearKg:p.rearKg},calibration:{massKg:c.massKg,frontPct:c.frontPct},
        measurement:cleanMeasurement(r.measurement)};
    });
  }
  function capture(result,vehicle,side) {
    const selected=result[side];
    if(!selected)throw new RangeError(result.error||'当前方案还不能计算静态轴荷。');
    const {metrics,scenario,setup}=selected;
    const id=root.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
    return clean([{id,capturedAt:Date.now(),side,kind:selected.kind,vehicle:vehicle.name,
      wheelbase:scenario.wheelbase,frontTrack:setup.frontTrack,rearTrack:setup.rearTrack,
      driverKg:scenario.components.find(c=>c.id==='driver')?.mass??null,tankKg:scenario.components.find(c=>c.id==='tank')?.mass??null,
      prediction:{frontKg:metrics.frontKg,rearKg:metrics.rearKg,mass:metrics.mass},
      calibration:{massKg:vehicle.massKg,frontPct:vehicle.frontPct},measurement:null}])[0];
  }
  function summary(record) {
    const p=record.prediction,m=record.measurement;
    const prediction={...p,frontPct:p.frontKg/p.mass*100};
    const actual=m?{frontKg:m.frontKg,rearKg:m.rearKg,mass:m.frontKg+m.rearKg,frontPct:m.frontKg/(m.frontKg+m.rearKg)*100}:null;
    return {prediction,actual,delta:actual?Object.fromEntries(Object.keys(prediction).map(k=>[k,prediction[k]-actual[k]])):null};
  }

  const metrics=[['frontKg','前轴','kg'],['rearKg','后轴','kg'],['mass','整车','kg'],['frontPct','前轴占比','%']];
  function markup() {
    return `<details class="vr-panel" data-vr-panel><summary>实车称重验证 <span data-vr-count></span></summary>
      <div class="vr-inner"><p class="vr-help">先锁定预测，再用一组未参与校准的实车轴荷核对。对照时请保持乘员、油量和装载状态一致。</p>
      <div class="vr-actions"><label>保存预测的方案<select data-vr-side aria-label="保存预测的方案"><option value="baseline">A 原车</option><option value="candidate">B 对照</option></select></label>
      <button class="button" type="button" data-vr-capture>锁定当前静态预测</button></div>
      <div data-vr-content hidden><label class="vr-history">预测记录<select data-vr-record aria-label="预测记录"></select></label>
      <p data-vr-geometry></p><p data-vr-calibration></p>
      <table class="vr-table"><thead><tr><th scope="col">项目</th><th scope="col">锁定预测</th><th scope="col">实测</th><th scope="col">预测 − 实测</th></tr></thead><tbody>
      ${metrics.map(([k,n,u])=>`<tr data-vr-metric="${k}"><th scope="row">${n} <small>${u}</small></th>${['prediction','actual','delta'].map(c=>`<td data-vr-column="${c}">—</td>`).join('')}</tr>`).join('')}
      </tbody></table><p class="vr-help">正值表示预测偏高。前轴占比的差值以百分点计。</p>
      <form data-vr-form><div class="vr-fields">
      <label>前轴实测 / kg<input data-vr-front type="number" min="0" inputmode="decimal" step="any" required></label>
      <label>后轴实测 / kg<input data-vr-rear type="number" min="0" inputmode="decimal" step="any" required></label>
      <label>称重日期<input data-vr-date type="date" required></label>
      <label class="vr-note">称重工况与来源（选填）<input data-vr-note type="text" maxlength="400" placeholder="乘员、油量、秤具或称重单编号"></label>
      </div><button type="submit" class="button" data-vr-save>保存实测读数</button></form></div>
      <div class="vr-foot"><button class="button quiet" type="button" data-vr-undo>撤销上次修改</button><span role="status" aria-live="polite" data-vr-status></span></div>
      </div></details>`;
  }
  function init(container,bridge) {
    container.innerHTML=markup();
    const q=name=>container.querySelector('[data-vr-'+name+']');
    const history=q('record'), side=q('side'),status=q('status');
    let currentId='',lastInput='';
    function render() {
      const records=bridge.getRecords(),comparison=bridge.getComparison();
      if(!records.some(r=>r.id===currentId))currentId=records[0]?.id||'';
      for(const option of side.options){
        const item=comparison[option.value];
        option.textContent=sideNames[option.value]+(item?' · '+layouts[item.kind]:' · 当前无解');
      }
      q('capture').disabled=!comparison[side.value];
      q('undo').disabled=!bridge.canUndo();
      q('count').textContent=records.length?records.length+' 组记录':'尚无记录';
      q('content').hidden=!records.length;
      const record=records.find(r=>r.id===currentId);
      if(!record){lastInput='';return;}
      history.replaceChildren(...records.map((r,i)=>{
        const date=new Date(r.capturedAt).toLocaleString('zh-CN',{hour12:false});
        return new Option(`#${records.length-i} · ${r.vehicle} · ${sideNames[r.side]} · ${layouts[r.kind]} · ${date} · ${r.measurement?'已核验':'待称重'}`,r.id);
      }));
      history.value=currentId;
      q('geometry').textContent=`锁定轴距 ${display(record.wheelbase,0)} mm，前 / 后轮距 ${display(record.frontTrack,0)} / ${display(record.rearTrack,0)} mm。`+
        (record.driverKg==null?'':'预测中驾驶员 '+display(record.driverKg)+' kg。')+
        (record.tankKg==null?'':'油箱与燃油合计 '+display(record.tankKg)+' kg。');
      const c=record.calibration;
      q('calibration').textContent=c.massKg===null?'保存预测时，原车档案未输入称重校准值。':
        '保存预测时，原车校准使用了整车 '+display(c.massKg)+' kg'+(c.frontPct===null?'':'、前轴占比 '+display(c.frontPct,2)+'%')+'。';
      const s=summary(record);
      for(const [key] of metrics)for(const column of ['prediction','actual','delta']){
        const el=container.querySelector('[data-vr-metric="'+key+'"] [data-vr-column="'+column+'"]');
        const v=s[column]?.[key];
        const digits=key==='frontPct'?2:1;
        el.dataset.value=v==null?'':String(v);
        const rounded=v==null?null:Number(v.toFixed(digits));
        el.textContent=rounded===null?'—':(column==='delta'&&rounded>0?'+':'')+display(rounded||0,digits);
      }
      const m=record.measurement,signature=record.id+JSON.stringify(m);
      if(lastInput!==signature){
        lastInput=signature;
        q('front').value=m?.frontKg??'';q('rear').value=m?.rearKg??'';
        q('date').value=m?.date??'';q('note').value=m?.note??'';
      }
    }
    function save(next) {
      const result=bridge.changeRecords(clean(next));
      if(result===false||typeof result==='string')throw new Error(typeof result==='string'?result:'保存称重记录失败。');
      render();
    }
    q('capture').onclick=()=>{
      const oldId=currentId;
      try{
        const record=capture(bridge.getComparison(),bridge.getVehicle(),side.value);
        currentId=record.id;
        save([record,...bridge.getRecords()]);
        status.textContent='已锁定预测，可以稍后补录实车读数。';
      }catch(error){currentId=oldId;status.textContent=error.message;}
    };
    history.onchange=()=>{currentId=history.value;status.textContent='';render();};
    side.onchange=()=>{status.textContent='';render();};
    q('form').onsubmit=e=>{
      e.preventDefault();
      try {
        const measurement=cleanMeasurement({frontKg:q('front').valueAsNumber,rearKg:q('rear').valueAsNumber,
          date:q('date').value,note:q('note').value});
        const records=bridge.getRecords();
        if(!records.some(r=>r.id===currentId))throw new Error('请先锁定本次预测。');
        save(records.map(r=>r.id===currentId?{...r,measurement}:r));
        status.textContent='实测已保存，偏差按锁定时的预测计算。';
      }catch(error){status.textContent=error.message;}
    };
    q('undo').onclick=()=>{if(bridge.undo()){render();status.textContent='已撤销上次修改。';}};
    render();return {render,selectSide(key){if(Object.hasOwn(sideNames,key))side.value=key;render();}};
  }
  root.GodslayerValidationRecord=Object.freeze({defaults,clean,capture,summary,init});
})(typeof window==='undefined'?globalThis:window);
