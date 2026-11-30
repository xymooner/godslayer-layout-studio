(function modsUI(root) {
  'use strict';
  const layouts = {original:'原车', ff:'当前 A 方案 · 前驱', mr:'当前 B 方案 · 后驱'};
  const modes = {body:'只改宽体', unsprung:'只改簧下质量', combined:'组合'};
  const fields = [
    {label:'轮眉外扩', unit:'mm / 侧', key:'Flare', group:'body'},
    {label:'簧下质量', unit:'kg / 轮', key:'Unsprung', group:'unsprung'},
    {label:'整轴轮距', unit:'mm', key:'Track', group:'combined'},
    {label:'标称胎宽', unit:'mm / 轮', key:'Tire', group:'combined'}
  ];
  const groups = [
    ['轮眉覆盖与质量', [
      ['frontGap','前轮眉单侧余量','mm', r => r.front.gap],
      ['rearGap','后轮眉单侧余量','mm', r => r.rear.gap],
      ['mass','整车总质量','kg', r => r.loads.mass],
      ['frontUnsprung','前轴簧下总质量','kg', r => r.frontUnsprungKg],
      ['rearUnsprung','后轴簧下总质量','kg', r => r.rearUnsprungKg]
    ]],
    ['载荷转移', [
      ['frontLateral','前轴向右转移','kgf', r => r.loads.frontLateralKg],
      ['rearLateral','后轴向右转移','kgf', r => r.loads.rearLateralKg],
      ['brake','制动时向前轴转移','kgf', r => r.loads.frontTransferKg]
    ]],
    ['当前工况的车轮法向载荷', [
      ['fl','左前轮','kgf', r => r.loads.wheels.fl], ['fr','右前轮','kgf', r => r.loads.wheels.fr],
      ['rl','左后轮','kgf', r => r.loads.wheels.rl], ['rr','右后轮','kgf', r => r.loads.wheels.rr]
    ]]
  ];
  const geometry = ['front','rear'].flatMap((axle,i) =>
    [['Track','轮距','track'],['Tire','标称胎宽','tireWidth'],['Arch','轮眉外唇总宽','archWidth']].map(([id,text,key]) =>
      [axle+id, (i?'后':'前')+text, 'mm', r => r[axle][key]]));
  const metrics = groups.flatMap(group => group[1]).concat(geometry);
  const format = (n, digits=2) => Number(n).toLocaleString('zh-CN',{maximumFractionDigits:digits});
  const cleanDelta = n => Math.abs(n) < 1e-9 ? 0 : n;
  function valueText(n, sign=false) {
    if (!Number.isFinite(n)) return '—';
    n = cleanDelta(n);
    const prefix = n < 0 ? '−' : sign && n > 0 ? '+' : '';
    const value = Math.abs(n);
    return prefix + (value && value < .005 ? '<0.01' : format(value));
  }
  function dataRow([key,label,unit]) {
    return `<tr><th scope="row">${label} <small>${unit}</small></th>${['before','after','delta'].map(col =>
      `<td data-mod-metric="${key}" data-mod-col="${col}"></td>`).join('')}</tr>`;
  }
  const columns = '<thead><tr><th scope="col">指标</th><th scope="col">改装前</th><th scope="col">改装后</th><th scope="col">变化量</th></tr></thead>';
  function interfaceMarkup() {
    const fieldRows=fields.map(f => `<tr data-mod-group="${f.group}"><th scope="row">${f.label}<small>${f.unit}</small></th>${['front','rear'].map((end,i) =>
      `<td><input type="number" step="any" inputmode="decimal" aria-label="${i?'后轴':'前轴'}${f.label}改变量，${f.unit}" data-mod-field="${end+f.key}"></td>`).join('')}</tr>`).join('');
    return `<header class="mod-head"><div><div class="micro">BEFORE / AFTER</div><h2>改装前后</h2></div>
      <div class="mod-switch" role="group" aria-label="选择改装前的布局">${Object.entries(layouts).map(([k,v])=>`<button type="button" data-mod-layout="${k}">${v}</button>`).join('')}</div></header>
      <div class="mod-deck"><section class="panel mod-controls"><h3>改什么？</h3>
        <div class="mod-switch mod-modes" role="group" aria-label="选择改装项目">${Object.entries(modes).map(([k,v])=>`<button type="button" data-mod-mode="${k}">${v}</button>`).join('')}</div>
        <table class="mod-fields"><thead><tr><th scope="col">改变量</th><th scope="col">前轴</th><th scope="col">后轴</th></tr></thead><tbody>${fieldRows}</tbody></table>
        <p class="mod-note" data-mod-instruction></p>
        <div class="mod-actions"><button type="button" class="button" data-mod-example></button><button type="button" class="button quiet" data-mod-reset>全部归零</button><button type="button" class="button quiet" data-mod-undo>撤销</button></div>
        <p class="mod-feedback" role="status" aria-live="polite" data-mod-status></p></section>
        <section class="mod-summary" aria-label="同车对照摘要"><div class="mod-summary-head"><h3>同车对照</h3><span data-mod-reference></span></div>
          <p>改装前后沿用所选布局的动力总成与工况。簧下质量改量按每轮填写。</p>
          <div class="mod-primary">${[['frontGap','前轮眉余量变化','mm / 侧'],['rearGap','后轮眉余量变化','mm / 侧'],['mass','整车质量变化','kg']].map(([k,t,u])=>`<div><small>${t}</small><strong data-mod-primary="${k}">—</strong><span>${u}</span></div>`).join('')}</div>
          <div class="mod-condition"><span data-mod-condition></span><button type="button" data-mod-dynamics>编辑工况与底盘 ↗</button><button type="button" data-mod-architecture>原车与移植 ↗</button></div></section></div>
      <p class="mod-problem" data-mod-error role="alert" hidden></p><p class="mod-problem" data-mod-warnings hidden></p>
      <section class="panel mod-readout"><h3>改装结果</h3>
        <section class="mod-wheel-hop" data-mod-wheel-hop hidden><h4>轮跳固有频率变化（简化估算）</h4>
          <div><span>前轴 <b data-mod-hop="front">—</b></span><span>后轴 <b data-mod-hop="rear">—</b></span></div>
          <p>将车身视作固定，假设改装前后轮胎与悬架的等效垂向刚度相同。无阻尼轮跳固有频率与簧下质量的平方根成反比，因此只用质量比即可估算频率变化。数值上升表示振动更快，抓地力、阻尼表现与圈速仍需各自的数据。<a href="https://publications.lib.chalmers.se/records/fulltext/240882/240882.pdf" target="_blank" rel="noopener">四分之一车模型 ↗</a></p></section>
        <table class="mod-table" aria-label="同一台车在相同工况下的改装前后数值">${columns}${groups.map(([title,rows])=>
        `<tbody><tr class="mod-section"><th scope="rowgroup" colspan="4">${title}</th></tr>${rows.map(dataRow).join('')}</tbody>`).join('')}</table>
        <details class="mod-details"><summary>查看轮距、胎宽与轮眉总宽</summary><table class="mod-table" aria-label="改装前后的轮胎与轮眉尺寸">${columns}<tbody>${geometry.map(dataRow).join('')}</tbody></table></details>
      </section>
      <details class="mod-method"><summary>这组数据能说明什么？</summary>
        <p>轮眉余量是静态直轮状态下，单侧轮眉外唇与轮胎外缘之间的水平距离。正值表示胎外缘位于轮眉内侧，负值表示突出。轮眉外扩与轮胎加宽均按左右对称输入，轮距改变量指两轮心间距的总变化。</p>
        <p>簧下改量按每轮输入，同一车轴的左右轮各加减一次，整车质量随之改变。本页仅改轮眉时，外覆盖件的质量和空气动力保持原设定。轮距及胎宽变化带来的零件增减重需另填入相应质量项。</p>
        <p>向右转移为正，向左转移为负。kgf 表示车轮反力除以标准重力加速度的等效读数。四轮接地模型只计算当前工况的准静态反力。预测颠簸贴地性、抓地极限或圈速，还需悬架运动、轮胎特性与行驶数据。</p>
      </details>`;
  }

  function allowedRange(field, end, state) {
    const isFront=end==='front';
    if (field==='Flare') {
      const key=isFront?'flareFront':'flareRear';
      return root.GodslayerWidebody.bounds[key].map(v => v-state.body[key]);
    }
    if (field==='Unsprung') {
      const baseline=state.scenario.components.find(c => c.id===end+'Axle').mass;
      return root.GodslayerModel.limits.mass.map(v => (v-baseline)/2);
    }
    const key=field==='Track'?end+'Track':isFront?'widthF':'widthR';
    const absolute=(field==='Track'?root.GodslayerLoads:root.GodslayerTires).limits[key];
    return absolute.map(v => v-state.setup[key]);
  }

  function init(section,bridge) {
    const model=root.GodslayerMods;
    section.classList.add('mod-studio');
    section.innerHTML=interfaceMarkup();
    const q=s=>section.querySelector(s), qa=s=>Array.from(section.querySelectorAll(s));
    const getState=()=>{
      const layout=bridge.getLayout();
      return {layout, kind:bridge.getKind?.(layout)??layout, error:bridge.getError?.(layout)??'',
        scenario:bridge.getScenario(layout), setup:bridge.getSetup(layout), body:bridge.getBody(layout),
        condition:bridge.getCondition(), pack:bridge.getPack(), cfg:bridge.getMods(layout)??model.defaults()};
    };
    const compare=(s,cfg)=>s.error||!s.scenario||!s.setup||!s.body
      ? {before:null, after:null, error:s.error||'原车基准暂不可用，请在「原车与移植」核对车辆参数。'}
      : model.compare(s.scenario,s.setup,s.body,s.condition,s.pack,s.kind,cfg);
    const status=q('[data-mod-status]');
    const exampleLabel={body:'示例 · 每侧轮眉 +10 mm',unsprung:'示例 · 每轮减重 1 kg',combined:'示例 · 轮眉 +10 mm，每轮 −1 kg'};
    function exampleFor(cfg) {
      const next={...cfg};
      if (cfg.mode!=='unsprung') next.frontFlare=next.rearFlare=10;
      if (cfg.mode!=='body') next.frontUnsprung=next.rearUnsprung=-1;
      if (cfg.mode==='combined') next.frontTrack=next.rearTrack=next.frontTire=next.rearTire=0;
      return next;
    }
    function updateInputs(s) {
      for (const b of qa('[data-mod-layout]')) {
        const key=b.dataset.modLayout;
        b.setAttribute('aria-pressed',String(key===s.layout));
        b.textContent=bridge.getLayoutName?.(key)??layouts[key];
        b.hidden=key==='original'&&!bridge.getKind;
      }
      for (const b of qa('[data-mod-mode]')) b.setAttribute('aria-pressed',String(b.dataset.modMode===s.cfg.mode));
      for (const f of fields) {
        const enabled=s.cfg.mode==='combined'||s.cfg.mode===f.group;
        for (const end of ['front','rear']) {
          const k=end+f.key, input=q('[data-mod-field="'+k+'"]');
          const available=!s.error && !!s.scenario && !!s.setup && !!s.body;
          const limits=model.bounds[k],effective=available?allowedRange(f.key,end,s):limits;
          input.min=Math.max(effective[0],limits[0]);input.max=Math.min(effective[1],limits[1]);
          input.value=s.cfg[k];input.disabled=!enabled||!available;input.closest('tr').hidden=!enabled;
        }
      }
      const caveat={body:'每侧增加的轮眉宽度。胎宽、轮距和质量沿用改装前的数值。',unsprung:'每只轮增加或减少的质量。输入 −1 kg 表示该轴左右轮各减 1 kg。',combined:'每侧轮眉、整轴轮距和每只轮的质量可分别增减。填 0 即沿用基准。'};
      q('[data-mod-instruction]').textContent=caveat[s.cfg.mode]+' 切换模式会保留已填数值，仅计算当前启用项。';
      const example=q('[data-mod-example]');
      example.textContent=exampleLabel[s.cfg.mode];
      const trial=compare(s,exampleFor(s.cfg));
      example.disabled=!trial.after;example.title=trial.error||'';
      q('[data-mod-reset]').disabled=Object.keys(model.bounds).every(k=>s.cfg[k]===0);
      q('[data-mod-undo]').disabled=!bridge.canUndo();
    }
    function render() {
      const s=getState(), result=compare(s,s.cfg);
      updateInputs(s);
      q('[data-mod-reference]').textContent=bridge.getLayoutName?.(s.layout)??layouts[s.layout];
      const direction=s.condition.lateralG>0?'左转':s.condition.lateralG<0?'右转':'直线';
      q('[data-mod-condition]').textContent=`制动 ${format(s.condition.brakeG)} g　·　${direction} ${format(Math.abs(s.condition.lateralG))} g`;
      const error=q('[data-mod-error]');error.textContent=result.error||'';error.hidden=!result.error;
      const warn=q('[data-mod-warnings]');
      const warnings=[['改装前',result.before],['改装后',result.after]].map(([label,r])=>r?.loads.warnings?.length?label+' · '+r.loads.warnings.join(' '):'').filter(Boolean);
      warn.textContent=warnings.join(' ');warn.hidden=!warnings.length;
      q('[data-mod-wheel-hop]').hidden=s.cfg.mode==='body';
      for(const end of ['front','rear']) {
        const key=end+'UnsprungKg', m0=result.before?.[key], m1=result.after?.[key];
        const delta=m0>0&&m1>0?100*(Math.sqrt(m0/m1)-1):null;
        const el=q('[data-mod-hop="'+end+'"]');
        el.textContent=Number.isFinite(delta)?valueText(delta,true)+'%':'—';
        el.dataset.value=Number.isFinite(delta)?String(delta):'';
      }
      for(const [k,,,read] of metrics) {
        const before=result.before?read(result.before):null, after=result.after?read(result.after):null;
        const delta=Number.isFinite(before)&&Number.isFinite(after)?cleanDelta(after-before):null;
        for(const [col,n] of [['before',before],['after',after],['delta',delta]]) {
          const el=q(`[data-mod-metric="${k}"][data-mod-col="${col}"]`);
          el.textContent=valueText(n,col==='delta');el.dataset.value=Number.isFinite(n)?String(n):'';
          el.dataset.changed=col==='delta'&&Number.isFinite(n)&&n!==0?'true':'false';
        }
        const primary=q('[data-mod-primary="'+k+'"]');
        if(primary) primary.textContent=valueText(delta,true);
      }
    }
    function change(next,success) {
      const state=getState();
      if(bridge.changeMods(state.layout,next)===false) {
        const result=compare(state,next);
        status.textContent=result.error||'改变量超出可用范围，已保留原设定。';
      } else { status.textContent=success; }
      render();
    }
    for(const b of qa('[data-mod-layout]')) b.addEventListener('click',()=>{
      bridge.selectLayout(b.dataset.modLayout);status.textContent='';render();
    });
    for(const b of qa('[data-mod-mode]')) b.addEventListener('click',()=>{
      const cfg=getState().cfg, mode=b.dataset.modMode;
      if(mode!==cfg.mode) change({...cfg,mode},'已切换至'+modes[mode]+'。');
    });
    for(const el of qa('[data-mod-field]')) {
      el.addEventListener('change',()=>{
        const n=el.valueAsNumber,k=el.dataset.modField;
        if(!Number.isFinite(n)||n<Number(el.min)||n>Number(el.max)) {
          status.textContent=el.getAttribute('aria-label')+'。可用范围 '+el.min+' 至 '+el.max+'。';render();return;
        }
        const {cfg}=getState();
        if(cfg[k]!==n) change({...cfg,[k]:n},'已更新改装后方案。');
      });
      el.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();el.blur();}});
    }
    q('[data-mod-example]').addEventListener('click',()=>change(exampleFor(getState().cfg),'已载入当前模式的示例改量。'));
    q('[data-mod-reset]').addEventListener('click',()=>change({...model.defaults(),mode:getState().cfg.mode},'此布局所有模式的改量已归零。'));
    q('[data-mod-undo]').addEventListener('click',()=>{bridge.undo();status.textContent='已撤销上次修改。';render();});
    q('[data-mod-dynamics]').addEventListener('click',()=>bridge.openDynamics());
    const architecture=q('[data-mod-architecture]');
    architecture.hidden=!bridge.openArchitecture;
    architecture.addEventListener('click',()=>bridge.openArchitecture?.());
    render();
    return { render };
  }
  root.GodslayerModsUI=Object.freeze({init});
})(window);
