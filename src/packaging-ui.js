(function (root) {
  'use strict';
  const orientations = { transverse:'横置', longitudinal:'纵置' };
  const parts = { engine:'发动机', gearbox:'变速齿轮组及余部', differential:'主减与差速器' };
  const limits = { wall:'座舱后隔板', tail:'车尾边界', left:'左悬架禁入区', right:'右悬架禁入区' };
  const colors = { engine:'#fab373', gearbox:'#80bded', differential:'#d6a7e6' };
  const fixtureFields = {
    flangeX:'输出中心距后轴 x', flangeY:'输出中心横向 y', flangeSpan:'左右输出法兰间距',
    wallX:'座舱后隔板 x', tailX:'车尾边界 x', keepFrontX:'悬架禁入区前端 x',
    keepRearX:'悬架禁入区后端 x', keepInnerY:'禁入区内缘距中心线', keepOuterY:'禁入区外缘距中心线'
  };
  const envelopeFields = { length:'纵向外廓长', width:'横向外廓宽', dx:'外廓中心偏移 x', dy:'外廓中心偏移 y' };
  const nfmt=(v,d=0)=>Number(v).toLocaleString('zh-CN',{minimumFractionDigits:d,maximumFractionDigits:d});
  const clearance=v=>Math.abs(v)<.05&&v!==0?(v<0?'−<0.1':'+<0.1'):(v>0?'+':'')+nfmt(v,1);
  const clone=x=>JSON.parse(JSON.stringify(x));
  function field(path,text) {
    return `<label><span>${text}<small> mm</small></span><input type="number" step="any" data-pack-field="${path}" aria-label="${text}（毫米）"></label>`;
  }
  function provenance(path,text) {
    return `<label class="pk-source">${text}<select data-pack-source="${path}" aria-label="${text}"><option value="assumed">估算</option><option value="measured">实测</option></select></label>`;
  }
  function fieldsFixture(keys) { return keys.map(k=>field('fixture.'+k,fixtureFields[k])).join(''); }
  function head(title,tag){return `<div><div class="micro">${tag}</div><h2>${title}</h2></div>`;}
  function card(key) {
    return `<article class="pk-card" data-pack-card="${key}"><div class="pk-card-head"><div><h3>${orientations[key]}总成</h3><small data-pk-mode></small></div><span data-pk-badge></span></div>
      <div class="pk-plot" data-pk-plot></div><p class="pk-footnote" data-pk-stations></p><p class="pk-error" data-pk-error hidden></p>
      <div class="pk-results" data-pk-results><div class="pk-critical"><div><small>最小净距</small><strong data-pk-min></strong></div><span data-pk-critical></span></div>
      <table class="pk-clearance"><thead><tr><th>车身边界</th><th>最近部件</th><th>净距 mm</th></tr></thead><tbody>${Object.entries(limits).map(([id,text])=>`<tr data-pk-edge="${id}"><th>${text}</th><td></td><td></td></tr>`).join('')}</tbody></table>
      <div class="pk-metrics">${[['overhang','后轴之后的总成长度'],['front','整车前轴静载'],['inertia','整车横摆惯量']].map(([k,v])=>`<div><small>${v}</small><strong data-pk-metric="${k}"></strong></div>`).join('')}</div><div class="pk-cg"><small>整车质心 · x 自前轴向后 / y 自中线向右</small><strong data-pk-metric="cg"></strong></div></div></article>`;
  }
  function markup() {
    return `<div class="panel pk-intro"><div class="pk-intro-top">${head('后轴对齐 · 旧 B 中置后驱草案','REAR AXLE PACKAGING')}<div class="pk-actions"><button class="button" data-pack-widebody>调后轮距与宽体</button><button class="button" data-pack-jump="fixture">改车身边界</button><button class="button" data-pack-jump="envelope">改部件外廓</button></div></div>
      <p>两个方案共用 B 车的部件质量、后轮中心、差速器输出法兰和车身边界。后轮距取自 B 车工况，差速器安装形式取自 B 车动力总成。</p>
      <div class="pk-facts"><span>轴距 <b data-pack-base="L"></b></span><span>后轮距 <b data-pack-base="track"></b></span><span>共同半轴投影 <b data-pack-base="shafts"></b></span></div></div>
      <div class="pk-legend" aria-label="图例"><span style="--pk-ink:#fab373">发动机</span><span style="--pk-ink:#80bded">变速齿轮组及余部</span><span style="--pk-ink:#d6a7e6">主减与差速器</span><span style="--pk-ink:#6ddfd0">目标半轴</span><span class="pk-hatch">悬架禁入区</span><small>同一比例 · 俯视 · 车头向左</small></div>
      <div class="pk-pair">${Object.keys(orientations).map(card).join('')}</div>
      <p class="pk-footnote" data-pack-assumptions></p>
      <details class="pk-method"><summary>尺寸来源与换向方法</summary><div><p data-pack-vehicle-source></p><p>总成外廓、后舱边界和输出法兰位置的示例值均为概念估算。下方可录入实测值并标记来源。</p><p>纵置描述曲轴方向，齿轮组可布置在发动机前方或后方。718 六速手动的结构参考把差速输出放在发动机与主齿轮组之间，可在「动力总成」的 B 方案套用。图上的蓝、紫区域在共壳模式下合为一个变速驱动桥，分别用于部件占位与质量核算。<a href="https://www.design911.co.uk/diagrams/d/46192/0/" target="_blank" rel="noopener">982 六速手动总成图 ↗</a> · <a href="https://www.design911.co.uk/diagrams/d/46194/0/" target="_blank" rel="noopener">差速器与法兰 ↗</a></p><p>换向时按 B 车的安装形式重排齿轮组，随后把动力总成整体移至目标法兰。若采用独立差速器，比较会保留其相对发动机的位置。</p></div></details>
      <div class="pk-editors"><details class="panel pk-section" data-pack-section="fixture"><summary>后轴基准与车身边界</summary>
      <div class="pk-section-body"><p>本页 x 以<strong>后轴</strong>为零，向车尾为正；y 以车辆中心线为零，向车辆右侧为正。左右悬架禁入区镜像布置。</p>
      <h4>目标半轴几何</h4><div class="pk-fields">${fieldsFixture(['flangeX','flangeY','flangeSpan'])}</div><h4>共同车身边界</h4><div class="pk-fields">${fieldsFixture(['wallX','tailX','keepFrontX','keepRearX','keepInnerY','keepOuterY'])}</div>${provenance('fixture','基准与边界来源')}</div></details>
      <details class="panel pk-section" data-pack-section="envelope"><summary>两套总成的外廓尺寸</summary><div class="pk-section-body">
      <p>输入部件装车后的纵、横向整体尺寸；偏移量从该件质心量至外廓矩形中心。切换方案可分别填写横置和纵置数据。</p>
      <div class="pk-selectors"><label>布置<select data-pack-orientation><option value="transverse">横置</option><option value="longitudinal">纵置</option></select></label><label>部件<select data-pack-part>${Object.entries(parts).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label></div>
      <div class="pk-fields">${Object.entries(envelopeFields).map(([k,v])=>field('envelope.'+k,v)).join('')}</div>${provenance('envelope','此部件外廓来源')}</div></details></div>
      <div class="pk-controls"><button class="button quiet" data-pack-reset>恢复示例尺寸</button><button class="button quiet" data-pack-undo>撤销上次修改</button><small data-pack-info role="status" aria-live="polite"></small></div>`;
  }

  function collectFrame(result) {
    const f=result.fixture;
    const xs=[f.wallX,f.tailX,f.axleX],ys=[];
    const addRect=b=>{xs.push(b.xMin,b.xMax);ys.push(b.yMin,b.yMax);};
    Object.values(f.keepouts).forEach(addRect);
    for(const k of ['wheelLeft','wheelRight','outputLeft','outputRight']) {xs.push(f[k].x);ys.push(f[k].y);}
    for(const k of Object.keys(orientations)){if(!result[k].error)Object.values(result[k].boxes).forEach(addRect);}
    const xmin=Math.min(...xs)-120,xmax=Math.max(...xs)+120,ymax=Math.max(...ys.map(Math.abs))+100;
    const scale=Math.min(448/(xmax-xmin),232/(2*ymax));
    return {scale,px:x=>260+(x-(xmin+xmax)/2)*scale,py:y=>145-y*scale};
  }

  // All geometry, including both variants' envelopes, uses one common scale.
  function plot(key,variant,f,frame) {
    const {px,py,scale}=frame;
    function rectangle(b,style,caption) {
      return `<rect x="${px(b.xMin)}" y="${py(b.yMax)}" width="${(b.xMax-b.xMin)*scale}" height="${(b.yMax-b.yMin)*scale}" ${style}><title>${caption}</title></rect>`;
    }
    function segment(a,b,style){return `<path d="M${px(a.x)} ${py(a.y)} L${px(b.x)} ${py(b.y)}" ${style}/>`;}
    function dot(p,rad,style){return `<circle cx="${px(p.x)}" cy="${py(p.y)}" r="${rad}" ${style}/>`;}
    function vertical(x,stroke,dash=''){return `<line x1="${px(x)}" x2="${px(x)}" y1="24" y2="268" stroke="${stroke}" stroke-width="1.5" stroke-dasharray="${dash}"/>`;}
    const id='pk-'+key;
    let drawing=`<rect width="520" height="290" fill="#12242a"/><defs><pattern id="${id}-grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" stroke="#274048" fill="none" stroke-width=".7"/></pattern><pattern id="${id}-keep" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="7" height="7" fill="#493a3a" fill-opacity=".75"/><path d="M0 0V7" stroke="#ad7777" stroke-width="2"/></pattern></defs><rect width="520" height="290" fill="url(#${id}-grid)"/>`;
    drawing+=`<rect x="${px(f.wallX)}" y="24" width="${(f.tailX-f.wallX)*scale}" height="244" fill="#c3d3ca" fill-opacity=".04"/><path d="M15 ${py(0)}H505" stroke="#58737c" stroke-dasharray="6 5"/>`;
    drawing+=vertical(f.wallX,'#edc09e')+vertical(f.tailX,'#edc09e')+vertical(f.axleX,'#93aeb8','5 4');
    for(const k of ['left','right'])drawing+=rectangle(f.keepouts[k],`fill="url(#${id}-keep)" stroke="#bb8987" stroke-width="1"`,limits[k]);
    if(!variant.error) {
      for(const part of Object.keys(parts)){
        const b=variant.boxes[part],c=colors[part];
        drawing+=rectangle(b,`fill="${c}" fill-opacity=".21" stroke="${c}" stroke-width="2"`,parts[part]+'外廓');
        drawing+=dot(variant.centres[part],2.4,`fill="${c}" stroke="#13252a" stroke-width=".7"`);
      }
    }
    for(const side of ['Left','Right']){
      const wheel=f['wheel'+side],flange=f['output'+side];const cx=px(wheel.x),cy=py(wheel.y);
      drawing+=segment(wheel,flange,'stroke="#78ddd1" stroke-width="2"')+dot(flange,3.5,'fill="#10292c" stroke="#78ddd1" stroke-width="2"');
      drawing+=`<path d="M${cx-5} ${cy}h10 M${cx} ${cy-5}v10" stroke="#f5f0df" stroke-width="2"/><circle cx="${cx}" cy="${cy}" r="6" stroke="#f5f0df" fill="none"/><text x="${cx+9}" y="${cy+3}" fill="#e3e0d3" font-size="10">${side==='Left'?'左':'右'}后轮心</text>`;
    }
    // At narrow or extreme fixture spans, stagger end labels in two rows.
    const close=Math.abs(px(f.wallX)-px(f.tailX))<83;
    drawing+=`<g fill="#dfd4c3" font-size="11" text-anchor="middle"><text x="${px(f.wallX)}" y="16">座舱后隔板</text><text x="${px(f.tailX)}" y="${close?34:16}">车尾边界</text><text x="${px(f.axleX)}" y="283" fill="#b0c4c9">后轴 x = 0</text></g><text x="9" y="148" fill="#b0c4c9" font-size="11">← 车头</text>`;
    const step=scale*200<=110?200:100;
    drawing+=`<path d="M16 266v4h${step*scale}v-4" fill="none" stroke="#a6b9be"/><text x="16" y="282" fill="#a6b9be" font-size="10">${step} mm</text>`;
    return `<svg viewBox="0 0 520 290" role="img" aria-label="${orientations[key]}动力总成相对后轴、半轴、后隔板及悬架的位置">${drawing}</svg>`;
  }
  function init(section,bridge) {
    const model=root.GodslayerPackaging;
    section.classList.add('pk-studio');
    section.innerHTML=markup();
    const q=(s,el=section)=>el.querySelector(s), qa=(s,el=section)=>Array.from(el.querySelectorAll(s));
    const fieldGroup=q('[data-pack-section="envelope"] .pk-fields');
    fieldGroup.insertAdjacentHTML('afterend','<div class="pk-offset" hidden><h4>差速器质心到法兰中点</h4><div class="pk-fields">'+field('offset.dx','法兰中点偏移 x')+field('offset.dy','法兰中点偏移 y')+'</div></div>');
    const chooseOrientation=q('[data-pack-orientation]'),choosePart=q('[data-pack-part]');
    const status=q('[data-pack-info]');
    const vehicleSource=q('[data-pack-vehicle-source]');
    const sourceLink=document.createElement('a');
    sourceLink.href='https://car.autohome.com.cn/config/spec/7864.html';
    sourceLink.target='_blank';
    sourceLink.rel='noopener';
    sourceLink.textContent='207 原车参数 ↗';
    const sourceKeys=Object.keys(parts);
    const sourceFlag=(cfg,key,part)=>cfg.provenance?.[key]?.[part]==='measured'?'实测':'估算';
    function updateCard(key,v,f,view,cfg){
      const el=q('[data-pack-card="'+key+'"]');
      q('[data-pk-plot]',el).innerHTML=plot(key,v,f,view);
      const result=q('[data-pk-results]',el),err=q('[data-pk-error]',el),badge=q('[data-pk-badge]',el);
      result.hidden=!!v.error;err.hidden=!v.error;
      const stations=q('[data-pk-stations]',el);
      stations.hidden=!!v.error || key!=='longitudinal';
      if(v.error){err.textContent=v.error;badge.textContent='超出布局范围';badge.dataset.state='bad';q('[data-pk-mode]',el).textContent='';return;}
      const mechanism=v.scenario.powertrain;
      const trans=key==='transverse';
      const distance=trans?v.centres.gearbox.y-v.centres.engine.y:v.centres.gearbox.x-v.centres.engine.x;
      const relative=Math.abs(distance)<.1?(trans?'与发动机同横向位置':'与发动机同纵向位置'):trans?(distance<0?'位于发动机左侧':'位于发动机右侧'):(distance<0?'位于发动机前方':'位于发动机后方');
      q('[data-pk-mode]',el).textContent='齿轮组'+relative+' · '+(mechanism.differentialMount==='integrated'?'主减与差速器共壳':'独立差速器');
      if(!stations.hidden) {
        const short={engine:'发动机',gearbox:'齿轮组',differential:'主减与差速器'};
        const locations=Object.keys(short).map(id=>({id,x:v.centres[id].x-f.axleX})).sort((a,b)=>a.x-b.x);
        stations.textContent='质心距后轴（前负、后正）　'+locations.map(({id,x})=>short[id]+' '+(x>0?'+':'')+nfmt(x,1)+' mm').join('　·　');
      }
      const minimum=Math.min(...Object.values(v.clearances));
      const tight=Object.keys(limits).filter(k=>Math.abs(v.clearances[k]-minimum)<1e-8);
      const estimated=sourceKeys.some(k=>sourceFlag(cfg,key,k)==='估算')||cfg.provenance?.fixture!=='measured';
      badge.textContent=(estimated?'估算 · ':'')+(minimum<0?'投影重叠':minimum===0?'接触边界':'投影有余量');
      badge.dataset.state=minimum<0?'bad':minimum===0?'border':'ok';
      const amount=q('[data-pk-min]',el);amount.textContent=clearance(minimum)+' mm';amount.dataset.state=badge.dataset.state;
      q('[data-pk-critical]',el).textContent=tight.map(k=>parts[v.limitingParts[k]]+' / '+limits[k]).join('、');
      for(const [id] of Object.entries(limits)){
        const row=q('[data-pk-edge="'+id+'"]',el),cells=qa('td',row),vmm=v.clearances[id];
        cells[0].textContent=parts[v.limitingParts[id]]||'—';
        cells[1].textContent=clearance(vmm);row.dataset.overlap=String(vmm<0);
      }
      q('[data-pk-metric="overhang"]',el).textContent=nfmt(v.overhang,1)+' mm';
      q('[data-pk-metric="front"]',el).textContent=nfmt(v.metrics.frontPct,2)+'%';
      q('[data-pk-metric="inertia"]',el).textContent=nfmt(v.metrics.yawInertia,1)+' kg·m²';
      q('[data-pk-metric="cg"]',el).textContent='('+nfmt(v.metrics.cgX,1)+', '+nfmt(v.metrics.cgY,1)+') mm';
    }
    function render() {
      const s=bridge.getScenario(),track=bridge.getTrack(),cfg=bridge.getConfig(),r=model.compare(s,track,cfg);
      const vehicle=bridge.getVehicle?.();
      if (!vehicle || vehicle.kind==='207') {
        vehicleSource.replaceChildren('207 模板的原车参考为国产 2010 款东风标致 207 两厢 1.4L 手动，轴距 2,450 mm，前轮距 1,440 mm，后轮距 1,430 mm。图表采用当前 B 方案的参数。', sourceLink);
      } else {
        vehicleSource.textContent='自定义车辆「'+vehicle.name+'」的轴距与轮距取自车辆定义及后续方案修改。图表采用当前 B 方案的参数。';
      }
      const f=r.fixture,view=collectFrame(r),o=chooseOrientation.value,part=choosePart.value;
      for(const k of Object.keys(orientations))updateCard(k,r[k],f,view,cfg);
      q('[data-pack-base="L"]').textContent=nfmt(s.wheelbase)+' mm';
      q('[data-pack-base="track"]').textContent=nfmt(track)+' mm';
      const span=(side)=>Math.hypot(f['output'+side].x-f['wheel'+side].x,f['output'+side].y-f['wheel'+side].y);
      q('[data-pack-base="shafts"]').textContent='左 '+nfmt(span('Left'))+' / 右 '+nfmt(span('Right'))+' mm';
      q('[data-pack-assumptions]').textContent=(f.warning?f.warning+' ':'')+'净距为俯视投影。正值为间隔，零为相切，负值为重叠；真实干涉还取决于高度、运动行程与所需装配余量。';
      q('.pk-offset').hidden=part!=='differential';
      for(const el of qa('[data-pack-field]')) {
        const [group,k]=el.dataset.packField.split('.');
        const obj=group==='fixture'?cfg.fixture:group==='envelope'?cfg.envelopes[o][part]:cfg.flangeOffsets?.[o];
        const lim=group==='fixture'?model.fixtureLimits[k]:group==='envelope'?model.envelopeLimits[k]:model.flangeOffsetLimits[k];
        if(lim){el.min=lim[0];el.max=lim[1];}
        el.value=String(obj?.[k]??0);
      }
      for(const el of qa('[data-pack-source]'))el.value=el.dataset.packSource==='fixture'?cfg.provenance.fixture:cfg.provenance[o][part];
      q('[data-pack-undo]').disabled=!bridge.canUndo();
    }
    function write(el) {
      const cfg=clone(bridge.getConfig()),o=chooseOrientation.value,part=choosePart.value;
      if(el.hasAttribute('data-pack-source')) {
        if(el.dataset.packSource==='fixture')cfg.provenance.fixture=el.value;
        else cfg.provenance[o][part]=el.value;
      } else {
        const [group,k]=el.dataset.packField.split('.'),v=el.valueAsNumber;
        if(!Number.isFinite(v)||v<Number(el.min)||v>Number(el.max)){status.textContent='请输入 '+el.min+' 至 '+el.max+' mm 之间的数值。';render();return;}
        const target=group==='fixture'?cfg.fixture:group==='envelope'?cfg.envelopes[o][part]:cfg.flangeOffsets[o];
        target[k]=v;
      }
      if(!model.validate(cfg)||bridge.changeConfig(cfg)===false){status.textContent='修改未生效。确认前界小于后界、内缘小于外缘，且所有尺寸均在可用范围内。';}
      else status.textContent='尺寸与两种布置已同步更新。';
      render();
    }
    for(const el of qa('[data-pack-field], [data-pack-source]')){
      el.addEventListener('change',()=>write(el));
      if(el.tagName==='INPUT')el.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();el.blur();}});
    }
    for(const el of [choosePart,chooseOrientation])el.addEventListener('change',()=>{status.textContent='';render();});
    for(const b of qa('[data-pack-jump]'))b.addEventListener('click',()=>{
      const d=q('[data-pack-section="'+b.dataset.packJump+'"]');d.open=true;d.scrollIntoView({block:'start'});q('summary',d).focus({preventScroll:true});
    });
    q('[data-pack-widebody]').addEventListener('click',()=>bridge.openWidebody());
    q('[data-pack-reset]').addEventListener('click',()=>{bridge.changeConfig(model.defaults());status.textContent='已恢复示例尺寸与估算标记。';render();});
    q('[data-pack-undo]').addEventListener('click',()=>{bridge.undo();status.textContent='已撤销上次修改。';render();});
    render();
    return {render};
  }
  root.GodslayerPackagingUI=Object.freeze({init});
})(typeof window==='undefined'?globalThis:window);
