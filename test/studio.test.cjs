const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const studio = vm.createContext({});
studio.window = studio;
for (const name of [
  'model', 'powertrain', 'load-model', 'architecture-model',
  'i18n', 'en-core', 'en-comparison', 'en-chassis', 'en-power'
]) {
  const file = path.join(__dirname, '..', 'src', name + '.js');
  vm.runInContext(fs.readFileSync(file, 'utf8'), studio, { filename: file });
}
const model = studio.GodslayerModel;
const loads = studio.GodslayerLoads;
const close = (actual, expected) =>
  assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} differs from ${expected}`);

test('moving the powertrain changes static axle shares at constant mass', () => {
  const ff = model.calculate(model.createScenario('ff'));
  const mr = model.calculate(model.createScenario('mr'));
  close(ff.mass, mr.mass);
  close(ff.frontKg + ff.rearKg, ff.mass);
  close(mr.frontKg + mr.rearKg, mr.mass);
  assert.ok(mr.cgX > ff.cgX);
  assert.ok(mr.rearPct > ff.rearPct);
});

test('braking transfers load forward and conserves the sum of wheel loads', () => {
  const car = model.createScenario('ff');
  const setup = loads.defaults();
  const rest = loads.calculate(car, setup, { brakeG: 0, lateralG: 0 });
  const turn = loads.calculate(car, setup, { brakeG: 0.5, lateralG: 0.4 });
  const transfer = rest.mass * 0.5 * rest.cgZ / car.wheelbase;
  assert.ok(transfer > 0);
  close(turn.frontKg - rest.frontKg, transfer);
  close(rest.rearKg - turn.rearKg, transfer);
  close(Object.values(turn.wheels).reduce((sum, n) => sum + n, 0), rest.mass);
});

test('widening the AWD candidate rear track keeps the calibrated FR baseline intact', () => {
  const arch = studio.GodslayerArchitecture;
  const pair = { ff: model.createScenario('ff'), mr: model.createScenario('mr') };
  const dyn = {
    setups: { ff: loads.defaults(), mr: loads.defaults() },
    condition: { brakeG: 0.5, lateralG: 0.4 }
  };
  const cfg = Object.assign(arch.defaults(), { baseline: 'fr', candidate: 'awd', cgHeight: 500 });
  const before = arch.compare(pair, dyn, cfg);
  assert.equal(before.error, null);
  const rearTrack = before.candidate.setup.rearTrack;
  cfg.chassis.candidate.rearTrack = rearTrack + 40;
  const after = arch.compare(pair, dyn, cfg);
  assert.equal(after.error, null);
  assert.deepEqual(before.baseline, after.baseline);
  close(after.baseline.metrics.cgZ, 500);
  close(after.candidate.setup.rearTrack, rearTrack + 40);
  close(after.candidate.loads.rearLateralKg, before.candidate.loads.rearLateralKg * rearTrack / (rearTrack + 40));
  close(after.candidate.metrics.mass, before.candidate.metrics.mass);
});

test('English labels translate while saved Chinese names and units stay verbatim', () => {
  const tr = studio.GodslayerEnglish.english;
  assert.equal(tr('布局对比'), 'Layout comparison');
  assert.equal(tr('后轮距'), 'Rear track');
  assert.equal(tr('主减速器与差速器'), 'Final drive and differential');
  assert.equal(tr('已保存「布局对比」。'), 'Saved “布局对比”.');
  assert.equal(tr('当前车辆已切换至 布局对比，上一辆车已存入版本车库。'),
    'Switched to “布局对比”. The previous vehicle was saved to the version garage.');
  assert.equal(tr('1,155.7 kg·m²'), '1,155.7 kg·m²');
});
