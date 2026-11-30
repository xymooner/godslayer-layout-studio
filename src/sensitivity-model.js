(function sensitivityModule(root) {
  'use strict';
  const arch=root.GodslayerArchitecture;
  const sides=['baseline','candidate'];
  const fieldDefs={
    mass:{label:'质量',unit:'kg'},x:{label:'纵向位置 x',unit:'mm'},y:{label:'横向位置 y',unit:'mm'},
    z:{label:'距地高度 z',unit:'mm'},kz:{label:'横摆回转半径',unit:'mm'}
  };
  const partDefs={
    engine:'发动机',gearbox:'变速箱齿轮组',differential:'主减速器与差速器',propShaft:'纵向传动轴',
    transfer:'分动机构',rearDiff:'四驱后差速器',frontAxle:'前轴簧下总成',rearAxle:'后轴簧下总成',
    body:'车身与固定件',driver:'驾驶员',tank:'油箱与燃油'
  };
  const metricDefs={
    rearPct:{label:'后轴静载占比',unit:'百分点',digits:2},
    cgZ:{label:'质心高度',unit:'mm',digits:1},
    frontTransferKg:{label:'制动向前轴转移',unit:'kgf',digits:1},
    yawInertia:{label:'横摆惯量',unit:'kg·m²',digits:1},
    mass:{label:'整车质量',unit:'kg',digits:1}
  };
  const metricKeys=Object.keys(metricDefs);
  const modes=['auto','shared','independent','baseline','candidate'],sources=['estimate','reference','measured'];
  const shellParts=new Set(['body','driver','tank','frontAxle','rearAxle']);
  function defaults() {
    return {rows:[['mass',15],['x',60],['z',30]].map(([field,margin])=>({part:'engine',field,margin,mode:'auto',source:'estimate'}))};
  }
  function clean(input) {
    if(input===undefined)return defaults();
    if(!Array.isArray(input?.rows)||input.rows.length!==3)throw new RangeError('请选择三个估算输入。');
    const used=new Set();
    const rows=input.rows.map(row=>{
      if(!row||!Object.hasOwn(partDefs,row.part)||!Object.hasOwn(fieldDefs,row.field)||
        !modes.includes(row.mode)||!sources.includes(row.source))throw new RangeError('部件、参数、资料来源或扰动方式无效。');
      const [lo,hi]=arch.bounds[row.field];
      if(!Number.isFinite(row.margin)||row.margin<0||row.margin>hi-lo)throw new RangeError('容差必须为非负数，且不能超过该参数的全量程。');
      const key=row.part+'/'+row.field;
      if(used.has(key))throw new RangeError('同一部件的同一参数只能选择一次。');
      used.add(key);
      return {part:row.part,field:row.field,margin:row.margin,mode:row.mode,source:row.source};
    });
    return {rows};
  }
  function validate(settings) {
    try { clean(settings);return true; } catch(error) { if(error instanceof RangeError)return false;throw error; }
  }
  function activeMode(row,a,b,kindA,kindB) {
    if(row.mode==='baseline'&&a===null||row.mode==='candidate'&&b===null||a===null&&b===null)return 'absent';
    if(row.margin===0)return 'fixed';
    if(a===null||row.mode==='candidate')return 'candidate';
    if(b===null||row.mode==='baseline')return 'baseline';
    if(row.mode!=='auto')return row.mode;
    // Like-for-like data carry the same additive estimation error. The shell
    // and equal engine mass/radius may be reused across a drivetrain change.
    const common=kindA===kindB||shellParts.has(row.part)||row.part==='engine'&&['mass','kz'].includes(row.field);
    return common&&a===b?'shared':'independent';
  }
  function describe(rows,base) {
    return rows.map((row,index)=>{
      const read=side=>base[side].scenario.components.find(c=>c.id===row.part)?.[row.field]??null;
      const baseline=read('baseline'),candidate=read('candidate');
      return {...row,index,label:partDefs[row.part]+' · '+fieldDefs[row.field].label,unit:fieldDefs[row.field].unit,
        baseline,candidate,effectiveMode:activeMode(row,baseline,candidate,base.baseline.kind,base.candidate.kind)};
    });
  }
  function axesFor(inputs) {
    const axes=[];
    for(const input of inputs) {
      const {index,effectiveMode}=input;
      if(effectiveMode==='shared')axes.push({index,targets:sides});
      else if(effectiveMode==='independent')for(const side of sides)axes.push({index,targets:[side]});
      else if(sides.includes(effectiveMode))axes.push({index,targets:[effectiveMode]});
    }
    return axes;
  }
  // Discrete tests only. The mixed extremes expose reinforcement/cancellation;
  // we do not infer confidence levels or continuous-domain extrema from them.
  function casesFor(axes) {
    const samples=new Map();
    const add=(signs,driver=null)=>{
      const key=signs.join(',');
      if(!samples.has(key))samples.set(key,{signs,driver});
    };
    const zero=axes.map(()=>0);
    add(zero);
    for(const [j,axis] of axes.entries())for(const sign of [-1,1]) {
      const signs=zero.slice();signs[j]=sign;add(signs,axis.index);
    }
    // An independently estimated row has one error source per car. To rank
    // the entire row, exercise both endpoints together while all other input
    // errors remain zero. This includes A-high/B-low and its reverse.
    for(const index of new Set(axes.map(axis=>axis.index))) {
      const positions=axes.map((axis,j)=>axis.index===index?j:-1).filter(j=>j>=0);
      if(positions.length!==2)continue;
      for(const a of [-1,1])for(const b of [-1,1]) {
        const signs=zero.slice();signs[positions[0]]=a;signs[positions[1]]=b;
        add(signs,index);
      }
    }
    for(let mask=0;mask<2**axes.length;mask++)add(axes.map((_,j)=>mask&(1<<j)?1:-1));
    return [...samples.values()];
  }
  function differences(result) {
    const values={};
    for(const key of metricKeys) {
      const section=key==='frontTransferKg'?'loads':'metrics';
      values[key]=result.candidate[section][key]-result.baseline[section][key];
    }
    return values;
  }
  function variation(config,inputs,axes,signs) {
    const sampled={...config,overrides:{...config.overrides}};
    for(const side of sides) {
      const kind=config[side],bank=config.overrides[side];
      sampled.overrides[side]={...bank,[kind]:{...bank[kind]}};
    }
    const offsets=inputs.map(()=>({baseline:0,candidate:0}));
    axes.forEach(({index,targets},j)=>{for(const side of targets)offsets[index][side]=inputs[index].margin*signs[j];});
    const witness=[];
    for(const row of inputs)for(const side of sides) {
      const delta=offsets[row.index][side];
      // A native edit can flow into B through built-in component inheritance.
      // For an A-only sample explicitly hold the B value at its nominal station.
      const pinCandidate=side==='candidate'&&offsets[row.index].baseline!==0&&row.candidate!==null;
      if(!delta&&!pinCandidate)continue;
      const value=row[side]+delta,[lo,hi]=arch.bounds[row.field];
      if(value<lo||value>hi)return {error:(side==='baseline'?'A':'B')+' '+row.label+'超出模型范围。'};
      const bank=sampled.overrides[side][sampled[side]];
      bank[row.part]={...bank[row.part],[row.field]:value};
      if(delta!==0)witness.push({index:row.index,label:row.label,side,value,delta});
    }
    return {sampled,witness};
  }
  function initialReport(nominal,inputs) {
    return Object.fromEntries(metricKeys.map(key=>{
      const v=nominal[key];
      return [key,{nominal:v,min:v,max:v,status:'zero',drivers:inputs.map(row=>({
        index:row.index,label:row.label,impact:0,min:v,max:v,valid:0,invalid:0
      })),witnesses:{min:[],max:[]}}];
    }));
  }
  function classify(min,max,invalid) {
    const eps=1e-10*Math.max(1,Math.abs(min),Math.abs(max));
    if(min< -eps&&max>eps)return 'reverses';
    if(invalid)return 'incomplete';
    if(min>eps)return 'positive';
    if(max< -eps)return 'negative';
    if(min>= -eps&&max<=eps)return 'zero';
    return 'touches';
  }
  function analyze(pair,dynamics,configuration,vehicle,settings) {
    const cases={total:0,valid:0,invalid:0,firstError:null,contactWarnings:0,dimensions:0};
    const failed=error=>({error,inputs:[],metrics:{},cases});
    let cfg,rows;
    try { cfg=arch.clean(configuration);rows=clean(settings).rows; } catch(error) { return failed(error.message); }
    const base=arch.compare(pair,dynamics,cfg,vehicle);
    if(!base.baseline||!base.candidate)return failed(base.error||'原车或对照布局无有效结果。');
    const nominal=differences(base),inputs=describe(rows,base),axes=axesFor(inputs);
    const metrics=initialReport(nominal,inputs),samples=casesFor(axes);
    cases.total=samples.length;cases.dimensions=axes.length;
    for(const {signs,driver} of samples) {
      let result=base,witness=[],error=null;
      if(signs.some(Boolean)) {
        const variant=variation(cfg,inputs,axes,signs);
        error=variant.error;
        if(!error) {
          witness=variant.witness;result=arch.compare(pair,dynamics,variant.sampled,vehicle);
          error=result.error;
        }
      }
      if(error) {
        cases.invalid++;cases.firstError??=error;
        if(driver!==null)for(const key of metricKeys)metrics[key].drivers[driver].invalid++;
        continue;
      }
      cases.valid++;
      if(sides.some(side=>result[side].loads.validContact===false))cases.contactWarnings++;
      const values=differences(result);
      for(const key of metricKeys) {
        const output=metrics[key],v=values[key];
        if(v<output.min){output.min=v;output.witnesses.min=witness;}
        if(v>output.max){output.max=v;output.witnesses.max=witness;}
        if(driver!==null) {
          const d=output.drivers[driver];d.valid++;
          d.min=Math.min(d.min,v);d.max=Math.max(d.max,v);
          d.impact=Math.max(d.impact,Math.abs(v-output.nominal));
        }
      }
    }
    for(const key of metricKeys) {
      const m=metrics[key];m.status=classify(m.min,m.max,cases.invalid);
      m.drivers.sort((a,b)=>b.impact-a.impact||a.index-b.index);
    }
    return {error:null,inputs,metrics,cases};
  }
  root.GodslayerSensitivity=Object.freeze({defaults,clean,validate,analyze,metricDefs,fieldDefs,partDefs});
})(typeof window==='undefined'?globalThis:window);
