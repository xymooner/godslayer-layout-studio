/* Interactive plan drawing. Longitudinal and lateral positions are in millimetres. */
(() => {
  "use strict";

  const front = 150;
  const rear = 446;
  const middle = 145;
  const axisPixels = rear - front;
  const serials = new WeakMap();
  let nextSerial = 1;

  const clean = (value) => String(value ?? "").replace(/[&<>"']/g, c =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]);

  function toPage(component, wheelbase) {
    const scale = axisPixels / wheelbase;
    return { x: front + scale * component.x, y: middle - scale * component.y };
  }

  function position(svg, event, wheelbase) {
    const point = svg.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    const local = point.matrixTransform(svg.getScreenCTM().inverse());
    const mmPerPixel = wheelbase / axisPixels;
    return { x: (local.x - front) * mmPerPixel, y: (middle - local.y) * mmPerPixel };
  }

  const halfPanels = `
    <path d="M49 -4 Q50 -37 63 -57 Q76 -75 111 -83 Q148 -91 175 -85 L197 -79 Q211 -76 220 -79 L260 -86 Q292 -90 325 -89 L433 -88 Q465 -87 489 -78 L511 -65"/>
    <path d="M61 -25 Q68 -50 83 -61 Q103 -68 129 -73 Q114 -60 89 -48 Z" fill="#364953" stroke="#9fb2b9" stroke-width="1.3"/>
    <path d="M68 -32 Q86 -55 111 -61 M75 -36 L88 -47 M82 -39 L96 -50" stroke="#b4c3bd" stroke-width=".8"/>
    <path d="M93 -38 Q115 -52 144 -57 Q163 -60 188 -58" stroke="#647d89"/>
    <path d="M104 -33 Q147 -46 178 -43" stroke="#425b68"/>
    <path d="M199 -66 Q224 -76 255 -79 L283 -80 L263 -69 Q234 -67 204 -58 Z" fill="#12222d" stroke="#607a87"/>
    <path d="M268 -69 L289 -80 L363 -81 L366 -72 Z M380 -72 L378 -80 L421 -79 Q435 -78 450 -73 Q427 -70 411 -70 Z" fill="#14232d" stroke="#637d88"/>
    <path d="M273 -64 Q300 -71 336 -70 L397 -70 Q425 -69 441 -62" stroke="#617784"/>
    <path d="M251 -83 L251 -88 Q247 -97 233 -99 L229 -96 L237 -84" fill="#263c48" stroke="#88a0ab"/>
    <path d="M272 -84 L271 -88 M363 -82 L365 -86 M429 -81 L432 -85" stroke="#48606e"/>
    <path d="M345 -85 L354 -85 M411 -84 L420 -84" stroke="#b2c0c5" stroke-linecap="round" stroke-width="2"/>
    <path d="M477 -76 Q501 -73 516 -56 L522 -39 Q511 -48 504 -51 Z" fill="#4b3934" stroke="#bb826e" stroke-width="1.15"/>
    <path d="M495 -65 Q510 -60 517 -48 M503 -58 L512 -53" stroke="#d29b80" stroke-width=".9"/>
    <path d="M486 -62 Q500 -53 507 -34" stroke="#546e7c"/>
  `;

  function axleDrawingGeometry(wheelbase, layout, drivenTrack, options) {
    const scale = axisPixels / wheelbase;
    const setup = options?.setup || {};
    const body = options?.body || {};
    return ["front", "rear"].map(end => {
      const isFront = end === "front";
      const driven = layout === "awd" || (isFront ? layout === "ff" : ["mr","fr"].includes(layout));
      const trackMm = setup[end + "Track"] ?? (driven ? drivenTrack : isFront ? 1440 : 1430);
      const widthMm = setup[isFront ? "widthF" : "widthR"] ?? 195;
      const baseMm = body[isFront ? "baseFront" : "baseRear"];
      const flareMm = body[isFront ? "flareFront" : "flareRear"] ?? 0;
      const lipMm = Number.isFinite(baseMm) ? baseMm / 2 + flareMm : null;
      return {
        end, at: isFront ? front : rear, trackMm, widthMm, lipMm, flareMm,
        halfTrack: trackMm * scale / 2, tireWidth: widthMm * scale,
        lip: lipMm === null ? null : lipMm * scale, baseLip: baseMm * scale / 2
      };
    });
  }

  function wheels(prefix, axles) {
    return axles.map(axle => [-1, 1].map(sign => {
      const { at, halfTrack, tireWidth, end } = axle;
      const treadWidth = Math.max(1, tireWidth - 4);
      return `<g data-wheel="${end}-${sign < 0 ? "right" : "left"}" transform="translate(${at} ${middle + sign * halfTrack})">
        <title>${end === 'front' ? '前' : '后'}轮 · 轮距 ${axle.trackMm} mm · 名义胎宽 ${axle.widthMm} mm</title>
        <rect x="-32" y="${-tireWidth/2}" width="64" height="${tireWidth}" rx="4" fill="#131c25" stroke="#83939a" stroke-width="1.3"/>
        <rect x="-29" y="${-treadWidth/2}" width="58" height="${treadWidth}" rx="3" fill="url(#${prefix}-tread)"/>
        <path d="M-23 -2 H23 M-23 2 H23" stroke="#3d4c54" stroke-width=".8"/>
      </g>`;
    }).join("")).join("");
  }

  function archDatums(axles) {
    return axles.filter(axle => axle.lip !== null).map(axle => [-1, 1].map(sign => {
      const { at, lip, baseLip, flareMm, end } = axle;
      const edgeY = middle + sign * lip;
      const baseY = middle + sign * baseLip;
      return `<g data-arch="${end}-${sign < 0 ? "right" : "left"}" fill="none">
        <title>${end === 'front' ? '前' : '后'}轮拱横向边缘基准 · 中心线至外唇 ${axle.lipMm} mm</title>
        ${flareMm ? `<g stroke="#9aaeb6" opacity=".8"><path d="M${at-42} ${baseY} h84" stroke-dasharray="3 4"/><path d="M${at-42} ${baseY} V${edgeY} M${at+42} ${baseY} V${edgeY}"/></g>` : ""}
        <path d="M${at-42} ${edgeY-sign*3} v${sign*3} h84 v${-sign*3}" stroke="#e8b780" stroke-width="1.7"/>
      </g>`;
    }).join("")).join("");
  }

  function shell(prefix) {
    return `<g transform="translate(0 ${middle})" stroke-linejoin="round" fill="none">
      <path d="M43 0 Q42 -40 58 -63 Q72 -82 111 -90 Q139 -98 173 -94 L206 -88 Q227 -84 258 -91 Q292 -96 329 -95 L430 -94 Q485 -93 510 -74 Q530 -58 534 -30 Q539 0 534 30 Q530 58 510 74 Q485 93 430 94 L329 95 Q292 96 258 91 Q227 84 206 88 L173 94 Q139 98 111 90 Q72 82 58 63 Q42 40 43 0 Z"
        fill="url(#${prefix}-body)" stroke="#abbcc5" stroke-width="1.7"/>
      <g stroke="#607784" stroke-width=".9">${halfPanels}</g>
      <g transform="scale(1 -1)" stroke="#607784" stroke-width=".9">${halfPanels}</g>
      <path d="M52 -29 Q49 0 52 29 M58 -23 Q56 0 58 23 M64 -17 Q71 -19 72 -13 L72 13 Q71 19 64 17 Z" stroke="#7d929d" stroke-width="1.1"/>
      <path d="M185 -61 Q174 0 185 61 M187 -55 Q178 0 187 55" stroke="#6a818d"/>
      <path d="M194 -61 Q192 -65 203 -65 Q226 -65 263 -59 Q246 -28 247 0 Q246 28 263 59 Q227 65 203 65 Q193 65 194 61 Q181 0 194 -61 Z" fill="#13242f" stroke="#839ba7" stroke-width="1.4"/>
      <path d="M201 -54 Q192 0 201 54 M208 -52 L199 -29 M203 -42 L197 -24" stroke="#364e5e" stroke-width="1"/>
      <path d="M270 -59 Q252 0 270 59 Q313 67 364 65 L402 64 Q427 64 441 57 Q451 27 451 0 Q451 -26 441 -57 Q425 -64 402 -64 L364 -65 Q313 -67 270 -59 Z" fill="#2a3c46" fill-opacity=".50" stroke="#7c919c" stroke-width="1.1"/>
      <path d="M451 -56 Q464 -57 477 -53 Q492 -27 492 0 Q492 27 477 53 Q462 57 451 56 Q463 0 451 -56 Z" fill="#12232f" stroke="#7b919f" stroke-width="1.2"/>
      <path d="M464 -46 Q480 0 464 46 M470 -40 Q480 0 470 40" stroke="#3e5663" stroke-width=".8"/>
      <path d="M502 -39 Q515 0 502 39 M523 -28 Q529 0 523 28 M518 -19 Q523 0 518 19" stroke="#728895"/>
    </g>`;
  }

  const glyph = { gearbox: '<path d="M-12 0 H12 M-9 -4 V4 M-4 -7 V7 M1 -6 V6 M6 -4.5 V4.5" fill="none" stroke-width="2.8" stroke-linecap="round"/>', differential: '<circle r="7.5"/><path d="M0 -13 V-7 M0 7 V13 M-4 0 L0 -4 L4 0 L0 4 Z" fill="none"/>',
    transfer: '<path d="M-8 -5 H0 L7 -10 L11 -5 L5 0 L11 5 L7 10 L0 5 H-8 Z"/><path d="M-6 0 H0 L7 -6 M0 0 L7 6" fill="none" stroke-width="1.3"/>',
    propShaft: '<path d="M-16 -2.4 H16 V2.4 H-16 Z"/><path d="M-18 -5 V5 M18 -5 V5" fill="none" stroke-width="2.4"/>',
    rearDiff: '<circle r="7.5"/><path d="M0 -13 V-7 M0 7 V13 M-4 0 L0 -4 L4 0 L0 4 Z" fill="none"/>',
    engine: `<rect x="-18" y="-22" width="31" height="44" rx="3"/>
      <path d="M13 -14 h7 v28 h-7 M-12 -16 H7 M-12 -8 H7 M-12 0 H7 M-12 8 H7 M-12 16 H7" fill="none" stroke-width="1.4"/>`,
    driver: `<path d="M-12 -10 Q-9 -16 -1 -14 L8 -11 Q13 -10 14 -6 L14 6 Q13 10 8 11 L-1 14 Q-9 16 -12 10 L-8 5 Q-6 0 -8 -5 Z"/>
      <path d="M7 -9 Q13 0 7 9 M-5 -9 Q-1 0 -5 9" fill="none" stroke-width="1.2"/>`,
    tank: `<rect x="-14" y="-12" width="28" height="24" rx="4"/>
      <path d="M-7 -12 v24 M7 -12 v24 M-3 -15 h7 v3" fill="none" stroke-width="1.25"/>`,
    body: `<path d="M0 -9 L9 0 L0 9 L-9 0 Z"/><circle r="2.25" fill="currentColor" stroke="none"/>`,
    frontAxle: `<circle r="5.5"/><path d="M0 -8 v-5 M0 8 v5 M-3 -12 h6 M-3 12 h6" fill="none"/>`,
    rearAxle: `<circle r="5.5"/><path d="M0 -8 v-5 M0 8 v5 M-3 -12 h6 M-3 12 h6" fill="none"/>`
  };

  function driveOverlay(g,state){
    const page=k=>toPage(g[k],state.wheelbase), xy=k=>{const p=page(k);return p.x+' '+p.y;};
    const seg=(a,b)=>'M'+xy(a)+'L'+xy(b);
    const link=seg('gearbox','differential'), shafts=seg('outputLeft','wheelLeft')+seg('outputRight','wheelRight');
    const casing=state.powertrain.differentialMount==='integrated'?'<path d="'+link+'" stroke="#8fd7cc" stroke-width="28" opacity=".38"/><path d="'+link+'" stroke="#344850" stroke-width="25"/>':'<path d="'+link+'" stroke="#f8a975" stroke-dasharray="4 3" stroke-width="3"/>';
    const flange=k=>{const p=page(k);return '<circle cx="'+p.x+'" cy="'+p.y+'" r="2.4" fill="#a3e9de"/>';};
    return '<g pointer-events="none" fill="none" stroke-linecap="round"><title>传动部件与驱动半轴</title>'+casing+'<path d="'+seg('engine','gearbox')+'" stroke="#e5af81" stroke-width="2"/><path d="'+shafts+'" stroke="#6ddfd0" stroke-width="2"/><path d="'+seg('outputLeft','outputRight')+'" stroke="#8fbbb8"/>'+flange('outputLeft')+flange('outputRight')+'</g>';
  }
  function architectureDrive(state,axles,transmission) {
    const kind=state.architecture,L=state.wheelbase;
    const perId=Object.fromEntries(state.components.map(c=>[c.id,toPage(c,L)]));
    const links=[["engine","gearbox"]];
    if(kind==="fr")links.push(["gearbox","propShaft"],["propShaft","differential"]);
    else if(kind==="awd")links.push(["gearbox","differential"],["gearbox","transfer"],["transfer","propShaft"],["propShaft","rearDiff"]);
    else links.push(["gearbox","differential"]);
    const line=(a,b)=>`M${a.x} ${a.y}L${b.x} ${b.y}`;
    const integrated=kind==="mr" || kind==="ff"&&transmission?.differentialMount==="integrated";
    const sharedHousing=integrated?`<path d="${line(perId.gearbox,perId.differential)}" stroke="#8fd7cc" stroke-width="16" opacity=".33"/>`:'';
    const pipes=links.map(([a,b])=>`<path data-drive-path="${a}-${b}" d="${line(perId[a],perId[b])}" stroke="${a==='engine'?'#e6ad79':'#acdbd0'}" stroke-width="2.1"/>`).join('');
    const shafts=axles.map(axle=>{
      const frontAxle=axle.end==='front';
      if(frontAxle?!['awd','ff'].includes(kind):kind==='ff')return '';
      const diff=perId[!frontAxle&&kind==='awd'?'rearDiff':'differential'];
      const path=[-1,1].map(s=>line(diff,{x:axle.at,y:middle+s*axle.halfTrack})).join(' ');
      return `<path data-drive-axle="${axle.end}" d="${path}" stroke="#6ddfd0" stroke-width="2"><title>${frontAxle?'前':'后'}桥驱动半轴投影</title></path>`;
    }).join('');
    return `<g pointer-events="none" fill="none" stroke-linecap="round"><title>传动路径示意</title>${sharedHousing}${pipes}${shafts}</g>`;
  }
  function marker(part,wheelbase,selected,orientation,architecture) {
    const at = toPage(part, wheelbase);
    const color = /^#[0-9a-f]{3,8}$/i.test(part.color) ? part.color : "#bcd1df";
    const radius = part.id === "engine" ? 31 : 21;
    const tag=!architecture?'':part.id==='differential'?(['ff','awd'].includes(architecture)?'前差':'后差'):
      ({rearDiff:'后差',transfer:'分动',propShaft:'传动轴'}[part.id]||'');
    return `<g data-id="${clean(part.id)}" transform="translate(${at.x} ${at.y})" style="cursor:grab;color:${color}">
      <title>${clean(part.label)} · ${part.mass} kg · x ${part.x} mm, y ${part.y} mm${Number.isFinite(part.z)?', z '+part.z+' mm':''}</title>
      <circle r="${radius}" fill="transparent"/>
      ${selected ? `<circle r="${radius - 1}" fill="none" stroke="${color}" stroke-dasharray="4 4" stroke-width="1.6"/>` : ""}
      <g stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" fill="currentColor" fill-opacity=".55" transform="${part.id==='engine'?'rotate('+(orientation==='longitudinal'?90:0)+') scale(.73)':''}">${glyph[part.id] || glyph.body}</g>
      ${tag?`<text x="8" y="16" pointer-events="none" fill="${color}" stroke="#172630" stroke-width="2.8" paint-order="stroke" font-size="9">${tag}</text>`:''}
    </g>`;
  }

  function centerMark(parts, wheelbase) {
    const total = parts.reduce((sum, c) => sum + c.mass, 0);
    if (!total) return "";
    const centroid = {
      x: parts.reduce((sum, c) => sum + c.mass * c.x, 0) / total,
      y: parts.reduce((sum, c) => sum + c.mass * c.y, 0) / total
    };
    const at = toPage(centroid, wheelbase);
    return `<g pointer-events="none" stroke="#f5d489" fill="none" transform="translate(${at.x} ${at.y})">
      <title>整车质心</title>
      <circle r="7.5" fill="#14202a" stroke-width="1.8"/>
      <path d="M0 0 V-7.5 A7.5 7.5 0 0 1 7.5 0 Z M0 0 V7.5 A7.5 7.5 0 0 1 -7.5 0 Z" stroke="none" fill="#f5d489"/>
      <path d="M-14 0 H-8 M8 0 H14 M0 -14 V-8 M0 8 V14" stroke-width="1.4"/>
      <text x="11" y="-10" fill="#f5d489" stroke="#12202a" stroke-width="3" paint-order="stroke" font-size="12" font-weight="700">CG</text>
    </g>`;
  }

  function render(svg,state,selectedId,layout,trackMm,options) {
    const { wheelbase, components } = state;
    if (!serials.has(svg)) serials.set(svg, nextSerial++);
    const prefix = "gs-plan-" + serials.get(svg);
    const parts = components.filter(c => [c.x, c.y, c.mass].every(Number.isFinite));
    layout = layout || svg.closest('[data-layout]')?.dataset.layout || 'ff';
    const defaultTrack = layout === 'ff' ? 1440 : 1430;
    const axles = axleDrawingGeometry(wheelbase, layout, Number.isFinite(trackMm) ? trackMm : defaultTrack, options);
    const architecture=state.architecture, driven = axles[layout === 'ff' ? 0 : 1];
    const g = architecture ? null : window.GodslayerPowertrain.geometry(state, layout, driven.trackMm);
    const stations=g?[g.wheelLeft,g.wheelRight,g.outputLeft,g.outputRight]:[];
    const points = parts.concat(stations).map(c => toPage(c, wheelbase));
    const orientation=architecture?(architecture==='ff'?(options?.transmission?.orientation||'transverse'):'longitudinal'):state.powertrain.orientation;
    const reach = Math.max(...axles.map(axle => Math.max(axle.halfTrack + axle.tireWidth / 2, axle.lip ?? 0)));
    const labelY = Math.min(32, middle - reach - 15);
    const dimensionY = Math.max(263, middle + reach + 17);
    const minX = Math.min(0, ...points.map(p => p.x - 34));
    const maxX = Math.max(600, ...points.map(p => p.x + 34));
    const minY = Math.min(0, labelY - 17, ...points.map(p => p.y - 34));
    const maxY = Math.max(300, dimensionY + 34, ...points.map(p => p.y + 34));
    const width = Math.max(maxX - minX, 2 * (maxY - minY));
    const x = (minX + maxX - width) / 2;
    const y = (minY + maxY - width / 2) / 2;
    const frame = `x="${x}" y="${y}" width="${width}" height="${width / 2}"`;
    svg.setAttribute("viewBox", `${x} ${y} ${width} ${width / 2}`);
    svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
    svg.setAttribute("aria-label", "车辆俯视布局。车壳为通用示意轮廓，车头向左，质心用 CG 标记。");
    // Drive outputs can coincide exactly with the axle's mass marker.
    const isAxle = c => c.id==='frontAxle'||c.id==='rearAxle';
    const remaining=parts.filter(c => c.id!==selectedId);
    const ordered = remaining.filter(isAxle).concat(remaining.filter(c=>!isAxle(c)),parts.filter(c=>c.id===selectedId));
    svg.innerHTML = `<defs>
      <pattern id="${prefix}-grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0 H0 V20" fill="none" stroke="#29404d" stroke-width=".6" opacity=".68"/></pattern>
      <pattern id="${prefix}-tread" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M1 -1 l-3 5 M8 -1 l-6 9 M9 4 l-3 5" fill="none" stroke="#4c5d66" stroke-width=".85"/></pattern>
      <linearGradient id="${prefix}-body" x1="0" x2="0" y1="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#344955"/><stop offset=".48" stop-color="#253742"/><stop offset="1" stop-color="#2c404c"/></linearGradient>
    </defs>
    <rect ${frame} fill="#14212b"/>
    <rect ${frame} fill="url(#${prefix}-grid)"/>
    <g font-family="Consolas, 'Microsoft YaHei', monospace" fill="#a7b9c1">
      <g pointer-events="none">
        <g transform="translate(27 25)"><path d="M0 0 H17 M0 0 l4 -3 M0 0 l4 3" fill="none" stroke="#98aeb8" stroke-width="1.3"/><text x="24" y="4" font-size="12">车头</text></g>
        ${shell(prefix)}
        ${wheels(prefix,axles)}
        ${archDatums(axles)}
        <path d="M28 ${middle} H563" stroke="#95abb5" stroke-opacity=".49" stroke-dasharray="9 5 2 5" fill="none"/>
        <g stroke="#94a9b1" stroke-opacity=".66" stroke-dasharray="3 5" fill="none"><path d="M${front} ${labelY+10} V${dimensionY-9} M${rear} ${labelY+10} V${dimensionY-9}"/></g>
        <g font-size="13" text-anchor="middle"><text x="${front}" y="${labelY}">前轴</text><text x="${rear}" y="${labelY}">后轴</text></g>
        ${axles.some(a => a.lip !== null) ? `<g transform="translate(466 ${labelY})"><path d="M0 -3 v3 h15 v-3" stroke="#e8b780" stroke-width="1.7" fill="none"/><text x="20" y="4" fill="#c1ccd1" font-size="11">轮拱外唇基准</text></g>` : ''}
        <g stroke="#8199a5" stroke-width="1" fill="none" transform="translate(0 ${dimensionY})"><path d="M${front} -9 V7 M${rear} -9 V7 M${front} 0 H${rear} M${front + 7} -3 L${front} 0 L${front + 7} 3 M${rear - 7} -3 L${rear} 0 L${rear - 7} 3"/></g>
        <text x="${(rear + front) / 2}" y="${dimensionY+21}" font-size="13" text-anchor="middle" letter-spacing=".7">轴距 ${clean(wheelbase)} mm</text>
        <text x="577" y="${dimensionY+21}" font-size="11" text-anchor="end">车壳为通用示意</text>
      </g>
      ${architecture?architectureDrive(state,axles,options?.transmission):driveOverlay(g,state)}
      ${ordered.map(c => marker(c, wheelbase, c.id === selectedId,orientation,architecture)).join("")}
      ${centerMark(parts, wheelbase)}
    </g>`;
  }

  window.GodslayerDrawing = Object.freeze({ render, position });
})();
