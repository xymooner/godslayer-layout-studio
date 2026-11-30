(function (root) {
  'use strict';

  // Concept-study inputs. x starts at the front axle and increases rearward.
  // y is positive to the vehicle's right. All distances, including kz, are mm.
  const limits = Object.freeze({
    wheelbase: Object.freeze([1800, 3400]),
    mass: Object.freeze([0, 2500]),
    x: Object.freeze([-1200, 4200]),
    y: Object.freeze([-1400, 1400]),
    z: Object.freeze([0, 2000]),
    kz: Object.freeze([0, 2500])
  });
  const initialWheelbase = 2450;
  const templates = [
    { id: 'body', name: '车身及固定件', color: '#94A5B1', mass: 555, x: 1120, y: 0, kz: 1150 },
    { id: 'engine', name: '动力总成', color: '#F39555', mass: 210, x: -90, y: 0, kz: 330 },
    { id: 'driver', name: '驾驶员与座椅', color: '#57CFC2', mass: 90, x: 960, y: -335, kz: 220 },
    { id: 'tank', name: '油箱与燃油', color: '#E6BD66', mass: 35, x: 1600, y: 100, kz: 270 },
    { id: 'frontAxle', name: '前轴簧下总成', color: '#91A7D9', mass: 78, x: 0, y: 0, kz: 660 },
    { id: 'rearAxle', name: '后轴簧下总成', color: '#A594D7', mass: 72, x: initialWheelbase, y: 0, kz: 660 }
  ];
  const knownIds = new Set(templates.map(component => component.id));
  const numericFields = ['mass', 'x', 'y', 'kz'];

  function createScenario(layout) {
    if (layout !== 'ff' && layout !== 'mr') {
      throw new RangeError('Unknown reference layout');
    }
    const components = templates.map(component => ({ ...component, label: component.name }));
    if (layout === 'mr') components.find(component => component.id === 'engine').x = 1830;
    return { wheelbase: initialWheelbase, components };
  }

  function inRange(value, range) {
    return Number.isFinite(value) && value >= range[0] && value <= range[1];
  }

  function validate(scenario) {
    if (scenario?.architecture !== undefined) return root.GodslayerArchitecture?.validScenario(scenario) === true;
    if(root.GodslayerPowertrain?.valid(scenario)) return true;
    if (!scenario || !inRange(scenario.wheelbase, limits.wheelbase) ||
        !Array.isArray(scenario.components) || scenario.components.length !== templates.length) return false;
    const ids = new Set();
    let mass = 0;
    for (const component of scenario.components) {
      if (!component || !knownIds.has(component.id) || ids.has(component.id)) return false;
      if (!numericFields.every(key => inRange(component[key], limits[key])) ||
          (component.z !== undefined && !inRange(component.z, limits.z))) return false;
      ids.add(component.id);
      mass += component.mass;
    }
    return mass > 0;
  }

  function calculate(scenario) {
    if (!validate(scenario)) throw new RangeError('Invalid geometry or component mass');
    let mass = 0;
    let xMoment = 0;
    let yMoment = 0;
    for (const component of scenario.components) {
      mass += component.mass;
      xMoment += component.mass * component.x;
      yMoment += component.mass * component.y;
    }
    const cgX = xMoment / mass;
    const cgY = yMoment / mass;
    const rearKg = xMoment / scenario.wheelbase;
    const frontKg = mass - rearKg;
    let yawInertia = 0;
    for (const component of scenario.components) {
      const dx = (component.x - cgX) / 1000;
      const dy = (component.y - cgY) / 1000;
      const kz = component.kz / 1000;
      // I about each component centroid is m*kz². Transfer it to the vehicle CG.
      yawInertia += component.mass * (kz * kz + dx * dx + dy * dy);
    }
    const result = {
      mass, cgX, cgY, frontKg, rearKg,
      frontPct: 100 * frontKg / mass,
      rearPct: 100 * rearKg / mass,
      yawInertia
    };
    if (scenario.components.every(c => c.z !== undefined)) {
      result.cgZ = scenario.components.reduce((sum, c) => sum + c.mass * c.z, 0) / mass;
    }
    return result;
  }

  // Keep the rear assembly at its current offset from the rear contact line.
  // Other component coordinates are anchored to the front-axle datum.
  function setWheelbase(scenario, nextWheelbase) {
    if (!validate(scenario) || !inRange(nextWheelbase, limits.wheelbase)) {
      throw new RangeError('Wheelbase or scenario outside model limits');
    }
    const rearAxle = scenario.components.find(component => component.id === 'rearAxle');
    const nextRearX = rearAxle.x + (nextWheelbase - scenario.wheelbase);
    if (!inRange(nextRearX, limits.x)) throw new RangeError('Rear assembly outside coordinate limits');
    rearAxle.x = nextRearX;
    scenario.wheelbase = nextWheelbase;
    return scenario;
  }

  root.GodslayerModel = Object.freeze({ createScenario, calculate, validate, setWheelbase, limits });
})(typeof window === 'undefined' ? globalThis : window);
