(function widebodyStudio(root) {
  'use strict';
  const number=(v,d=1)=>Number(v).toLocaleString('zh-CN',{maximumFractionDigits:d});
  const signed=(v,d)=>v!==0&&Math.abs(v)<.5*10**(-d)?(v>0?'+':'−')+'<'+10**(-d):(v>0?'+':'')+number(v,d);
function interfaceMarkup(){
  const axleKeys=['front','rear'];
  const fieldReset=key=>`<small data-wb-field-scope="${key}" class="wb-field-scope"></small><button type="button" data-wb-inherit="${key}" class="wb-inherit" hidden>恢复继承</button>`;
  function pairRow(name,keys){
    return `<tr><th scope="row">${name}</th>${keys.map((key,i)=>`<td><input type="number" inputmode="decimal" step="any" data-wb-field="${key}" aria-label="${i?'后轴':'前轴'}${name}，毫米">${fieldReset(key)}</td>`).join('')}</tr>`;
  }
  return `<div class="wb-heading"><div><div class="micro">TRACK &amp; WHEEL ARCH</div><h2>轮距与宽体</h2><p class="wb-editing" data-wb-editing></p></div>
    <div class="wb-picker"><div class="wb-switch" role="group" aria-label="选择布局对比方案"><button type="button" data-wb-layout="baseline">A 原车</button><button type="button" data-wb-layout="candidate">B 对照</button></div>
    <button type="button" class="button quiet" data-wb-return>返回布局对比</button><details class="wb-legacy" data-wb-legacy><summary>旧版草案</summary><div class="wb-switch" role="group" aria-label="旧版独立草案"><button type="button" data-wb-layout="ff">前置前驱草案</button><button type="button" data-wb-layout="mr">中置后驱草案</button></div></details></div></div>
    <p class="wb-unavailable" data-wb-unavailable role="status" hidden></p>
    <div class="wb-grid">
      <section class="wb-drawing" aria-label="轮胎与轮眉横向间隙"><div class="wb-drawing-head"><h3>轮眉与胎外缘</h3><span data-wb-layout-name></span></div><div data-wb-plot></div>
        <div class="wb-key"><span class="wb-k-original">原轮眉唇口</span><span class="wb-k-arch">当前轮眉唇口</span><span class="wb-k-tire">轮胎外缘</span></div>
        <div class="wb-gap-pair">${axleKeys.map((key,i)=>`<div><small>${i?'后轴':'前轴'} · 单侧覆盖余量</small><strong data-wb-gap="${key}"></strong><span data-wb-gap-state="${key}"></span></div>`).join('')}</div>
      </section>
      <section class="panel wb-editor"><div class="wb-subhead"><h3>轮距与轮眉尺寸</h3><small>mm</small></div>
      <table class="wb-inputs"><thead><tr><th scope="col">尺寸</th><th scope="col">前轴</th><th scope="col">后轴</th></tr></thead><tbody>
      ${pairRow('轮距（轮心间距）',['frontTrack','rearTrack'])}${pairRow('轮胎标称宽',['widthF','widthR'])}${pairRow('原轮眉总宽',['baseFront','baseRear'])}${pairRow('单侧轮眉加宽',['flareFront','flareRear'])}</tbody></table>
      <div class="wb-secondary"><div><label>轴距 <small>mm</small><input data-wb-field="wheelbase" type="number" step="any" inputmode="decimal" aria-label="轴距，毫米"></label>${fieldReset('wheelbase')}</div><div><label>原轮眉宽度来源<select data-wb-source aria-label="原轮眉宽度来源"><option value="assumed">概念估算</option><option value="measured">实车测量</option></select></label>${fieldReset('provenance')}</div></div>
      <div class="wb-track-deltas"><strong data-wb-reference></strong>${axleKeys.map((k,i)=>`<div><b>${i?'后轮距':'前轮距'}</b><span data-wb-track-delta="${k}"></span></div>`).join('')}</div>
      <div class="wb-experiment">${axleKeys.map((key,i)=>`<div><b>${i?'后轴':'前轴'}</b><button class="button" type="button" data-wb-quick="${key}Track" aria-label="${i?'后':'前'}轮距整轴增加 20 毫米">整轴 +20</button><button class="button" type="button" data-wb-quick40="${key}Track" aria-label="${i?'后':'前'}轮距整轴增加 40 毫米">整轴 +40</button><button class="button" type="button" data-wb-quick="${i?'flareRear':'flareFront'}">每侧轮眉 +10</button></div>`).join('')}</div>
      <div class="wb-editor-foot"><button class="button quiet" type="button" data-wb-undo>撤销上次修改</button><small data-wb-info aria-live="polite" role="status"></small></div></section>
    </div>
    <section class="panel wb-readout"><div class="wb-subhead"><div><div class="micro">AXLE MEASUREMENTS</div><h3>几何尺寸与载荷转移</h3></div><button type="button" class="button" data-wb-dynamics>制动与轮荷</button></div>
      <p class="wb-condition" data-wb-condition></p>
      <table class="wb-output"><thead><tr><th scope="col">当前布局</th><th scope="col">前轴</th><th scope="col">后轴</th></tr></thead><tbody>
      ${[['outer','两侧轮胎外缘总宽','mm'],['arch','两侧轮眉唇口总宽','mm'],['transfer','向右转移的载荷','kgf']].map(([key,name,unit])=>`<tr><th scope="row">${name} <small>${unit}</small></th>${axleKeys.map(k=>`<td data-wb-${key}="${k}"></td>`).join('')}</tr>`).join('')}
      </tbody></table>
      <div class="wb-driveline"><span>制动时后轴向前轴转移 <b data-wb-transfer="brake"></b></span><span data-wb-shaft-row>后半轴水平投影 <b data-wb-shafts></b></span></div>
      <p class="wb-shaft-note" data-wb-shaft-note>半轴投影按外球笼随轮心移动估算。仅改轮圈 ET 或加垫片时，外球笼应保留原位置。</p><p data-wb-warning hidden></p>
    </section>
    <details class="wb-method"><summary>宽度口径与模型假设</summary><div><p>原轮眉总宽在轴线处从左唇口量到右唇口。左右对称时，当前轮眉总宽等于原宽加两倍单侧加宽量。轮胎外缘总宽等于轮距加标称胎宽，单侧覆盖余量取这两个总宽之差的一半。负值表示轮胎突出。</p><p>轮眉初值是概念尺寸，可替换为实测值。图中轴距、轮距和横向尺寸按比例绘制，车身纵向轮廓和轮胎直径仅作位置示意。这里计算静态直轮横向投影，轮胎实际断面、转向和悬架行程会影响实车间隙。</p><p>载荷转移沿用当前制动与弯道工况。仅调整轮眉时，模型保持车身质量不变，未计入加宽件的质量。正值表示从左轮转向右轮，单位 kgf 为轮上反力除以重力加速度的等效读数。后半轴长度使用「后轴对齐」中给出的法兰坐标，目前仅在旧版中置后驱草案显示。</p></div></details>`;
}
function planView(result,L,kind){
  const {front,rear,shafts}=result;
  const wheelLength=545, frontOver=520, rearOver=450;
  const shaftPoints=shafts?[shafts.outputLeft,shafts.outputRight]:[];
  const xMin=Math.min(-frontOver,...shaftPoints.map(p=>p.x)),xMax=Math.max(L+rearOver,...shaftPoints.map(p=>p.x));
  const halfWidth=Math.max(front.archWidth/2,rear.archWidth/2,front.tireSpan/2,rear.tireSpan/2,...shaftPoints.map(p=>Math.abs(p.y)));
  const scale=Math.min(513/(xMax-xMin),219/(2*halfWidth));
  const px=x=>278+(x-(xMin+xMax)/2)*scale, py=y=>141-y*scale;
  const p=(x,y)=>`${px(x).toFixed(2)},${py(y).toFixed(2)}`;
  const column=(a,x,driven)=>`<path d="M${p(x,-halfWidth-40)} L${p(x,halfWidth+40)}" stroke="#93b3b8" stroke-width="1" stroke-dasharray="4 4"/><text x="${px(x)}" y="16" fill="${driven?'#96e4d9':'#e7f0e9'}" text-anchor="middle" font-size="12">${a}${driven?' · 驱动':''}</text>`;
  const profile=(s)=>{
    const f=s*front.baseWidth/2,r=s*rear.baseWidth/2;
    return `C${p(-frontOver,f*.61)} ${p(-.52*frontOver,f*.98)} ${p(0,f)} C${p(.11*L,f)} ${p(.16*L,f*.91)} ${p(.3*L,f*.91)} L${p(.67*L,r*.91)} C${p(.81*L,r*.92)} ${p(.83*L,r)} ${p(L,r)} C${p(L+.45*rearOver,r)} ${p(L+rearOver,r*.82)} ${p(L+rearOver,r*.60)}`;
  };
  const f=front.baseWidth/2,r=rear.baseWidth/2;
  const shell=`M${p(-frontOver,0)} ${profile(1)} Q${p(L+rearOver*1.05,0)} ${p(L+rearOver,-r*.60)}
    C${p(L+rearOver,-r*.82)} ${p(L+.45*rearOver,-r)} ${p(L,-r)} C${p(.83*L,-r)} ${p(.81*L,-r*.92)} ${p(.67*L,-r*.91)}
    L${p(.3*L,-f*.91)} C${p(.16*L,-f*.91)} ${p(.11*L,-f)} ${p(0,-f)} C${p(-.52*frontOver,-f*.98)} ${p(-frontOver,-f*.61)} ${p(-frontOver,0)} Z`;
  const cabin=`M${p(L*.27,f*.71)} Q${p(L*.18,0)} ${p(L*.27,-f*.71)} L${p(L*.72,-r*.70)} Q${p(L*.81,0)} ${p(L*.72,r*.70)} Z`;
  const wheel=(x,a,s)=>{
    const centre=s*a.track/2, inner=centre-s*a.tireWidth/2, outer=centre+s*a.tireWidth/2;
    const lip=s*a.archWidth/2,base=s*a.baseWidth/2;
    const l=x-wheelLength/2,rr=x+wheelLength/2, contactColor=a.gap<0?'#ff936f':'#f8bc80';
    return `<path d="M${p(l,base)} L${p(l+45,lip)} H${px(rr-45)} L${p(rr,base)}" stroke="#68dcd2" fill="#68dcd2" fill-opacity=".22"/>
      <rect x="${px(l)}" y="${Math.min(py(inner),py(outer))}" width="${wheelLength*scale}" height="${a.tireWidth*scale}" rx="2" fill="url(#wb-rubber)" stroke="#adbdc4" stroke-width=".9"/>
      <path d="M${p(l+16,outer)} H${px(rr-16)}" stroke="${contactColor}" stroke-width="2.6"/>
      <path d="M${p(l-33,lip)} H${px(rr+33)}" stroke="#68dcd2" stroke-width="1.9"/>
      <path d="M${p(l-43,base)} H${px(rr+43)}" stroke="#d5dada" stroke-width="1.1" stroke-dasharray="3 4"/>
      <path d="M${p(l+14,centre)} H${px(rr-14)}" stroke="#a7bfca" stroke-dasharray="7 3" stroke-width=".8"/><circle cx="${px(x)}" cy="${py(centre)}" r="2.7" fill="#dce7df" stroke="#20343b"/>`;
  };
  const shaftLines=shafts?['Left','Right'].map(side=>{
    const hub=shafts['wheel'+side],out=shafts['output'+side];
    return `<path d="M${p(out.x,out.y)} L${p(hub.x,hub.y)}" stroke="#89bbed" stroke-width="1.7"/><circle cx="${px(out.x)}" cy="${py(out.y)}" r="2.4" fill="#192f38" stroke="#89bbed"/>`;
  }).join(''):'';
  return `<svg viewBox="0 0 556 292" role="img" aria-label="车头朝左的轮眉与轮胎俯视图，标出前后轮心、原轮眉、宽体轮眉及胎外缘">
    <defs><pattern id="wb-paper" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M16 0H0V16" fill="none" stroke="#31434a" stroke-width=".6"/></pattern><pattern id="wb-rubber" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(25)"><rect width="6" height="6" fill="#23333b"/><path d="M0 0V6" stroke="#40515a" stroke-width="2"/></pattern></defs>
    <rect width="556" height="292" fill="#14232b"/><rect width="556" height="292" fill="url(#wb-paper)"/>
    <path d="${shell}" stroke="#83979f" stroke-width="1.3" fill="#293b43"/>
    <path d="${cabin}" fill="#1a2d35" stroke="#607780" stroke-width="1"/><path d="M${p(L*.34,f*.64)} Q${p(L*.29,0)} ${p(L*.34,-f*.64)} M${p(L*.65,r*.65)} Q${p(L*.72,0)} ${p(L*.65,-r*.65)}" fill="none" stroke="#506974"/>
    <path d="M${p(-frontOver,0)} H${px(L+rearOver)}" stroke="#657c85" stroke-width=".8" stroke-dasharray="8 5"/>
    ${column('前轴',0,kind==='ff'||kind==='awd')}${column('后轴',L,kind!=='ff')}${shaftLines}${[-1,1].map(s=>wheel(0,front,s)+wheel(L,rear,s)).join('')}
    <g fill="#adc2c6" font-size="10"><text x="10" y="17">← 车头</text><text x="546" y="17" text-anchor="end">车辆右侧 ↑</text></g>
    <path d="M${px(0)} 261v8 M${px(0)} 265H${px(L)} M${px(L)} 261v8" stroke="#a0b4b9" fill="none"/><text x="${(px(0)+px(L))/2}" y="282" text-anchor="middle" fill="#cddbd9" font-size="12">轴距 ${number(L)} mm</text></svg>`;
}
function init(section,bridge){
  const model=root.GodslayerWidebody,loads=root.GodslayerLoads,tires=root.GodslayerTires;
  const bodyKeys=['baseFront','baseRear','flareFront','flareRear'];
  const axleKeys=['front','rear'];
  const kindNames={ff:'前置前驱',fr:'前置后驱',awd:'前置四驱',mr:'中置后驱'};
  const comparison=key=>key==='baseline'||key==='candidate';
  const kindOf=key=>bridge.getKind?.(key)??key;
  const layoutName=key=>(comparison(key)?(key==='baseline'?'A':'B'):'旧版草案')+' · '+kindNames[kindOf(key)];
  section.classList.add('wb-studio');
  section.innerHTML=interfaceMarkup();
  const q=selector=>section.querySelector(selector),qa=selector=>Array.from(section.querySelectorAll(selector));
  const info=q('[data-wb-info]');
  function fieldBounds(k){
    if(k==='wheelbase')return root.GodslayerModel.limits.wheelbase;
    if(bodyKeys.includes(k))return model.bounds[k];
    return loads.limits[k]||tires.limits[k];
  }
  function currentValue(k,layout){
    if(k==='wheelbase')return bridge.getScenario(layout).wheelbase;
    return (bodyKeys.includes(k)?bridge.getBody(layout):bridge.getSetup(layout))[k];
  }
  function commit(k,value){
    const layout=bridge.getLayout(),[lo,hi]=fieldBounds(k);
    if(!Number.isFinite(value)||value<lo||value>hi){
      info.textContent=`可输入 ${number(lo)} 至 ${number(hi)} mm。`;render();return;
    }
    if(currentValue(k,layout)===value){render();return;}
    const patch=k==='wheelbase'?{wheelbase:value}:bodyKeys.includes(k)?{body:{[k]:value}}:{setup:{[k]:value}};
    const done=bridge.change(layout,patch);
    info.textContent=typeof done==='string'?done:done===false?'修改超出此布局的范围。':'已更新 '+layoutName(layout)+'。';
    render();
  }
  function render(){
    const key=bridge.getLayout(),s=bridge.getScenario(key),setup=bridge.getSetup(key),body=bridge.getBody(key),condition=bridge.getCondition();
    const native=comparison(key),kind=kindOf(key);
    for(const button of qa('[data-wb-layout]')){
      const slot=button.dataset.wbLayout;
      button.setAttribute('aria-pressed',String(slot===key));
      if(comparison(slot)&&bridge.getKind){
        button.textContent=(slot==='baseline'?'A 原车':'B 对照')+' · '+kindNames[kindOf(slot)];
      }
    }
    q('[data-wb-editing]').textContent='正在编辑 '+layoutName(key);
    q('[data-wb-layout-name]').textContent=layoutName(key);
    q('[data-wb-return]').hidden=!native||!bridge.openComparison;
    if(!native)q('[data-wb-legacy]').open=true;
    let r,problem='';
    try{
      if(!s||!setup||!body)throw new RangeError('当前方案缺少可用的底盘或布局数据。');
      r=model.calculate(s,setup,body,condition,key==='mr'?bridge.getPack(key):null,kind);
    }catch(error){
      if(!(error instanceof RangeError))throw error;
      problem=error.message;
    }
    const unavailable=q('[data-wb-unavailable]');
    unavailable.textContent=problem;
    unavailable.hidden=!problem;
    for(const name of ['.wb-grid','.wb-readout','.wb-method'])q(name).hidden=Boolean(problem);
    if(problem)return;
    q('[data-wb-plot]').innerHTML=planView(r,s.wheelbase,kind);
    for(const input of qa('[data-wb-field]')){
      const k=input.dataset.wbField,[min,max]=fieldBounds(k);
      input.min=min;input.max=max;input.value=currentValue(k,key);
    }
    q('[data-wb-source]').value=body.provenance;
    const keys=native?bridge.getGeometryOverrideKeys?.(key)||[]:[];
    for(const reset of qa('[data-wb-inherit]')){
      const field=reset.dataset.wbInherit,control=field==='provenance'?q('[data-wb-source]'):q(`[data-wb-field="${field}"]`);
      const overridden=keys.includes(field),scope=q(`[data-wb-field-scope="${field}"]`);
      scope.hidden=key!=='candidate';
      scope.textContent=overridden?'B 单独设置':'沿用 A';
      reset.hidden=!native||!bridge.resetGeometryField||!overridden;
      reset.textContent=key==='candidate'?'改为沿用 A':'恢复基准';
      reset.setAttribute('aria-label',control.getAttribute('aria-label')+'，'+reset.textContent);
    }
    const reference=native?bridge.getReferenceSetup?.(key):null;
    q('.wb-track-deltas').hidden=!reference;
    if(reference){
      q('[data-wb-reference]').textContent=key==='candidate'?'轮距变化（相对 A 原车）':'轮距变化（相对车辆档案）';
      for(const ax of axleKeys){
        const change=setup[ax+'Track']-reference[ax+'Track'],el=q(`[data-wb-track-delta="${ax}"]`);
        el.dataset.axleMm=String(change);el.dataset.sideMm=String(change/2);
        el.textContent=`整轴 ${signed(change,1)} mm · 每侧 ${signed(change/2,1)} mm`;
      }
    }
    for(const quick of qa('[data-wb-quick],[data-wb-quick40]')){
      const k=quick.dataset.wbQuick??quick.dataset.wbQuick40,increment=quick.hasAttribute('data-wb-quick40')?40:k.includes('Track')?20:10;
      quick.disabled=currentValue(k,key)+increment>fieldBounds(k)[1];
    }
    for(const k of axleKeys){
      const a=r[k],gap=q(`[data-wb-gap="${k}"]`),explain=q(`[data-wb-gap-state="${k}"]`);
      gap.textContent=signed(a.gap,1)+' mm';
      gap.parentElement.dataset.state=a.gap<0?'outside':a.gap===0?'flush':'inside';
      explain.textContent=a.gap<0?'胎外缘突出':a.gap===0?'胎外缘齐平':'胎外缘在轮眉内';
      q(`[data-wb-outer="${k}"]`).textContent=number(a.tireSpan);
      q(`[data-wb-arch="${k}"]`).textContent=number(a.archWidth);
      q(`[data-wb-transfer="${k}"]`).textContent=signed(r.loads[k+'LateralKg'],1);
    }
    const turn=condition.lateralG>0?'左转':condition.lateralG<0?'右转':'直线';
    q('[data-wb-condition]').textContent=`${native?'A、B 共用工况':'当前工况'}　制动 ${number(condition.brakeG,2)} g　·　${turn} ${number(Math.abs(condition.lateralG),2)} g`;
    q('[data-wb-transfer="brake"]').textContent=number(r.loads.frontTransferKg,1)+' kgf';
    q('[data-wb-shaft-row]').hidden=!r.shafts;
    q('[data-wb-shaft-note]').hidden=!r.shafts;
    q('[data-wb-shafts]').textContent=r.shafts?`左 ${number(r.shafts.leftMm,1)} / 右 ${number(r.shafts.rightMm,1)} mm`:'';
    const warning=q('[data-wb-warning]');
    const notes=[...(r.loads.warnings||[])];
    if(r.shafts?.warning)notes.push(r.shafts.warning);
    warning.textContent=notes.join(' ');warning.hidden=!notes.length;
    q('[data-wb-undo]').disabled=!bridge.canUndo();
  }
  for(const input of qa('[data-wb-field]')){
    input.addEventListener('change',()=>commit(input.dataset.wbField,input.valueAsNumber));
    input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();input.blur();}});
  }
  for(const b of qa('[data-wb-layout]'))b.addEventListener('click',()=>{bridge.selectLayout(b.dataset.wbLayout);info.textContent='';if(comparison(b.dataset.wbLayout))q('[data-wb-legacy]').open=false;render();});
  for(const b of qa('[data-wb-quick],[data-wb-quick40]'))b.addEventListener('click',()=>{
    const k=b.dataset.wbQuick??b.dataset.wbQuick40;
    commit(k,currentValue(k,bridge.getLayout())+(b.hasAttribute('data-wb-quick40')?40:k.includes('Track')?20:10));
  });
  for(const b of qa('[data-wb-inherit]'))b.addEventListener('click',()=>{
    const key=bridge.getLayout(),done=bridge.resetGeometryField(key,b.dataset.wbInherit);
    info.textContent=typeof done==='string'?done:done===false?'未能恢复基准。':key==='candidate'?'此项已恢复沿用 A。':'此项已恢复基准。';render();
  });
  const source=q('[data-wb-source]');
  source.addEventListener('change',()=>{
    const applied=bridge.change(bridge.getLayout(),{body:{provenance:source.value}});
    info.textContent=typeof applied==='string'?applied:applied===false?'尺寸来源未能保存。':'已更新原轮眉尺寸来源。';render();
  });
  q('[data-wb-undo]').addEventListener('click',()=>{bridge.undo();info.textContent='已撤销上次修改。';render();});
  q('[data-wb-return]').addEventListener('click',()=>bridge.openComparison(bridge.getLayout()));
  q('[data-wb-dynamics]').addEventListener('click',()=>bridge.openDynamics(bridge.getLayout()));
  render();
  return {render};
}
  root.GodslayerWidebodyUI=Object.freeze({init});
})(window);
