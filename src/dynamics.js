(function loadStudio() {
  'use strict';

  const Models = window.GodslayerLoads;
  const Tires = window.GodslayerTires;
  const axles = ['front','rear'];
  const views = {architecture:['baseline','candidate'],legacy:['ff','mr']};
  const wheels = ['fl','fr','rl','rr'];
  const wheelNames = {fl:'左前',fr:'右前',rl:'左后',rr:'右后'};
  const layoutNames = {ff:'前置前驱',fr:'前置后驱',awd:'前置四驱',mr:'中置后驱'};
  const codes = {baseline:'A',candidate:'B',ff:'A',mr:'B'};
  const layoutTitle=(key,kind)=>(views.legacy.includes(key)?'旧草案 ':'')+codes[key]+(layoutNames[kind]?' · '+layoutNames[kind]:'');
  const gravity = 9.80665;
  const number = (value,digits=1) => Number.isFinite(value)
    ? (Math.abs(value)<.5 * 10**-digits ? 0 : value).toLocaleString('zh-CN',{minimumFractionDigits:digits,maximumFractionDigits:digits}) : '—';
  const signed = (value,digits=1) => (value>=.5 * 10**-digits?'+':'') + number(value,digits);
  const presets = {
    rest:{title:'静止',brakeG:0,lateralG:0},
    straight:{title:'直线制动',brakeG:.5,lateralG:0},
    left:{title:'左弯带刹',brakeG:.5,lateralG:.25},
    right:{title:'右弯带刹',brakeG:.5,lateralG:-.25},
    high:{title:'高负荷左弯',brakeG:.8,lateralG:.5}
  };
  const groups = [
    {name:'轮胎与路面',open:true,fields:[
      ['widthF','前胎名义宽度','mm'],['widthR','后胎名义宽度','mm'],
      ['widthFactor','有效接地宽度 / 名义胎宽',''],['meanPressureKPa','平均接地压强','kPa'],
      ['mu','路面附着系数 μ',''],['brakeFrontPct','前轴制动力占比','%']
    ]},
    {name:'簧下质量与质心高度',open:false,fields:[
      ['frontAxle','前轴总簧下质量','kg'],['rearAxle','后轴总簧下质量','kg'],
      ['sprungHeight','簧载高度基准','mm'],['frontUnsprungHeight','前簧下高度基准','mm'],['rearUnsprungHeight','后簧下高度基准','mm']
    ]},
    {name:'轮距、侧倾中心与刚度',open:false,fields:[
      ['frontTrack','前轮距','mm'],['rearTrack','后轮距','mm'],
      ['frontRollCenter','前侧倾中心高度','mm'],['rearRollCenter','后侧倾中心高度','mm'],
      ['frontRollRate','前悬架侧倾刚度','kN·m/°'],['rearRollRate','后悬架侧倾刚度','kN·m/°'],['chassisRate','车架扭转刚度','kN·m/°']
    ]}
  ];
  const coordinate = (a,b) => `(${number(a,0)}, ${number(b,0)})`;
  function inputRow([key,title,units]) {
    const axle = key==='frontAxle'||key==='rearAxle';
    const limits=axle?window.GodslayerModel.limits.mass:(Models.limits[key]||Tires.limits[key]);
    return `<label><span>${title} <small>${units}</small> <small class="dy-input-source" data-scope-for="${key}"></small></span><input type="number" step="any" min="${limits[0]}" max="${limits[1]}" data-${axle?'axle':'param'}="${key}"></label>`;
  }
  function conditionField(key,title,min,max){
    return `<div class="dy-condition-field"><label for="dy-val-${key}">${title}</label><div class="dy-range"><input type="range" data-slider="${key}" min="${min}" max="${max}" step="0.01" aria-label="${title}滑块"><input id="dy-val-${key}" type="number" data-condition="${key}" min="${min}" max="${max}" step="0.01"><small>g</small></div></div>`;
  }
  function makeCard(key){
    return `<article class="car-card dy-card" data-layout="${key}" data-result-layout="${key}">
      <div class="card-heading"><div><span class="card-code"></span><h2 class="card-name"></h2></div><span class="dy-contact" data-contact-status></span></div>
      <div class="dy-map"></div>
      <div class="dy-map-key"><span><i class="dy-cg"></i>质心投影 <b data-coords="cg"></b></span><span><i class="dy-cop"></i>载荷中心 <b data-coords="cop"></b></span><small>x, y · mm</small></div>
      <div class="dy-shifts"><div><small>制动向前转移</small><strong data-front-transfer></strong></div><div><small>弯中向外转移<span data-outside></span></small><strong data-lateral-transfer></strong></div></div>
      <div class="dy-wheel-table"><table><caption>轮胎垂向载荷 · kgf（公斤力）</caption><thead><tr><th>车轮</th><th>静止</th><th>当前</th><th>变化</th></tr></thead><tbody>${wheels.map(k=>`<tr data-wheel="${k}"><th scope="row">${wheelNames[k]}</th><td data-static></td><td data-wheel-kg="${k}"></td><td data-diff></td></tr>`).join('')}</tbody></table></div>
      <div class="dy-axle-totals"><span>前轴合计 <b data-axle-total="front"></b></span><span>后轴合计 <b data-axle-total="rear"></b></span></div><p class="dy-warnings" hidden></p>
    </article>`;
  }
  function initialMarkup() {
    return `<div class="dy-scope"><div class="dy-context-nav"><div class="dy-presets" role="group" aria-label="四轮载荷对照来源" data-dyn-modes><button type="button" class="button" data-dyn-mode="architecture">布局对比 A/B</button><button type="button" class="button" data-dyn-mode="legacy">旧 A/B 草案</button></div>
      <button type="button" class="button quiet" data-dyn-back>返回布局对比</button></div>
      <div class="dy-context-line"><strong data-dyn-context aria-live="polite"></strong><select data-dyn-layout aria-label="查看车辆"></select></div></div>
      <section class="panel dy-condition"><div class="dy-condition-head"><div><div class="micro">BRAKING &amp; CORNERING</div><h2>制动与弯中轮荷</h2></div><div class="dy-presets">${Object.entries(presets).map(([k,v])=>`<button class="button" data-preset="${k}">${v.title}</button>`).join('')}</div></div>
      <p class="dy-shared" data-dyn-shared>A/B 共用工况</p>
      <div class="dy-condition-controls">${conditionField('brakeG','制动减速度',0,3)}${conditionField('lateralG','横向加速度',-3,3)}</div>
      <div class="dy-orientation">横向加速度为正时左转，右轮在外侧。车图朝左，地面坐标以向后、向右为正。</div>
      </section>
      <section class="comparison dy-comparison" aria-label="两个布局的四轮载荷对照"></section>
      <section class="panel dy-detail"><div class="panel-heading"><div><div class="micro">SUSPENSION &amp; TYRES</div><h2>底盘参数与载荷路径</h2></div><label class="dy-layout-choice"><span>编辑车辆</span><select data-layout-select aria-label="编辑底盘方案"></select></label></div><p class="dy-scope-note" data-dyn-param-scope></p>
      <div class="dy-lower"><div class="dy-editor">${groups.map(g=>`<details class="dy-group"${g.open?' open':''}><summary>${g.name}</summary><div class="fields dy-fields">${g.fields.map(inputRow).join('')}</div>${g.name.startsWith('簧下')?'<p>每轴输入左右两轮合计的等效簧下质量。每轮减重 1 kg，对应这一轴减 2 kg。该值同步到布局部件和整车总质量。</p>':''}</details>`).join('')}
      <p class="dy-note" data-parameter-origin></p><div class="dy-reset"><button class="button quiet" data-reset>恢复底盘参数</button><button class="button quiet" data-dyn-architecture>原车与移植工作台 ↗</button></div><p class="dy-param-status" aria-live="polite"></p></div>
      <div class="dy-readout"><div class="dy-readout-title"><h3>侧向载荷如何传递</h3><span data-path-direction></span></div><table><thead><tr><th>向右侧转移量</th><th>前轴 kgf</th><th>后轴 kgf</th></tr></thead><tbody>${[['unsprungKg','簧下直接传递'],['geometricKg','侧倾中心几何传递'],['elasticKg','悬架弹性传递'],['totalKg','合计']].map(([k,t])=>`<tr data-path="${k}"><th scope="row">${t}</th><td></td><td></td></tr>`).join('')}</tbody></table>
      <dl class="dy-read-list">${[['cgZ','整车质心高度'],['rollFrontDeg','前段侧倾角'],['rollRearDeg','后段侧倾角'],['twistDeg','车架扭转角（前 − 后）'],['chassisTorqueNm','车架传递扭矩（前 → 后为正）']].map(([k,n])=>`<div><dt>${n}</dt><dd data-field="${k}">—</dd></div>`).join('')}</dl></div></div></section>
      <section class="panel dy-tire"><div class="panel-heading"><div><div class="micro">CONTACT PATCH</div><h2>接地印迹与附着需求</h2></div><span class="pill" data-tire-layout></span></div>
      <div class="dy-tire-grid"><div><table class="dy-patch-table"><thead><tr><th>车轮</th><th>面积 cm²</th><th>宽 × 长 mm</th><th>附着需求</th></tr></thead><tbody>${wheels.map(w=>`<tr data-footprint="${w}"><th scope="row">${wheelNames[w]}</th><td></td><td></td><td data-demand-wheel="${w}"></td></tr>`).join('')}</tbody></table><p class="dy-demand-peak" data-peak-wheel></p></div>
      <div class="dy-friction"><small>理想整车附着利用率</small><strong data-friction>—</strong><div class="dy-demand-track" aria-hidden="true"><i></i></div><p data-friction-note></p></div></div>
      <p class="dy-note">印迹按 Fz ÷ 假定平均接地压强估面积，有效宽度按名义胎宽乘接地系数估算。固定轮荷和压强时，加宽会把印迹变宽、变短。实际尺寸和抓地力需要轮胎数据，平均接地压强也需独立标定。</p></section>
      <details class="model-note dy-method"><summary>怎样读这组数据</summary><div class="model-content"><p>模型取平地、准静态转弯与制动，忽略空气下压力和俯仰/侧倾引起的质心位移。图中质心点来自当前质量布局。四轮支撑力的合力作用位置称为载荷中心，制动时前移，转弯时外移。</p><p>纵向转移量（kgf 数值）= 总质量 × 制动 g 值 × 质心高度 / 轴距。横向转移分为簧下直接项、侧倾中心几何项和悬架弹性项。前后车身各有一个侧倾自由度，由车架扭转弹簧连接。车架刚度会影响弹性项在两轴之间的分配。静止四轮分配采用零附加对角预载假设。</p><p>悬架几何固定；车架以一个等效刚度表示。轮荷达零表示四轮接触边界。负数保留为模型越界指示，超界后须改用含离地约束的模型。此处无法从侧倾扭矩直接推出某根管梁、焊点或羊角的应力。</p><p>整车附着利用率 = √(制动 g 值² + 横向 g 值²) / μ。这个理想下界假设同一 μ 且纵横向附着能力相同。轮胎载荷敏感性、温度、制动力分配与瞬态阻尼需另行标定。</p></div></details>`;
  }
  function wheelMap(key,s,p,r) {
    const x0=98, x1=362, ym=111;
    const yMax=Math.max(p.frontTrack/2+180,p.rearTrack/2+180,Math.abs(r.cgY)+130,Math.abs(r.copY)+130);
    const minX=Math.min(-220,r.cgX-120,r.copX-120);
    const maxX=Math.max(s.wheelbase+220,r.cgX+120,r.copX+120);
    const scaleX=(x1-x0+44)/(maxX-minX), baseX=x0-22;
    const px=x=>baseX+(x-minX)*scaleX, py=y=>ym-y/yMax*85;
    const front=px(0), rear=px(s.wheelbase);
    const cX=px(r.cgX), cY=py(r.cgY), gX=px(r.copX), gY=py(r.copY);
    function tire(w){
      const isFront=w[0]==='f', isRight=w[1]==='r', col=isFront?front:rear;
      const row=py((isRight?1:-1)*(isFront?p.frontTrack:p.rearTrack)/2);
      const treadWide=Math.min(32,Math.max(9,(isFront?p.widthF:p.widthR)*85/yMax));
      const load=r.wheels[w], share=Math.min(1,Math.max(0,load/r.mass));
      const fill=load<=0?'#ef8267':('#efab70');
      const x=isFront?8:452, anchor=isFront?'start':'end';
      const lineEnd=isFront?col-21:col+21, lineStart=isFront?69:391;
      return `<g stroke-linejoin="round"><path d="M${lineStart} ${row} H${lineEnd}" stroke="#667d83" stroke-width=".7"/>
      <rect x="${col-19}" y="${row-treadWide/2}" width="38" height="${treadWide}" rx="4" fill="#243845" stroke="${fill}" stroke-width="1.2"/>
      <rect x="${col-16}" y="${row-treadWide/2+2}" width="${Math.min(32,Math.max(.5,32*share/.55))}" height="${Math.max(2,treadWide-4)}" rx="2" fill="${fill}" opacity="${.32+share*.65}"/>
      <text x="${x}" y="${row+4}" text-anchor="${anchor}" fill="#cfe1e3" font-size="13">${wheelNames[w]}</text></g>`;
    }
    const tF=py(p.frontTrack/2),tR=py(p.rearTrack/2);
    return `<svg viewBox="0 0 460 228" role="img" aria-label="车头朝左的四轮支撑力图，标出质心投影和载荷中心"><defs><pattern id="dy-grid-${key}" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#29404a" stroke-width=".8"/></pattern></defs><rect width="460" height="228" fill="#14232a"/><rect width="460" height="228" fill="url(#dy-grid-${key})"/>
      <g fill="none" stroke="#506771"><path d="M${front} ${tF} L${rear} ${tR} V${2*ym-tR} L${front} ${2*ym-tF} Z" stroke-dasharray="4 5"/><path d="M${front-15} ${ym} H${rear+15}" stroke-dasharray="3 5"/>
      <path d="M${front+12} ${ym-32} Q${front-3} ${ym} ${front+12} ${ym+32} L${rear-9} ${ym+32} Q${rear+4} ${ym} ${rear-9} ${ym-32} Z" stroke="#6c858b" fill="#2a3b43" fill-opacity=".5"/></g>
      ${wheels.map(tire).join('')}
      <text x="9" y="18" fill="#a3b8be" font-size="11">← 车头</text><text x="451" y="18" text-anchor="end" fill="#a3b8be" font-size="11">车辆右侧 ↑</text>
      <path d="M${cX} ${cY} L${gX} ${gY}" stroke="#d9e7da" stroke-width="1.8" stroke-dasharray="3 3"/>
      <g transform="translate(${cX} ${cY})" stroke="#7ce3df" fill="#16262f"><circle r="7" stroke-width="1.8"/><path d="M-11 0 H-5 M5 0 H11 M0 -11 V-5 M0 5 V11"/></g>
      <g transform="translate(${gX} ${gY})" stroke="#ffc28f" fill="#fca667" stroke-width="1"><path d="M0 -5.3 L5.3 0 L0 5.3 L-5.3 0 Z"/></g>
      <text x="230" y="217" text-anchor="middle" fill="#a3b8be" font-size="11">轮框宽度对应胎宽 · 亮条表示单轮载荷占比</text></svg>`;
  }
  function init(section,bridge) {
    if (!section) throw Error('Missing dynamics section');
    section.innerHTML=initialMarkup();
    const q=(sel,scope=section)=>scope.querySelector(sel);
    const qa=(sel,scope=section)=>Array.from(scope.querySelectorAll(sel));
    q('.dy-method .model-content').insertAdjacentHTML('beforeend','<p>前后制动力按设定的前轴占比分配，同一轴左右等分。轴间侧向力满足整车零横摆合力矩，再按轴内轮荷比例分到左右轮。单轮需求率超过 100% 表示这组分配超出假定附着能力。模型不含 ABS 调节和轮胎滑移曲线，实际抱死次序须用实测数据判断。</p><p>轮距和胎宽取自当前方案。簧下质量、侧倾中心、刚度等采用现有设定，可按本车数据校准。车架的一个扭转刚度代表整车架的前后耦合。<a href="https://saemobilus.sae.org/papers/effect-chassis-stiffness-race-car-handling-balance-2000-01-3554" target="_blank" rel="noopener">Deakin 等 · SAE 车架刚度研究 ↗</a> · <a href="https://openengineering.ca/race-vehicle-dynamics/modules/m03-load-transfer/l2-roll-centers.html" target="_blank" rel="noopener">侧倾中心与载荷传递 ↗</a></p>');
    const hasArchitecture=typeof bridge.getArchitecture==='function';
    let mode=hasArchitecture?'architecture':'legacy';
    let chosen=hasArchitecture?'baseline':'mr';
    const lastChoice={architecture:'baseline',legacy:'mr'};
    let renderedMode=null;
    q('[data-dyn-modes]').hidden=!hasArchitecture;
    const archLink=q('[data-dyn-architecture]');
    archLink.hidden=!bridge.openArchitecture;
    archLink.addEventListener('click',()=>bridge.openArchitecture?.(chosen));
    const back=q('[data-dyn-back]');
    back.addEventListener('click',()=>bridge.openComparison?.(chosen));
    function info(msg) { q('.dy-param-status').textContent=msg; }
    function unsetCard(card,error) {
      q('.dy-map',card).replaceChildren();
      for(const node of qa('[data-coords],[data-front-transfer],[data-lateral-transfer],[data-axle-total],[data-static],[data-wheel-kg],[data-diff]',card))node.textContent='—';
      q('[data-outside]',card).textContent='';
      for(const row of qa('[data-wheel]',card))row.classList.remove('dy-negative');
      const status=q('[data-contact-status]',card);
      status.textContent='无法计算';status.classList.add('dy-invalid');
      const warn=q('.dy-warnings',card);warn.textContent=error;warn.hidden=false;
    }
    function reportCard(card,s,p,r,condition) {
      q('.dy-map',card).innerHTML=wheelMap(card.dataset.resultLayout,s,p,r);
      q('[data-coords=cg]',card).textContent=coordinate(r.cgX,r.cgY);
      q('[data-coords=cop]',card).textContent=coordinate(r.copX,r.copY);
      const text=q('[data-contact-status]',card);
      const demand=Tires.wheelDemand(s,r,condition,p);
      const over=demand&&wheels.filter(k=>demand[k]>1);
      text.textContent=!r.validContact?'四轮接地边界 / 越界':over?.length?'接地 · 超出附着':'四轮接地';
      text.classList.toggle('dy-invalid',!r.validContact||!!over?.length);
      q('[data-front-transfer]',card).textContent=number(r.frontTransferKg)+' kgf';
      q('[data-axle-total=front]',card).textContent=number(r.frontKg)+' kgf';
      q('[data-axle-total=rear]',card).textContent=number(r.rearKg)+' kgf';
      q('[data-lateral-transfer]',card).textContent=number(Math.abs(r.rightTransferKg))+' kgf';
      q('[data-outside]',card).textContent=r.rightTransferKg>.001?' · 右':r.rightTransferKg<-.001?' · 左':'';
      for (const w of wheels) {
        const row=q(`[data-wheel=${w}]`,card);
        q('[data-static]',row).textContent=number(r.staticWheels[w]);
        q('[data-wheel-kg]',row).textContent=number(r.wheels[w]);
        q('[data-diff]',row).textContent=signed(r.wheels[w]-r.staticWheels[w]);
        row.classList.toggle('dy-negative',r.wheels[w]<=0);
      }
      const warning=q('.dy-warnings',card);
      const warnings=[...(r.warnings||[])];
      if(over?.length) warnings.push(over.map(k=>wheelNames[k]+' '+number(demand[k]*100,1)+'%').join('、')+'：给定制动力分配下，单轮合力需求超过假定附着上限。');
      warning.textContent=warnings.join(' '); warning.hidden=!warning.textContent;
    }
    function reportDetail(scenario,p,r,condition,label,error) {
      q('[data-tire-layout]').textContent=label;
      q('[data-path-direction]').textContent=condition.lateralG>0?'左弯 · 右侧为外轮':condition.lateralG<0?'右弯 · 左侧为外轮':'直线 · 无横向加速度';
      for (const row of qa('[data-path]')) {
        const cells=qa('td',row);
        axles.forEach((ax,i)=>{ cells[i].textContent=r?signed(r.paths[ax][row.dataset.path]):'—'; });
      }
      for (const node of qa('[data-field]')) {
        const key=node.dataset.field;
        node.textContent=!r?'—':(key==='cgZ'?number(r.cgZ)+' mm': key==='chassisTorqueNm'?signed(r[key],1)+' N·m':signed(r[key],3)+'°');
      }
      const wheelDemand=r?Tires.wheelDemand(scenario,r,condition,p):null;
      for (const w of wheels) {
        const row=q(`[data-footprint=${w}]`),cells=qa('td',row);
        const footprint=r && r.validContact ? Tires.footprint(r.wheels[w]*gravity,w[0]==='f'?p.widthF:p.widthR,p):null;
        cells[0].textContent=footprint?number(footprint.areaCm2):'—';
        cells[1].textContent=footprint?number(footprint.widthMm)+' × '+number(footprint.lengthMm):'—';
        cells[2].textContent=wheelDemand?number(wheelDemand[w]*100,1)+'%':'—';
        cells[2].classList.toggle('dy-demand-high',!!wheelDemand&&wheelDemand[w]>1);
      }
      let peakText=r?'四轮接地假设失效，单轮附着需求暂停。':error;
      if(wheelDemand){
        const peak=wheels.reduce((best,k)=>wheelDemand[k]>wheelDemand[best]?k:best);
        if(Math.max(...Object.values(wheelDemand))<1e-8) peakText='静止工况，四轮的附着需求均为零。';
        else peakText='需求最高：'+wheelNames[peak]+' '+number(wheelDemand[peak]*100,1)+'%。'+(wheelDemand[peak]>1?'当前分配已超出假设附着上限。':'');
      }
      q('[data-peak-wheel]').textContent=peakText;
      const demand=r?Tires.demand(condition.brakeG,condition.lateralG,p.mu):null;
      q('[data-friction]').textContent=demand===null?'—':number(demand*100,0)+'%';
      q('.dy-demand-track i').style.width=Math.max(0,Math.min(100,(demand??0)*100))+'%';
      q('.dy-friction').classList.toggle('dy-friction-high',demand>1);
      q('[data-friction-note]').textContent=r?(!r.validContact?'当前四轮接触假设失效，印迹已暂停。':'')+(demand>1?'该工况的合加速度已超出设定 μ 的理想附着圆。':'该值是整车合力需求的下界；单轮仍可能先达到附着极限。'):'';
    }
    function syncMode() {
      if(renderedMode===mode)return;
      q('.dy-comparison').innerHTML=views[mode].map(makeCard).join('');
      for(const select of qa('[data-layout-select],[data-dyn-layout]'))select.replaceChildren(...views[mode].map(key=>{
        const opt=document.createElement('option');opt.value=key;return opt;
      }));
      for(const b of qa('[data-dyn-mode]'))b.setAttribute('aria-pressed',String(b.dataset.dynMode===mode));
      back.hidden=mode!=='architecture'||!bridge.openComparison;
      archLink.hidden=mode!=='architecture'||!bridge.openArchitecture;
      q('[data-dyn-shared]').textContent=mode==='architecture'?'A/B 共用工况':'共用工况 · 旧 A/B 草案与布局对比';
      q('[data-parameter-origin]').textContent=mode==='architecture'
        ?'单个部件已填写的 z 坐标优先。恢复底盘设定后，簧下部件质量仍取自该车的布局。'
        :'尚未单独设置的原车底盘参数可沿用对应草案的初值。';
      renderedMode=mode;
    }
    function readSides(state) {
      if(mode==='architecture'){
        const projected=bridge.getArchitecture(),config=bridge.getArchConfig?.();
        return Object.fromEntries(views.architecture.map(key=>[key,
          projected?.[key]??{kind:config?.[key],error:projected?.error||'当前布局无法计算，请核对原车与移植参数。'}
        ]));
      }
      const pair=bridge.getPair();
      return Object.fromEntries(views.legacy.map(key=>{
        const scenario=pair[key], setup=state.setups[key];
        return [key,{kind:key,scenario,setup,loads:Models.calculate(scenario,setup,state.condition)}];
      }));
    }
    function render(){
      const state=bridge.getState(),cond=state.condition;
      syncMode();
      for (const input of qa('[data-condition], [data-slider]')) {
        input.value=String(cond[input.dataset.condition||input.dataset.slider]);
      }
      for(const b of qa('[data-preset]')){
        const p=presets[b.dataset.preset];
        b.setAttribute('aria-pressed',String(Math.abs(p.brakeG-cond.brakeG)<1e-7&&Math.abs(p.lateralG-cond.lateralG)<1e-7));
      }
      const sides=readSides(state),selected=sides[chosen],selectors=qa('[data-layout-select],[data-dyn-layout]');
      const name=layoutTitle(chosen,selected.kind);
      q('[data-dyn-context]').textContent='正在查看 '+name;
      q('[data-dyn-param-scope]').textContent='正在编辑 '+name+'。'+(chosen==='candidate'?'修改标为「沿用 A」的参数后，B 将单独保存该值。':chosen==='baseline'?'B 会跟随标为「B 沿用」的参数。':'底盘参数写入这份旧草案。');
      const cfg=mode==='architecture'?bridge.getArchConfig?.():null;
      for(const label of qa('[data-scope-for]')){
        const key=label.dataset.scopeFor;
        label.hidden=!cfg;
        if(!cfg)continue;
        const own=(key==='frontAxle'||key==='rearAxle')
          ?Object.hasOwn(cfg.overrides?.candidate?.[cfg.candidate]?.[key]??{},'mass')
          :Object.hasOwn(cfg.chassis?.candidate??{},key);
        label.textContent=own?'B 单独设置':chosen==='candidate'?'沿用 A':'B 沿用';
        label.dataset.independent=String(own);
      }
      for(const k of views[mode]){
        const card=q(`[data-result-layout=${k}]`),side=sides[k],kind=side.kind;
        for(const sel of selectors)sel.querySelector(`option[value="${k}"]`).textContent=layoutTitle(k,kind);
        q('.card-code',card).textContent=(mode==='legacy'?'旧草案 '+codes[k]:k==='baseline'?'A 原车':'B 对照')+(kind?' / '+kind.toUpperCase():'');
        q('.card-name',card).textContent=layoutNames[kind]||'布局参数待校准';
        card.dataset.layout=kind||'';
        card.dataset.chosen=String(k===chosen);
        if(side.loads)reportCard(card,side.scenario,side.setup,side.loads,cond);
        else unsetCard(card,side.error);
      }
      for(const sel of selectors)sel.value=chosen;
      for(const input of qa('[data-param]')){
        input.disabled=!selected.setup;input.value=selected.setup?.[input.dataset.param]??'';
      }
      for(const input of qa('[data-axle]')){
        input.disabled=!selected.scenario;
        input.value=selected.scenario?.components.find(x=>x.id===input.dataset.axle)?.mass??'';
      }
      q('[data-reset]').disabled=!selected.setup;
      q('[data-reset]').textContent=chosen==='candidate'?'底盘参数重新沿用 A':chosen==='baseline'?'恢复 A 底盘基准':'恢复旧草案底盘参数';
      reportDetail(selected.scenario,selected.setup,selected.loads,cond,layoutTitle(chosen,selected.kind),selected.error);
    }
    function selectLayout(key) {
      const next=views.architecture.includes(key)&&hasArchitecture?'architecture':views.legacy.includes(key)?'legacy':null;
      if(!next)return;
      mode=next;chosen=key;lastChoice[mode]=key;bridge.onSelectLayout?.(key);info('');render();
    }
    for(const b of qa('[data-dyn-mode]'))b.addEventListener('click',()=>selectLayout(lastChoice[b.dataset.dynMode]));
    for (const b of qa('[data-preset]')){
      b.addEventListener('click',()=>{ const {brakeG,lateralG}=presets[b.dataset.preset]; bridge.changeCondition({brakeG,lateralG}); render(); });
    }
    for(const input of qa('[data-slider]')) {
      input.addEventListener('input',()=>{ bridge.changeCondition({[input.dataset.slider]:input.valueAsNumber}); render(); });
    }
    for(const input of qa('[data-param], [data-axle], [data-condition]')){
      input.addEventListener('change',()=>{
        const v=input.valueAsNumber, min=Number(input.min),max=Number(input.max);
        if(!Number.isFinite(v)||v<min||v>max){ info(`可用范围为 ${min} 至 ${max}。`); render(); return; }
        let ok;
        if(input.dataset.axle) ok=bridge.changeUnsprung(chosen,input.dataset.axle,v);
        else if(input.dataset.condition) ok=bridge.changeCondition({[input.dataset.condition]:v});
        else ok=bridge.changeSetup(chosen,{[input.dataset.param]:v});
        info(ok===false?'这一组质量或底盘参数无法计算，已保留原值。':''); render();
      });
      input.addEventListener('keydown',e=>{ if(e.key==='Enter'){e.preventDefault();input.blur();} });
    }
    for(const sel of qa('[data-layout-select],[data-dyn-layout]'))sel.addEventListener('change',e=>selectLayout(e.target.value));
    q('[data-reset]').addEventListener('click',()=>{const ok=bridge.resetSetup(chosen); info(ok===false?'参数无法恢复，已保留原值。':'已恢复底盘参数。'); render();});
    render();
    return {render,selectLayout};
  }
  window.GodslayerDynamics=Object.freeze({init});
})();
