(function vehicleModule(root) {
  'use strict';
  const model = root.GodslayerModel;
  const loads = root.GodslayerLoads;
  const tires = root.GodslayerTires;
  const widebody = root.GodslayerWidebody;
  const layoutKeys = ['ff', 'mr'];
  const chassisKeys = ['frontTrack', 'rearTrack', 'widthF', 'widthR'];
  const archKeys = ['baseFront', 'baseRear'];
  const dimensionKeys = ['wheelbase', ...chassisKeys, ...archKeys];
  const referenceAssumptions = ['widthF', 'widthR', ...archKeys];
  const bounds = Object.freeze({
    wheelbase:model.limits.wheelbase,
    frontTrack:loads.limits.frontTrack, rearTrack:loads.limits.rearTrack,
    widthF:tires.limits.widthF, widthR:tires.limits.widthR,
    baseFront:widebody.bounds.baseFront, baseRear:widebody.bounds.baseRear,
    massKg:Object.freeze([1, model.createScenario('ff').components.length * model.limits.mass[1]]),
    frontPct:Object.freeze([0, 100])
  });

  function defaults() {
    const {frontTrack, rearTrack} = loads.defaults();
    const {widthF, widthR} = tires.defaults();
    const {baseFront, baseRear} = widebody.defaults();
    return {
      kind:'207', name:'207 两厢', make:'东风标致', year:'2010',
      wheelbase:model.createScenario('ff').wheelbase, frontTrack, rearTrack,
      widthF, widthR, baseFront, baseRear, massKg:null, frontPct:null,
      assumedFields:[...referenceAssumptions]
    };
  }

  const within = (value, [lo, hi]) => Number.isFinite(value) && value >= lo && value <= hi;
  function textField(value, max, label, required = false) {
    if (!required && value == null) return '';
    if (typeof value !== 'string') throw new RangeError(label + '需要使用文字。');
    const s = value.trim();
    if ((required && !s) || s.length > max || /[\x00-\x1f\x7f]/.test(s)) {
      throw new RangeError(label + '格式不符合要求。');
    }
    return s;
  }

  function clean(source) {
    if (source?.kind !== '207' && source?.kind !== 'custom') throw new RangeError('车型来源无效。');
    const name = textField(source.name, 64, '车型名称', true);
    const make = textField(source.make, 64, '品牌');
    const year = textField(source.year, 4, '年份');
    if (year && !/^\d{4}$/.test(year)) throw new RangeError('年份请填写四位数字。');
    const result = {kind:source.kind, name, make, year};
    for (const [key, range] of Object.entries(bounds)) {
      const value = source[key];
      if (value == null && (key === 'massKg' || key === 'frontPct')) result[key] = null;
      else if (within(value, range)) result[key] = value;
      else throw new RangeError('车型尺寸或称重目标超出可用范围。');
    }
    if (result.frontPct !== null && result.massKg === null) {
      throw new RangeError('校准前轴占比时，请同时填写同一称重工况下的整车总质量。');
    }
    const assumptions = Object.hasOwn(source, 'assumedFields') ? source.assumedFields :
      (source.kind === '207' ? referenceAssumptions : []);
    if (!Array.isArray(assumptions) || assumptions.length > dimensionKeys.length ||
        new Set(assumptions).size !== assumptions.length || !Array.from(assumptions).every(key => dimensionKeys.includes(key))) {
      throw new RangeError('估算尺寸标记包含重复项或未知字段。');
    }
    result.assumedFields = dimensionKeys.filter(key => assumptions.includes(key));
    return result;
  }

  function validate(source) {
    try { clean(source); return true; }
    catch (error) { if (error instanceof RangeError) return false; throw error; }
  }

  // State snapshots contain only the four JSON-serialisable experiment domains.
  // Complete all potentially failing geometry and mass updates on the private copy.
  function copyState(state) {
    const {layouts, dynamics, widebody:bodies, packaging} = state;
    if (!layoutKeys.every(key => model.validate(layouts?.[key]) &&
        loads.validate(dynamics?.setups?.[key]) && tires.validate(dynamics?.setups?.[key]) &&
        widebody.validate(bodies?.[key])) || !loads.validateCondition(dynamics?.condition) ||
        !root.GodslayerPackaging.validate(packaging)) throw new RangeError('车辆方案数据无效。');
    return JSON.parse(JSON.stringify({layouts, dynamics, widebody:bodies, packaging}));
  }

  function bounded(value, range, message) {
    const [lo, hi] = range;
    const tolerance = 32 * Number.EPSILON * Math.max(1, Math.abs(lo), Math.abs(hi));
    if (!Number.isFinite(value) || value < lo - tolerance || value > hi + tolerance) {
      throw new RangeError(message);
    }
    return Math.min(hi, Math.max(lo, value));
  }

  function fitBody(body, mass, moment, tolerance, layout) {
    if (mass === 0) {
      if (Math.abs(moment) > tolerance) {
        throw new RangeError(layout + ' 方案的车身剩余质量为零，无法产生所需的纵向质量矩。');
      }
    } else {
      body.x = bounded(moment / mass, model.limits.x,
        layout + ' 方案所需的车身纵向重心超出模型坐标范围。请核对称重数据和部件位置。');
    }
    body.mass = mass;
  }

  function calibratedMass(value, layout) {
    return bounded(value, model.limits.mass,
      layout + ' 方案所需的车身剩余质量超出部件范围。请核对总质量及其余部件质量。');
  }

  function calibrate(pair, profile) {
    const a = pair.ff.components.find(c => c.id === 'body');
    const b = pair.mr.components.find(c => c.id === 'body');
    let otherMass = 0, otherMoment = 0;
    for (const component of pair.ff.components) {
      if (component.id === 'body') continue;
      otherMass += component.mass;
      otherMoment += component.mass * component.x;
    }
    const massA = calibratedMass(profile.massKg - otherMass, 'A');
    const massB = calibratedMass(b.mass + (massA - a.mass), 'B');
    // Positive x measures rearward from the front axle. M*x = rear axle kg * wheelbase.
    const momentA = profile.frontPct === null ? massA * a.x :
      profile.massKg * ((100 - profile.frontPct) / 100) * pair.ff.wheelbase - otherMoment;
    const deltaMoment = momentA - a.mass * a.x;
    const momentB = b.mass * b.x + deltaMoment;
    const tolerance = 32 * Number.EPSILON * Math.max(1,
      Math.abs(otherMoment), Math.abs(a.mass * a.x), Math.abs(b.mass * b.x), Math.abs(momentA));
    fitBody(a, massA, momentA, tolerance, 'A');
    fitBody(b, massB, momentB, tolerance, 'B');
    for (const key of layoutKeys) {
      const {mass, frontKg, rearKg} = model.calculate(pair[key]);
      const eps = 32 * Number.EPSILON * mass;
      if (frontKg < -eps || rearKg < -eps) {
        throw new RangeError((key === 'ff' ? 'A' : 'B') + ' 方案的静态轴荷出现负值。请核对称重数据及部件布局。');
      }
    }
  }

  function apply(profile, previous, state, {fresh = false} = {}) {
    const next = clean(profile);
    const prior = previous == null ? null : clean(previous);
    const changed = key => fresh || !prior || prior[key] !== next[key];
    const result = copyState(state);
    for (const key of layoutKeys) {
      if (changed('wheelbase')) model.setWheelbase(result.layouts[key], next.wheelbase);
      for (const field of chassisKeys) {
        if (changed(field)) result.dynamics.setups[key][field] = next[field];
      }
      for (const field of archKeys) {
        const body = result.widebody[key];
        if (changed(field) && body[field] !== next[field]) {
          body[field] = next[field];
          body.provenance = 'assumed';
        }
      }
    }
    // A retired measurement leaves the last fitted body in place. Metadata edits
    // and unrelated track or arch changes preserve subsequent per-layout tuning.
    const fitMass = next.massKg !== null && changed('massKg');
    const fitSplit = next.frontPct !== null && (changed('frontPct') || changed('wheelbase'));
    if (fitMass || fitSplit) calibrate(result.layouts, next);
    return result;
  }

  root.GodslayerVehicle = Object.freeze({defaults, bounds, validate, clean, apply});
})(typeof window === 'undefined' ? globalThis : window);
