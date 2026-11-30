(function (root) {
  'use strict';

  // The two widths are nominal tyre section widths. Mean pressure is the
  // assumed footprint mean on the road, independently of inflation pressure.
  const limits = Object.freeze({
    widthF: Object.freeze([100, 400]),
    widthR: Object.freeze([100, 400]),
    widthFactor: Object.freeze([0.5, 1]),
    meanPressureKPa: Object.freeze([80, 500]),
    mu: Object.freeze([0.1, 2.5]),
    brakeFrontPct: Object.freeze([40, 85])
  });
  const initial = Object.freeze({
    widthF: 195, widthR: 195, widthFactor: 0.85, meanPressureKPa: 220, mu: 1,
    brakeFrontPct: 65
  });

  function defaults() {
    return { ...initial };
  }

  function within(value, [low, high]) {
    return Number.isFinite(value) && value >= low && value <= high;
  }

  function validate(setup) {
    return Boolean(setup) && Object.entries(limits).every(([key, range]) => within(setup[key], range));
  }

  // Fz = integral(p dA). An assumed mean p fixes the area; width changes
  // only the aspect ratio of this equivalent rectangle at constant Fz, p.
  function footprint(normalN, nominalWidthMm, setup) {
    if (!Number.isFinite(normalN) || !within(nominalWidthMm, limits.widthF) ||
        !within(setup?.meanPressureKPa, limits.meanPressureKPa) ||
        !within(setup?.widthFactor, limits.widthFactor)) {
      throw new RangeError('Invalid contact load, pressure or width');
    }
    if (normalN < 0) return null;
    const areaMm2 = normalN * 1000 / setup.meanPressureKPa;
    const widthMm = nominalWidthMm * setup.widthFactor;
    return { areaCm2: areaMm2 / 100, widthMm, lengthMm: areaMm2 / widthMm };
  }

  // Level ground, common isotropic friction coefficient, no aerodynamic
  // forces. The resultant demand / summed capacity is a necessary
  // whole-vehicle bound; it does not prescribe corner-force allocation.
  function demand(brakeG, lateralG, mu) {
    if (!Number.isFinite(brakeG) || !Number.isFinite(lateralG) || !within(mu, limits.mu)) {
      throw new RangeError('Invalid acceleration or friction coefficient');
    }
    return Math.hypot(brakeG, lateralG) / mu;
  }

  const corners = ['fl', 'fr', 'rl', 'rr'];

  // Body axes: brake force points rearward (+x), left turn force to the left
  // (-y). Wheels are symmetric about the body centreline on each axle.
  function wheelForces(scenario, loads, condition, setup) {
    if (!loads.validContact || !corners.every(key => loads.wheels[key] > 0)) return null;
    if (!within(setup.brakeFrontPct, limits.brakeFrontPct)) throw new RangeError('Invalid front brake bias');
    const weightN = loads.mass * root.GodslayerLoads.gravity;
    const brakeN = condition.brakeG * weightN;
    const sideN = -condition.lateralG * weightN;
    // Zero net yaw moment about the actual CG. Equal L/R braking on each
    // axle cancels its brake moment about the vehicle centreline. A CG offset
    // still gives the total braking force a yaw moment about the CG.
    const rearSideN = (loads.cgX * sideN - loads.cgY * brakeN) / scenario.wheelbase;
    const frontSideN = sideN - rearSideN;
    const frontBrakeN = brakeN * setup.brakeFrontPct / 100;
    const w = loads.wheels;
    const frontKg = w.fl + w.fr;
    const rearKg = w.rl + w.rr;
    return {
      fl: {brakeN: frontBrakeN / 2, sideN: frontSideN * w.fl / frontKg},
      fr: {brakeN: frontBrakeN / 2, sideN: frontSideN * w.fr / frontKg},
      rl: {brakeN: (brakeN - frontBrakeN) / 2, sideN: rearSideN * w.rl / rearKg},
      rr: {brakeN: (brakeN - frontBrakeN) / 2, sideN: rearSideN * w.rr / rearKg}
    };
  }

  function wheelDemand(scenario, loads, condition, setup) {
    if (!within(setup.mu, limits.mu)) throw new RangeError('Invalid friction coefficient');
    const forces = wheelForces(scenario, loads, condition, setup);
    if (!forces) return null;
    const result = {};
    for (const key of corners) {
      const {brakeN, sideN} = forces[key];
      const normalN = loads.wheels[key] * root.GodslayerLoads.gravity;
      result[key] = Math.hypot(brakeN, sideN) / (setup.mu * normalN);
    }
    return result;
  }

  root.GodslayerTires = Object.freeze({ limits, defaults, validate, footprint, demand, wheelForces, wheelDemand });
})(typeof window === 'undefined' ? globalThis : window);
