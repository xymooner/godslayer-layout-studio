(function modificationModule(root) {
  'use strict';
  const wide = root.GodslayerWidebody;
  const loads = root.GodslayerLoads;
  const tires = root.GodslayerTires;
  const model = root.GodslayerModel;
  const modes = ['body', 'unsprung', 'combined'];
  function changeRange([min, max], scale = 1) {
    const span = (max - min) / scale;
    return Object.freeze([-span, span]);
  }
  const bounds = Object.freeze({
    frontFlare:changeRange(wide.bounds.flareFront), rearFlare:changeRange(wide.bounds.flareRear),
    frontTrack:changeRange(loads.limits.frontTrack), rearTrack:changeRange(loads.limits.rearTrack),
    frontTire:changeRange(tires.limits.widthF), rearTire:changeRange(tires.limits.widthR),
    frontUnsprung:changeRange(model.limits.mass, 2), rearUnsprung:changeRange(model.limits.mass, 2)
  });
  function defaults() {
    return {
      mode:'body', frontFlare:0, rearFlare:0, frontTrack:0, rearTrack:0,
      frontTire:0, rearTire:0, frontUnsprung:0, rearUnsprung:0
    };
  }
  const within = (value, [lo, hi]) => Number.isFinite(value) && value >= lo && value <= hi;
  function validate(config) {
    return modes.includes(config?.mode) && Object.entries(bounds).every(([key, range]) => within(config[key], range));
  }
  function clean(config) {
    if (!validate(config)) throw new RangeError('改装模式或改装增量超出可用范围。');
    const result = {mode:config.mode};
    for (const key of Object.keys(bounds)) result[key] = config[key];
    return result;
  }

  function effective(original, difference, range, label, unit) {
    const value = original + difference;
    if (!within(value, range)) {
      throw new RangeError(label + '改装后超出 ' + range[0] + '–' + range[1] + ' ' + unit + ' 的范围。');
    }
    return value;
  }

  function evaluate(scenario, setup, body, condition, packaging, layout) {
    const result = wide.calculate(scenario, setup, body, condition, packaging, layout);
    const mass = id => scenario.components.find(c => c.id === id).mass;
    return {...result, frontUnsprungKg:mass('frontAxle'), rearUnsprungKg:mass('rearAxle')};
  }

  function compare(scenario, setup, body, condition, packaging, layout, config) {
    let before = null;
    try {
      before = evaluate(scenario, setup, body, condition, packaging, layout);
      const mods = clean(config);
      const newBody = {...body}, newSetup = {...setup};
      let newScenario = scenario;
      if (mods.mode !== 'unsprung') {
        newBody.flareFront = effective(body.flareFront, mods.frontFlare, wide.bounds.flareFront, '前轮眉单侧外扩量', 'mm');
        newBody.flareRear = effective(body.flareRear, mods.rearFlare, wide.bounds.flareRear, '后轮眉单侧外扩量', 'mm');
      }
      if (mods.mode !== 'body') {
        // Each user input is per wheel; the studio stores one component per
        // axle. Replacing only those two records preserves geometry and inertia radii.
        const components = scenario.components.map(c => {
          if (c.id === 'frontAxle') return {...c,
            mass:effective(c.mass, 2 * mods.frontUnsprung, model.limits.mass, '前轴簧下总质量', 'kg')};
          if (c.id === 'rearAxle') return {...c,
            mass:effective(c.mass, 2 * mods.rearUnsprung, model.limits.mass, '后轴簧下总质量', 'kg')};
          return c;
        });
        newScenario = {...scenario, components};
        if (!model.validate(newScenario)) throw new RangeError('改装后的车辆总质量需大于零。');
      }
      if (mods.mode === 'combined') {
        newSetup.frontTrack = effective(setup.frontTrack, mods.frontTrack, loads.limits.frontTrack, '前轮距', 'mm');
        newSetup.rearTrack = effective(setup.rearTrack, mods.rearTrack, loads.limits.rearTrack, '后轮距', 'mm');
        newSetup.widthF = effective(setup.widthF, mods.frontTire, tires.limits.widthF, '前胎宽', 'mm');
        newSetup.widthR = effective(setup.widthR, mods.rearTire, tires.limits.widthR, '后胎宽', 'mm');
      }
      return {before, after:evaluate(newScenario, newSetup, newBody, condition, packaging, layout), error:null};
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      return {before, after:null, error:error.message};
    }
  }

  root.GodslayerMods = Object.freeze({defaults, bounds, validate, clean, compare});
})(typeof window === 'undefined' ? globalThis : window);
