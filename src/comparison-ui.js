(function comparisonStudio(root){
  'use strict';
  const slots={baseline:{key:'ff',code:'A',name:'原车'},candidate:{key:'mr',code:'B',name:'对照'}};
  const kinds={ff:'前置前驱',fr:'前置后驱',awd:'前置四驱',mr:'中置后驱'};
  const route={
    ff:'发动机 → 变速箱 → 前差速器 → 前轮',
    fr:'发动机 → 变速箱 → 传动轴 → 后差速器 → 后轮',
    awd:'前差速器 → 前轮　｜　分动机构 → 传动轴 → 后差速器 → 后轮',
    mr:'中置发动机 → 纵置变速箱 → 后差速器 → 后轮'
  };
  const numeric=(x,d=1)=>Number.isFinite(x)?(Math.abs(x)<.5*10**(-d)?0:x).toLocaleString('zh-CN',{minimumFractionDigits:d,maximumFractionDigits:d}):'—';
  function flowText(kind,scenario){
    const text='动力传递　'+route[kind];
    if(kind!=='mr')return text;
    const diff=scenario.components.find(p=>p.id==='differential'),gear=scenario.components.find(p=>p.id==='gearbox');
    const station=(value,datum)=>Math.abs(value)<.05?'与'+datum+'纵向齐平':'在'+datum+(value>0?'后':'前')+' '+Number(Math.abs(value).toFixed(1))+' mm';
    return text+'。差速器质心'+station(diff.x-scenario.wheelbase,'后轴')+'，齿轮组质心'+station(gear.x-diff.x,'差速器')+'。';
  }
  function init(section,bridge){
    const cards={};
    for(const [side,slot] of Object.entries(slots)){
      const el=section.querySelector(`[data-layout="${slot.key}"]`);
      const heading=el.querySelector('.card-heading'),svg=el.querySelector('svg'),code=el.querySelector('.card-code'),name=el.querySelector('.card-name'),edit=el.querySelector('.edit-car');
      const initial={code:code.textContent,name:name.textContent};
      const chooser=document.createElement('div');chooser.className='cmp-selector';
      chooser.innerHTML=`<label><span>${slot.name}驱动布局</span><select data-cmp-kind="${side}" aria-label="${slot.code} 方案${slot.name}驱动布局"></select></label><div class="cmp-actions"><button type="button" class="cmp-tool" data-cmp-widebody="${side}" aria-label="调整 ${slot.code} ${slot.name}的轮距与宽体">调轮距与宽体</button>${side==='candidate'?'<button class="cmp-copy" type="button" data-cmp-copy aria-label="复制 A 到 B，包括架构、部件与底盘设定">复制 A 到 B</button><a class="cmp-detail" href="#estimate-impact">估算影响 ↓</a>':''}<button class="cmp-detail" data-cmp-details="${side}" type="button">架构明细 ↗</button></div>`;
      heading.after(chooser);
      const select=chooser.querySelector('select');
      select.replaceChildren(...Object.entries(kinds).map(([k,n])=>new Option(k.toUpperCase()+' · '+n,k)));
      const flow=document.createElement('div');flow.className='cmp-flow';flow.dataset.cmpFlow=side;
      el.querySelector('.drawing').after(flow);
      const note=document.createElement('p');note.className='cmp-feedback';note.setAttribute('role','status');note.setAttribute('aria-live','polite');note.hidden=true;
      chooser.after(note);
      const values=Array.from(el.querySelectorAll('.card-metrics strong span'));
      ['frontPct','rearPct','yawInertia'].forEach((k,i)=>values[i].dataset.cmpMetric=k);
      const ends=Array.from(el.querySelectorAll('.axle-label>span'));
      ends.forEach((span,i)=>span.dataset.cmpMetric=i?'rearKg':'frontKg');
      cards[side]={el,svg,code,name,edit,chooser,select,flow,note,initial,values,ends,fill:el.querySelector('.bar-fill'),caption:el.querySelector('.geometry-caption')};
      select.addEventListener('change',()=>{
        const result=bridge.changeKind(side,select.value);
        const message=typeof result==='string'?result:result===false?'此布局与当前校准值不兼容。':'';
        note.dataset.state='error';note.textContent=message;note.hidden=!message;render(true);
      });
      chooser.querySelector('[data-cmp-details]').addEventListener('click',()=>bridge.openDetails(side));
      const openWidebody=chooser.querySelector('[data-cmp-widebody]');
      openWidebody.hidden=!bridge.openWidebody;
      openWidebody.onclick=()=>bridge.openWidebody(side);
      if(side==='candidate')chooser.querySelector('[data-cmp-copy]').addEventListener('click',()=>{
        const result=bridge.copyBaseline(),failed=typeof result==='string'||result===false;
        note.dataset.state=failed?'error':'ok';
        note.textContent=failed?(typeof result==='string'?result:'未能复制，请核对当前布局。'):'A 的架构、部件与底盘设定已复制到 B。';
        note.hidden=false;render(true);
      });
    }
    function caption(el,m,setup){
      const metric=(key,n)=>{const span=document.createElement('b');span.dataset.cmpMetric=key;span.textContent=numeric(n);return span;};
      const tracks=document.createElement('span');tracks.className='cmp-track-caption';
      tracks.append('前轮距 ',metric('frontTrack',setup?.frontTrack),' mm　·　后轮距 ',metric('rearTrack',setup?.rearTrack),' mm');
      const loads=document.createElement('a');loads.href='#comparison-track-loads';loads.textContent='对照轮荷 ↓';tracks.append('　',loads);
      el.replaceChildren('总质量 ',metric('mass',m?.mass),' kg　·　CG (x, y, z) = (',metric('cgX',m?.cgX),', ',metric('cgY',m?.cgY),', ',metric('cgZ',m?.cgZ),') mm',tracks);
    }
    function render(enabled=true,projected=null){
      if(!enabled){
        for(const c of Object.values(cards)){
          c.chooser.hidden=true;c.flow.hidden=true;c.note.hidden=true;c.el.removeAttribute('data-cmp-architecture');
          c.code.textContent=c.initial.code;c.name.textContent=c.initial.name;
        }
        return;
      }
      const cfg=bridge.getState(),result=projected||bridge.getComparison(),active=bridge.getActive();
      for(const [side,slot] of Object.entries(slots)){
        const c=cards[side],kind=cfg[side],b=result[side],m=b?.metrics,selected=active===slot.key||active===side;
        c.chooser.hidden=false;c.flow.hidden=false;c.select.value=kind;c.el.dataset.cmpArchitecture=kind;c.el.dataset.active=String(selected);
        c.code.textContent='LAYOUT '+slot.code+' / '+kind.toUpperCase();c.name.textContent=kinds[kind];
        c.edit.textContent=selected?'编辑中':'编辑方案';c.edit.setAttribute('aria-pressed',String(selected));
        [m?.frontPct,m?.rearPct,m?.yawInertia].forEach((v,i)=>{c.values[i].textContent=numeric(v);});
        c.fill.style.width=Math.max(0,Math.min(100,m?.frontPct??0))+'%';
        c.ends[0].textContent='前轴 '+numeric(m?.frontKg)+' kg';c.ends[1].textContent='后轴 '+numeric(m?.rearKg)+' kg';
        caption(c.caption,m,b?.setup);
        if(!b?.scenario){
          c.svg.replaceChildren();c.svg.setAttribute('viewBox','0 0 600 300');c.svg.setAttribute('aria-label','当前布局无法计算');
          const text=document.createElementNS('http://www.w3.org/2000/svg','text');
          text.setAttribute('x','300');text.setAttribute('y','150');text.setAttribute('text-anchor','middle');text.setAttribute('fill','#e7c5aa');text.textContent='当前布局无法计算';c.svg.append(text);
          c.flow.textContent=result.error||'请核对质量与安装坐标。';continue;
        }
        c.flow.textContent=flowText(kind,b.scenario);
        root.GodslayerDrawing.render(c.svg,b.scenario,selected?bridge.getPart():null,kind,kind==='ff'?b.setup.frontTrack:b.setup.rearTrack,{
          setup:b.setup,body:bridge.getBody(side),transmission:bridge.getTransmission(kind)
        });
        c.svg.setAttribute('aria-label',slot.code+' 方案'+slot.name+' · '+kind.toUpperCase()+' '+kinds[kind]+'布局俯视图。车头向左，CG 标示整车质心。'+c.flow.textContent);
      }
    }
    return {render};
  }
  root.GodslayerComparisonUI=Object.freeze({init});
})(window);
