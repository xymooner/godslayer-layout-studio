(function widebodyModule(root) {
  'use strict';

  const bounds = Object.freeze({
    baseFront: Object.freeze([800, 3000]),
    baseRear: Object.freeze([800, 3000]),
    flareFront: Object.freeze([0, 200]),
    flareRear: Object.freeze([0, 200])
  });

  function defaults() {
    // Assumed lip-to-lip spans at axle height, independently replaceable by measurements.
    return {baseFront:1670, baseRear:1670, flareFront:0, flareRear:0, provenance:'assumed'};
  }

  function within(value, [low, high]) {
    return Number.isFinite(value) && value >= low && value <= high;
  }

  function validate(body) {
    return (body?.provenance === 'assumed' || body?.provenance === 'measured') &&
      Object.entries(bounds).every(([key, range]) => within(body[key], range));
  }

  function clean(body) {
    if (!validate(body)) throw new RangeError('轮拱基准宽度、单侧外扩量或尺寸来源无效。');
    const {baseFront, baseRear, flareFront, flareRear, provenance} = body;
    return {baseFront, baseRear, flareFront, flareRear, provenance};
  }

  // Horizontal projection on level ground, both tyres straight and centred
  // on their contact lines. Positive gap means the shoulder is inside the lip.
  function axle(baseWidth, flare, track, tireWidth) {
    const archWidth = baseWidth + 2 * flare;
    const tireSpan = track + tireWidth;
    return {baseWidth, flare, archWidth, track, tireWidth, tireSpan, gap:(archWidth - tireSpan) / 2};
  }

  function rearShafts(wheelbase, track, config) {
    const packaging = root.GodslayerPackaging;
    if (!packaging.validate(config)) throw new RangeError('半轴输出法兰布置参数无效。');
    const {wheelLeft, wheelRight, outputLeft, outputRight, warning} =
      packaging.fixtureGeometry(wheelbase, track, config.fixture);
    const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    return {
      leftMm:distance(outputLeft, wheelLeft), rightMm:distance(outputRight, wheelRight),
      wheelLeft, wheelRight, outputLeft, outputRight, warning
    };
  }

  function calculate(scenario, setup, body, condition, packConfig, layout) {
    if (!['ff','fr','awd','mr'].includes(layout)) throw new RangeError('请选择有效的动力总成布局。');
    if (!validate(body)) throw new RangeError('轮拱几何参数无效。');
    const tireLimits = root.GodslayerTires.limits;
    if (!within(setup?.widthF, tireLimits.widthF) || !within(setup?.widthR, tireLimits.widthR)) {
      throw new RangeError('轮胎名义断面宽度无效。');
    }
    // Tracks affect the existing roll equilibrium. Fender and tyre spans only
    // enter the clearance calculation and add no spurious vertical reactions.
    const loads = root.GodslayerLoads.calculate(scenario, setup, condition);
    return {
      front:axle(body.baseFront, body.flareFront, setup.frontTrack, setup.widthF),
      rear:axle(body.baseRear, body.flareRear, setup.rearTrack, setup.widthR),
      loads,
      shafts:layout === 'mr' && packConfig !== null ? rearShafts(scenario.wheelbase, setup.rearTrack, packConfig) : null
    };
  }

  root.GodslayerWidebody = Object.freeze({bounds, defaults, validate, clean, calculate});
})(typeof window === 'undefined' ? globalThis : window);
