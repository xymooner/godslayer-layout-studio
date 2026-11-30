(function (root) {
  'use strict';

  // Distances use mm, wheel reactions use kg equivalent (Fz / g), and
  // roll rates use kN·m/degree. x increases rearward and y to vehicle right.
  const gravity = 9.80665;
  const limits = Object.freeze({
    sprungHeight: [50,1500], frontUnsprungHeight: [0,900], rearUnsprungHeight: [0,900],
    frontTrack: [800,2400], rearTrack: [800,2400],
    frontRollCenter: [-250,650], rearRollCenter: [-250,650],
    frontRollRate: [0.05,25], rearRollRate: [0.05,25], chassisRate: [0,200]
  });
  const conditionLimits = Object.freeze({brakeG:[0,3], lateralG:[-3,3]});
  Object.values(limits).forEach(Object.freeze);
  Object.values(conditionLimits).forEach(Object.freeze);

  function defaults() {
    return {
      sprungHeight:510, frontUnsprungHeight:270, rearUnsprungHeight:270,
      frontTrack:1440, rearTrack:1430, frontRollCenter:60, rearRollCenter:100,
      frontRollRate:1.5, rearRollRate:1, chassisRate:8
    };
  }

  function within(input, ranges) {
    return !!input && Object.entries(ranges).every(([key,[min,max]]) =>
      Number.isFinite(input[key]) && input[key] >= min && input[key] <= max);
  }
  const validate = params => within(params, limits);
  const validateCondition = condition => within(condition, conditionLimits);

  // This closure distributes the left/right gravity moment of each component
  // between front and rear by its longitudinal lever arms. A separately
  // adjustable diagonal corner-weight preload is assumed zero.
  function staticDistribution(scenario, setup) {
    let frontSide = 0, rearSide = 0, sprungFront = 0, sprungRear = 0;
    let frontHeightMoment = 0, rearHeightMoment = 0;
    for (const component of scenario.components) {
      const rearPart = component.mass * component.x / scenario.wheelbase;
      const frontPart = component.mass - rearPart;
      frontSide += frontPart * component.y / setup.frontTrack;
      rearSide += rearPart * component.y / setup.rearTrack;
      if (component.id !== 'frontAxle' && component.id !== 'rearAxle') {
        sprungFront += frontPart;
        sprungRear += rearPart;
        const dz = (component.z ?? setup.sprungHeight) - setup.sprungHeight;
        frontHeightMoment += frontPart * dz;
        rearHeightMoment += rearPart * dz;
      }
    }
    return {frontSide,rearSide,sprungFront,sprungRear,frontHeightMoment,rearHeightMoment};
  }

  function corners(frontKg, rearKg, frontSide, rearSide) {
    return {
      fl:frontKg/2-frontSide, fr:frontKg/2+frontSide,
      rl:rearKg/2-rearSide, rr:rearKg/2+rearSide
    };
  }

  // Quasi-static, small-angle, two-station torsion model.
  // [Kf+Kc  -Kc   ][phi_f] = [Mf]
  // [ -Kc   Kr+Kc ][phi_r]   [Mr]
  // The elastic torques delivered to the ground are Kf*phi_f and Kr*phi_r.
  function rollEquilibrium(frontNm, rearNm, setup) {
    const kf = setup.frontRollRate * 1000;
    const kr = setup.rearRollRate * 1000;
    const kc = setup.chassisRate * 1000;
    const determinant = kf*kr + kc*(kf+kr);
    const twistDeg = (kr*frontNm - kf*rearNm) / determinant;
    const chassisTorqueNm = kc*twistDeg;
    const frontElasticNm = frontNm - chassisTorqueNm;
    const rearElasticNm = rearNm + chassisTorqueNm;
    return {
      rollFrontDeg:frontElasticNm/kf, rollRearDeg:rearElasticNm/kr,
      twistDeg, chassisTorqueNm, frontElasticNm, rearElasticNm
    };
  }

  function transferPath(unsprungMass, unsprungHeight, sprungShare, rollCenter, elasticNm, track, lateralG) {
    const unsprungKg = lateralG * unsprungMass * unsprungHeight / track;
    const geometricKg = lateralG * sprungShare * rollCenter / track;
    const elasticKg = elasticNm / (gravity * track / 1000);
    return {unsprungKg, geometricKg, elasticKg, totalKg:unsprungKg + geometricKg + elasticKg};
  }

  function calculate(scenario, setup, condition) {
    if (!validate(setup) || !validateCondition(condition)) throw new RangeError('工况或底盘参数超出范围。');
    const model = root.GodslayerModel.calculate(scenario);
    const {brakeG,lateralG} = condition;
    const frontGroup = scenario.components.find(c => c.id === 'frontAxle');
    const rearGroup = scenario.components.find(c => c.id === 'rearAxle');
    const {frontSide,rearSide,sprungFront,sprungRear,frontHeightMoment,rearHeightMoment} = staticDistribution(scenario, setup);
    const sprungMass = sprungFront + sprungRear;
    const frontAxleZ = frontGroup.z ?? setup.frontUnsprungHeight;
    const rearAxleZ = rearGroup.z ?? setup.rearUnsprungHeight;
    const cgZ = (sprungMass * setup.sprungHeight + frontGroup.mass * frontAxleZ +
      rearGroup.mass * rearAxleZ + frontHeightMoment + rearHeightMoment) / model.mass;
    const frontTransferKg = model.mass * brakeG * cgZ / scenario.wheelbase;
    const frontKg = model.frontKg + frontTransferKg;
    const rearKg = model.rearKg - frontTransferKg;
    const frontRollNm = sprungFront * gravity * lateralG * (setup.sprungHeight - setup.frontRollCenter) / 1000 +
      frontHeightMoment * gravity * lateralG / 1000;
    const rearRollNm = sprungRear * gravity * lateralG * (setup.sprungHeight - setup.rearRollCenter) / 1000 +
      rearHeightMoment * gravity * lateralG / 1000;
    const roll = rollEquilibrium(frontRollNm, rearRollNm, setup);
    const front = transferPath(frontGroup.mass,frontAxleZ,sprungFront,setup.frontRollCenter,
      roll.frontElasticNm,setup.frontTrack,lateralG);
    const rear = transferPath(rearGroup.mass,rearAxleZ,sprungRear,setup.rearRollCenter,
      roll.rearElasticNm,setup.rearTrack,lateralG);
    const staticWheels = corners(model.frontKg,model.rearKg,frontSide,rearSide);
    const wheels = corners(frontKg,rearKg,frontSide+front.totalKg,rearSide+rear.totalKg);
    const loaded = w => Object.values(w).every(value => value > 1e-9);
    const validContact = loaded(wheels);
    const warnings = [];
    if (!loaded(staticWheels)) warnings.push('静态基线已有车轮卸载，初始四轮着地条件不成立。');
    if (!validContact) warnings.push('有车轮的法向反力达到零或负值，四轮接地解已失效。数值用于识别离地边界。');
    if (sprungFront < -1e-9 || sprungRear < -1e-9) warnings.push('簧载质心位于两轴以外，侧倾力矩的前后分配属于外推。');
    if (Math.abs(frontGroup.x) > 0.25*scenario.wheelbase ||
        Math.abs(rearGroup.x-scenario.wheelbase) > 0.25*scenario.wheelbase) {
      warnings.push('簧下总成已远离其所属车轴；其侧向惯性力矩仍从所属车轴传递。');
    }
    if (Math.max(Math.abs(roll.rollFrontDeg),Math.abs(roll.rollRearDeg)) > 10) {
      warnings.push('计算侧倾超过 10°，小角度线性近似的误差会增大。');
    }
    return {
      mass:model.mass, cgX:model.cgX, cgY:model.cgY, cgZ,
      copX:model.cgX - brakeG*cgZ, copY:model.cgY + lateralG*cgZ,
      frontKg,rearKg,frontTransferKg,rightTransferKg:front.totalKg+rear.totalKg,
      frontLateralKg:front.totalKg,rearLateralKg:rear.totalKg,
      staticWheels,wheels,rollFrontDeg:roll.rollFrontDeg,rollRearDeg:roll.rollRearDeg,
      twistDeg:roll.twistDeg,chassisTorqueNm:roll.chassisTorqueNm,validContact,warnings,
      paths:{front,rear}
    };
  }

  root.GodslayerLoads = Object.freeze({defaults,limits,conditionLimits,validate,validateCondition,calculate,gravity});
})(typeof window === 'undefined' ? globalThis : window);
