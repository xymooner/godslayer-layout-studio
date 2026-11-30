(function packagingModule(root) {
  'use strict';
  const orientations = ['transverse', 'longitudinal'];
  const parts = ['engine', 'gearbox', 'differential'];
  const fixtureLimits = {
    flangeX:[-1500,1500], flangeY:[-1000,1000], flangeSpan:[1,1200],
    wallX:[-3000,500], tailX:[-500,2500], keepFrontX:[-2500,1200],
    keepRearX:[-1500,2200], keepInnerY:[0,1500], keepOuterY:[1,2200]
  };
  const envelopeLimits = {length:[1,2500],width:[1,2000],dx:[-1000,1000],dy:[-1000,1000]};
  const flangeOffsetLimits = {dx:[-600,600],dy:[-600,600]};
  const boxSize = (length,width) => ({length,width,dx:0,dy:0});
  function defaults() {
    // Initial dimensions are layout examples, not a vehicle or component survey.
    return {
      fixture:{
        flangeX:-65,flangeY:0,flangeSpan:170,wallX:-675,tailX:525,
        keepFrontX:-250,keepRearX:135,keepInnerY:480,keepOuterY:775
      },
      envelopes:{
        transverse:{engine:boxSize(490,660),gearbox:boxSize(390,310),differential:boxSize(230,230)},
        longitudinal:{engine:boxSize(660,490),gearbox:boxSize(480,310),differential:boxSize(230,230)}
      },
      flangeOffsets:{transverse:{dx:0,dy:0},longitudinal:{dx:0,dy:0}},
      provenance:{
        fixture:'assumed',transverse:{engine:'assumed',gearbox:'assumed',differential:'assumed'},
        longitudinal:{engine:'assumed',gearbox:'assumed',differential:'assumed'}
      }
    };
  }
  function within(source,ranges) {
    return source && Object.entries(ranges).every(([k,[lo,hi]])=>
      Number.isFinite(source[k]) && source[k]>=lo && source[k]<=hi);
  }
  const knownSource = value => value==='assumed' || value==='measured';
  function validate(settings) {
    const f=settings?.fixture;
    if (!within(f,fixtureLimits) || f.wallX>=f.tailX || f.keepFrontX>=f.keepRearX ||
        f.keepInnerY>=f.keepOuterY || !knownSource(settings?.provenance?.fixture)) return false;
    return orientations.every(o=>
      within(settings.flangeOffsets?.[o],flangeOffsetLimits) && parts.every(id=>
        within(settings.envelopes?.[o]?.[id],envelopeLimits) && knownSource(settings.provenance?.[o]?.[id])));
  }
  function copyFields(value,ranges) {
    return Object.fromEntries(Object.keys(ranges).map(key=>[key,value[key]]));
  }
  function clean(settings) {
    if (!validate(settings)) throw new RangeError('后轴基准、悬架占用区或外廓尺寸无效。');
    const copy=defaults();
    copy.fixture=copyFields(settings.fixture,fixtureLimits);
    copy.provenance.fixture=settings.provenance.fixture;
    for (const o of orientations) {
      copy.flangeOffsets[o]=copyFields(settings.flangeOffsets[o],flangeOffsetLimits);
      for (const id of parts) {
        copy.envelopes[o][id]=copyFields(settings.envelopes[o][id],envelopeLimits);
        copy.provenance[o][id]=settings.provenance[o][id];
      }
    }
    return copy;
  }
  // Signed distance for closed, axis-aligned rectangles. On overlap the magnitude
  // is the minimum displacement to separate them, including full containment.
  function rectClearance(a,b) {
    const x=Math.max(b.xMin-a.xMax,a.xMin-b.xMax);
    const y=Math.max(b.yMin-a.yMax,a.yMin-b.yMax);
    return x>0 || y>0 ? Math.hypot(Math.max(0,x),Math.max(0,y)) : Math.max(x,y);
  }
  function fixtureGeometry(axleX,track,f) {
    const xMin=axleX+f.keepFrontX, xMax=axleX+f.keepRearX;
    const target={x:axleX+f.flangeX,y:f.flangeY};
    const wheelLeft={x:axleX,y:-track/2}, wheelRight={x:axleX,y:track/2};
    const outputLeft={x:target.x,y:target.y-f.flangeSpan/2};
    const outputRight={x:target.x,y:target.y+f.flangeSpan/2};
    const warning=outputLeft.y<=wheelLeft.y || outputRight.y>=wheelRight.y
      ? '目标法兰已达到或越过同侧轮心横向位置。请核对轮距和法兰坐标。' : '';
    return {axleX,target,wheelLeft,wheelRight,outputLeft,outputRight,warning,
      wallX:axleX+f.wallX,tailX:axleX+f.tailX,
      keepouts:{left:{xMin,xMax,yMin:-f.keepOuterY,yMax:-f.keepInnerY},
        right:{xMin,xMax,yMin:f.keepInnerY,yMax:f.keepOuterY}}
    };
  }
  function boundingBox(point,e) {
    const x=point.x+e.dx, y=point.y+e.dy;
    return {xMin:x-e.length/2,xMax:x+e.length/2,yMin:y-e.width/2,yMax:y+e.width/2};
  }
  const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
  function orient(scenario,orientation) {
    if (scenario.powertrain.orientation===orientation) return;
    // Resolve the inherited V3 layout offsets on a nominal car. An unaligned
    // intermediate gearbox on the user's car can be outside the coordinate
    // window although the final rear-axle-aligned assembly is entirely valid.
    const drive=root.GodslayerPowertrain;
    const nominal=root.GodslayerModel.createScenario('mr');
    drive.setArchitecture(nominal,'mr',scenario.powertrain);
    drive.setArchitecture(nominal,'mr',{orientation});
    const engine=scenario.components.find(p=>p.id==='engine');
    const reference=nominal.components.find(p=>p.id==='engine');
    const groups=nominal.powertrain.differentialMount==='integrated'
      ? ['gearbox','differential'] : ['gearbox'];
    // With a separate housing the source engine-to-differential vector remains
    // the assumed separation; switching orientation repositions only the gearbox.
    for (const id of groups) {
      const point=scenario.components.find(p=>p.id===id);
      const newPosition=nominal.components.find(p=>p.id===id);
      point.x=engine.x+(newPosition.x-reference.x);
      point.y=engine.y+(newPosition.y-reference.y);
    }
    scenario.powertrain={...nominal.powertrain};
  }
  function variant(source,f,settings,orientation) {
    const drive=root.GodslayerPowertrain, model=root.GodslayerModel;
    // Rehydrate a private copy. Only the three drivetrain centres subsequently move.
    const scenario=drive.migrate(source,'mr');
    orient(scenario,orientation);
    const diff=scenario.components.find(p=>p.id==='differential');
    const offset=settings.flangeOffsets[orientation];
    const translation={x:f.target.x-diff.x-offset.dx,y:f.target.y-diff.y-offset.dy};
    const centres={}, boxes={}, clearances={}, limitingParts={};
    for (const c of scenario.components) {
      if (!parts.includes(c.id)) continue;
      // Translation is one transaction for the complete assembly. Calling the
      // individual editor here would translate a common gearbox housing twice.
      c.x+=translation.x;
      c.y+=translation.y;
      centres[c.id]={x:c.x,y:c.y};
      const rect=boundingBox(c,settings.envelopes[orientation][c.id]);
      boxes[c.id]=rect;
      const margins={wall:rect.xMin-f.wallX,tail:f.tailX-rect.xMax,
        left:rectClearance(rect,f.keepouts.left),right:rectClearance(rect,f.keepouts.right)};
      for (const [face,gap] of Object.entries(margins)) {
        if (clearances[face]===undefined || gap<clearances[face]) {
          clearances[face]=gap;
          limitingParts[face]=c.id;
        }
      }
    }
    if (!drive.valid(scenario)) throw new RangeError('固定法兰后有部件超出整车模型的坐标范围。');
    const rearExtent=Math.max(...parts.map(id=>boxes[id].xMax));
    return {orientation,error:null,scenario,translation,centres,boxes,clearances,limitingParts,
      overhang:Math.max(0,rearExtent-f.axleX),metrics:model.calculate(scenario),
      shaftLeftMm:distance(f.outputLeft,f.wheelLeft),shaftRightMm:distance(f.outputRight,f.wheelRight)};
  }
  function compare(source,rearTrack,settings) {
    if (!root.GodslayerPowertrain.valid(source) || !Number.isFinite(rearTrack) || rearTrack<=0 ||
        !validate(settings)) throw new RangeError('后轴对齐比较输入无效。');
    const fixture=fixtureGeometry(source.wheelbase,rearTrack,settings.fixture);
    const out={fixture};
    for (const o of orientations) {
      try { out[o]=variant(source,fixture,settings,o); }
      catch (error) {
        if (!(error instanceof RangeError) && !/范围|超出/.test(error.message)) throw error;
        out[o]={orientation:o,error:'此布置超出整车模型的坐标范围。请调整目标位置或 B 车布局。'};
      }
    }
    return out;
  }
  for (const ranges of [envelopeLimits,fixtureLimits,flangeOffsetLimits]) {
    Object.values(ranges).forEach(Object.freeze);
    Object.freeze(ranges);
  }
  root.GodslayerPackaging=Object.freeze({
    defaults,validate,clean,compare,rectClearance,fixtureGeometry,fixtureLimits,envelopeLimits,flangeOffsetLimits
  });
})(window);
