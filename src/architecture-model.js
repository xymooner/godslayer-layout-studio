(function architectureModule(root) {
  'use strict';
  const model = root.GodslayerModel, loads = root.GodslayerLoads, power = root.GodslayerPowertrain;
  const names = Object.freeze({ff:'前置前驱', fr:'前置后驱', awd:'前置四驱', mr:'中置后驱'});
  const kinds = Object.keys(names), sides = ['baseline', 'candidate'];
  const shellIds = ['body','driver','tank','frontAxle','rearAxle'];
  const common = [...shellIds, 'engine','gearbox','differential'];
  const partIds = {ff:common, fr:[...common,'propShaft'], awd:[...common,'transfer','propShaft','rearDiff'], mr:common};
  const bounds = Object.freeze(Object.fromEntries(['mass','x','y','z','kz'].map(k => [k,model.limits[k]])));
  const chassisBounds = Object.freeze({...loads.limits,...root.GodslayerTires?.limits});
  const within = (v, [lo,hi]) => Number.isFinite(v) && v >= lo && v <= hi;
  const entry = v => v !== null && typeof v === 'object' && !Array.isArray(v);
  const part = (s, id) => s.components.find(c => c.id === id);
  const byKind = () => Object.fromEntries(kinds.map(k => [k,{}]));
  function defaults() {
    return {baseline:'ff',candidate:'mr',cgHeight:null,heightRange:null,
      wheelbases:{baseline:null,candidate:null},reference718:{baseline:false,candidate:false},chassis:{baseline:{},candidate:{}},
      overrides:{baseline:byKind(),candidate:byKind()}};
  }
  function clean(source) {
    if (!kinds.includes(source?.baseline) || !kinds.includes(source?.candidate) ||
        !(source.cgHeight === null || within(source.cgHeight,bounds.z))) throw new RangeError('架构选择或实测重心高度无效。');
    const result = defaults();
    result.baseline = source.baseline; result.candidate = source.candidate; result.cgHeight = source.cgHeight;
    if (source.chassis !== undefined) {
      if (!entry(source.chassis)) throw new RangeError('底盘参数记录无效。');
      for (const [side,patch] of Object.entries(source.chassis)) {
        if (!sides.includes(side) || !entry(patch)) throw new RangeError('底盘参数的方案或格式无效。');
        for (const [key,value] of Object.entries(patch)) {
          if (!Object.hasOwn(chassisBounds,key) || !within(value,chassisBounds[key])) throw new RangeError('轮距、轮胎或底盘参数超出范围。');
          result.chassis[side][key]=value;
        }
      }
    }
    if (source.wheelbases !== undefined) {
      const values = source.wheelbases;
      if (!entry(values) || Object.keys(values).some(k => !sides.includes(k)) ||
          !sides.every(k => values[k] === null || within(values[k],model.limits.wheelbase))) {
        throw new RangeError('基准车和候选车的轴距应留空或在 1800–3400 mm 范围内。');
      }
      result.wheelbases = {baseline:values.baseline,candidate:values.candidate};
    }
    if (source.reference718 !== undefined) {
      const flags = source.reference718;
      if (!entry(flags) || Object.keys(flags).some(k => !sides.includes(k)) ||
          !sides.every(k => typeof flags[k] === 'boolean')) throw new RangeError('718 参考布置标记无效。');
      result.reference718 = {baseline:flags.baseline,candidate:flags.candidate};
    }
    if (source.heightRange !== undefined && source.heightRange !== null) {
      const range = source.heightRange;
      if (!entry(range) || !within(range.low,bounds.z) || !within(range.high,bounds.z) || range.low > range.high) {
        throw new RangeError('重心高度区间需满足 0 ≤ 下限 ≤ 上限 ≤ 2000 mm。');
      }
      result.heightRange = {low:range.low,high:range.high};
    }
    for (const side of sides) {
      const bank = source.overrides?.[side];
      if (!entry(bank) || Object.keys(bank).some(k => !kinds.includes(k))) throw new RangeError('缺少有效的架构部件记录。');
      for (const kind of kinds) {
        const overrides = bank[kind];
        if (!entry(overrides)) throw new RangeError('缺少有效的架构部件记录。');
        for (const [id, values] of Object.entries(overrides)) {
          if (!partIds[kind].includes(id) || !entry(values)) throw new RangeError('部件与所选架构不符。');
          const patch = {};
          for (const [key,v] of Object.entries(values)) {
            if (!Object.hasOwn(bounds,key) || !within(v,bounds[key])) throw new RangeError('部件质量、坐标或回转半径超出范围。');
            patch[key] = v;
          }
          if (Object.keys(patch).length) result.overrides[side][kind][id] = patch;
        }
      }
    }
    return result;
  }
  function validate(source) {
    try { clean(source); return true; } catch (e) { if (e instanceof RangeError) return false; throw e; }
  }
  function validScenario(scenario) {
    if (!kinds.includes(scenario?.architecture) || !within(scenario.wheelbase,model.limits.wheelbase) ||
        !Array.isArray(scenario.components)) return false;
    const required = partIds[scenario.architecture], seen = new Set();
    if (scenario.components.length !== required.length) return false;
    for (const c of scenario.components) {
      if (!c || !required.includes(c.id) || seen.has(c.id) || !Object.entries(bounds).every(([k,r]) => within(c[k],r))) return false;
      seen.add(c.id);
    }
    return scenario.components.some(c => c.mass > 0);
  }
  // These illustrative mass-centre stations describe a longitudinal mid-engine
  // and rear transaxle. None of the dimensions are Porsche production dimensions.
  function references718(L) {
    if (!within(L,model.limits.wheelbase)) throw new RangeError('轴距超出范围。');
    return {engine:{x:L-520,y:0},gearbox:{x:L+260,y:0},differential:{x:L,y:0}};
  }
  const driveZ = {
    ff:{engine:505,gearbox:385,differential:300}, fr:{engine:465,gearbox:340,differential:300},
    awd:{engine:495,gearbox:390,differential:325}, mr:{engine:380,gearbox:335,differential:297}
  };
  // Reconstruct only the reference pose for extracting edits. A change of
  // gearbox side in a transverse car is not a lateral offset on a longitudinal car.
  function referenceSource(key, source) {
    const reference = model.createScenario(key);
    model.setWheelbase(reference,source.wheelbase);
    power.setArchitecture(reference,key,source.powertrain);
    return reference;
  }
  function driveParts(kind, pair, L) {
    const key = kind === 'mr' ? 'mr' : 'ff', source = pair[key], p = source.powertrain;
    const rearPose = kind === 'mr' && p.orientation === 'longitudinal' && p.gearboxSide === 'rear' && p.differentialMount === 'integrated';
    const original = referenceSource(key,source);
    const target = kind === 'mr' ? references718(L) :
      {engine:{x:kind === 'fr' ? 240 : 110,y:0}, gearbox:{x:kind === 'fr' ? 780 : 575,y:0},
        differential:{x:kind === 'fr' ? L : 0,y:0}};
    const list = ['engine','gearbox','differential'].map(id => {
      const c = part(source,id), ref = part(original,id);
      let x = c.x, y = c.y;
      if (rearPose) x += L - source.wheelbase;
      else if (kind !== 'ff') {
        x = target[id].x + (c.x - ref.x);
        y = target[id].y + (c.y - ref.y);
      }
      const label = id === 'engine' ? '发动机' : id === 'differential' ?
        (kind === 'awd' || kind === 'ff' ? '前差速器与主减速' : '后差速器与主减速') :
        (kind === 'mr' ? '六速齿轮组（含分摊壳体）' : '变速箱（已扣除差速器）');
      return {...c,name:label,label,x,y,z:c.z ?? driveZ[kind][id]};
    });
    const extra = (id,label,color,mass,x,z,kz) => ({id,name:label,label,color,mass,x,y:0,z,kz});
    // The front-drive reference transmission already contains one final drive.
    // FR relocates it. AWD retains it and adds a second final drive and coupling.
    if (kind === 'awd') list.push(extra('transfer','分动机构 / 中央耦合器','#DF8A9B',14,810,335,130));
    if (kind === 'fr' || kind === 'awd') {
      const forward = kind === 'fr' ? list.find(c => c.id === 'gearbox').x : 810;
      const aft = kind === 'fr' ? list.find(c => c.id === 'differential').x : L;
      list.push(extra('propShaft','纵向传动轴','#8AC3D3',18,(forward+aft)/2,255,Math.abs(aft-forward)/Math.sqrt(12)));
    }
    if (kind === 'awd') list.push(extra('rearDiff','后差速器与主减速','#AA9BD9',17,L,300,130));
    return list;
  }
  function shellHeights(setup) {
    return {body:setup.sprungHeight,driver:setup.sprungHeight+130,tank:Math.max(0,setup.sprungHeight-170),
      frontAxle:setup.frontUnsprungHeight,rearAxle:setup.rearUnsprungHeight};
  }
  function recipe(kind, pair, native, setup) {
    const z = shellHeights(setup);
    const shell = shellIds.map(id => { const c = part(native,id); return {...c,z:c.z ?? z[id]}; });
    return {architecture:kind,wheelbase:native.wheelbase,components:[...shell,...driveParts(kind,pair,native.wheelbase)]};
  }

  // x is measured from the front axle. The shell/occupants and front-mounted
  // equipment keep their stations. The rear assembly keeps its rear-axle offsets.
  // A propshaft midpoint moves half the rear-end displacement; only its assumed
  // slender-rod radius is recomputed. A measured/inherited radius stays explicit.
  function moveRearAxle(scenario, wheelbase, keepShaftRadius = false) {
    const offset = wheelbase - scenario.wheelbase;
    if (offset === 0) return;
    const kind = scenario.architecture;
    const rearMounts = {ff:[],fr:['differential'],awd:['rearDiff'],mr:['engine','gearbox','differential']};
    for (const id of ['rearAxle',...rearMounts[kind]]) part(scenario,id).x += offset;
    if (kind === 'fr' || kind === 'awd') {
      const shaft = part(scenario,'propShaft');
      shaft.x += offset / 2;
      if (!keepShaftRadius) {
        const front = part(scenario,kind === 'fr' ? 'gearbox' : 'transfer');
        const rear = part(scenario,kind === 'fr' ? 'differential' : 'rearDiff');
        shaft.kz = Math.abs(rear.x-front.x)/Math.sqrt(12);
      }
    }
    scenario.wheelbase = wheelbase;
  }

  function fitShell(scenario, profile, measuredZ, bodyPatch) {
    const body = part(scenario,'body');
    const mass = profile?.massKg ?? null, frontPct = profile?.frontPct ?? null;
    if (mass === null && frontPct === null && measuredZ === null) return;
    if ((mass !== null && (!Number.isFinite(mass) || mass <= 0)) ||
        (frontPct !== null && (mass === null || !within(frontPct,[0,100])))) throw new RangeError('原车称重或静态前轴占比无效。');
    const others = scenario.components.filter(c => c.id !== 'body');
    const otherMass = others.reduce((sum,c) => sum+c.mass,0);
    const total = mass ?? (body.mass+otherMass);
    const residual = mass === null ? body.mass : total-otherMass;
    if (!within(residual,bounds.mass)) throw new RangeError('原车硬件和称重所需的剩余车身质量超出范围。请复核部件质量。');
    function fittedValue(key, value, conflict) {
      const eps = 64*Number.EPSILON*Math.max(1,Math.abs(body[key]),Math.abs(value));
      if (Object.hasOwn(bodyPatch,key) && Math.abs(body[key]-value) > eps) throw new RangeError(conflict);
      body[key] = value;
    }
    fittedValue('mass',residual,'手填车身质量与原车总质量称重冲突。请清除车身质量覆盖值，或修改称重数据。');
    function fitMoment(key, required) {
      const otherMoment = others.reduce((sum,c) => sum+c.mass*c[key],0);
      const needed = required-otherMoment;
      if (residual === 0) {
        if (Math.abs(needed) <= 64*Number.EPSILON*Math.max(1,Math.abs(required),Math.abs(otherMoment))) return;
        throw new RangeError('剩余车身质量为零，无法拟合指定重心或轴荷。');
      }
      const coordinate = needed/residual;
      if (!within(coordinate,bounds[key])) throw new RangeError('拟合称重所需的车身重心超出模型范围。');
      fittedValue(key,coordinate,key === 'x' ?
        '手填车身纵向位置与原车前轴占比冲突。请清除车身 x 覆盖值，或修改轴荷数据。' :
        '手填车身高度与实测整车重心高度冲突。请清除车身 z 覆盖值，或修改实测高度。');
    }
    if (frontPct !== null) fitMoment('x',total*(100-frontPct)/100*scenario.wheelbase);
    if (measuredZ !== null) fitMoment('z',total*measuredZ);
  }
  function sensitivity(scenario, setup, condition) {
    // Paired deterministic sensitivity cases with all drivetrain centres shifted
    // vertically together and the shell fixed. This is not a confidence interval.
    const sweep = dz => {
      const components = scenario.components.map(c => shellIds.includes(c.id) ? c :
        {...c,z:Math.max(bounds.z[0],Math.min(bounds.z[1],c.z+dz))});
      return loads.calculate({...scenario,components},setup,condition);
    };
    const low = sweep(-30), high = sweep(30);
    return {marginMm:30,lowCgZ:low.cgZ,highCgZ:high.cgZ,
      lowFrontTransferKg:low.frontTransferKg,highFrontTransferKg:high.frontTransferKg};
  }
  function patchParts(scenario, patches) {
    for (const c of scenario.components) Object.assign(c,patches[c.id]);
  }
  function placeReference(scenario, enabled) {
    if (enabled && scenario.architecture === 'mr') patchParts(scenario,references718(scenario.wheelbase));
  }
  function evaluate(scenario, setup, condition) {
    if (!validScenario(scenario)) throw new RangeError('架构部件的位置、质量或回转半径超出范围。请核对部件参数。');
    return {kind:scenario.architecture,scenario,metrics:model.calculate(scenario),loads:loads.calculate(scenario,setup,condition),
      setup:{...setup},sensitivity:sensitivity(scenario,setup,condition),heightRange:null};
  }
  function compare(pair, dynamics, config, profile = null) {
    let baseline = null;
    try {
      const cfg = clean(config);
      if (!power.valid(pair?.ff) || !power.valid(pair?.mr)) throw new RangeError('工作台原始布局数据无效。');
      const key = cfg.baseline === 'mr' ? 'mr' : 'ff', native = pair[key], nativeSetup = dynamics?.setups?.[key];
      if (!loads.validate(nativeSetup) || !loads.validateCondition(dynamics?.condition)) throw new RangeError('原车底盘或共用工况无效。');
      const setup = {...nativeSetup,...cfg.chassis.baseline};
      const candidateSetup = {...setup,...cfg.chassis.candidate};
      const source = recipe(cfg.baseline,pair,native,setup);
      moveRearAxle(source,cfg.wheelbases.baseline ?? native.wheelbase);
      placeReference(source,cfg.reference718.baseline);
      const nativeEdits = cfg.overrides.baseline[cfg.baseline];
      patchParts(source,nativeEdits);
      fitShell(source,profile,cfg.cgHeight,nativeEdits.body ?? {});
      baseline = evaluate(source,setup,dynamics.condition);
      if (cfg.heightRange) {
        const {low,high} = cfg.heightRange;
        const perMm = baseline.metrics.mass*dynamics.condition.brakeG/source.wheelbase;
        baseline.heightRange = {low,high,brakeLowKg:perMm*low,brakeHighKg:perMm*high};
      }
      let other;
      if (cfg.candidate === cfg.baseline) {
        other = {...source,components:source.components.map(c => ({...c}))};
      } else {
        other = recipe(cfg.candidate,pair,native,setup);
        moveRearAxle(other,source.wheelbase);
        for (const id of shellIds) Object.assign(part(other,id),part(source,id));
        // An explicitly weighed engine stays with the comparison vehicle.
        // The mounting position and gearbox/final-drive records are architecture-specific.
        for (const field of ['mass','kz']) {
          if (Object.hasOwn(nativeEdits.engine ?? {},field)) part(other,'engine')[field] = part(source,'engine')[field];
        }
      }
      // A calibrated shell carries its measured offset into B. Group-height
      // changes move only components whose height came from that group.
      const baseHeights=shellHeights(setup), candidateHeights=shellHeights(candidateSetup);
      for (const id of shellIds) {
        if (part(native,id).z === undefined && nativeEdits[id]?.z === undefined) {
          part(other,id).z += candidateHeights[id]-baseHeights[id];
        }
      }
      const fixedRadius = cfg.baseline === cfg.candidate && Object.hasOwn(nativeEdits.propShaft ?? {},'kz');
      moveRearAxle(other,cfg.wheelbases.candidate ?? source.wheelbase,fixedRadius);
      placeReference(other,cfg.reference718.candidate);
      patchParts(other,cfg.overrides.candidate[cfg.candidate]);
      const candidate = evaluate(other,candidateSetup,dynamics.condition);
      return {baseline,candidate,error:null};
    } catch (e) {
      if (!(e instanceof RangeError)) throw e;
      return {baseline,candidate:null,error:e.message};
    }
  }
  root.GodslayerArchitecture = Object.freeze({defaults,validate,clean,names,bounds,chassisBounds,validScenario,references718,compare});
})(typeof window === 'undefined' ? globalThis : window);
