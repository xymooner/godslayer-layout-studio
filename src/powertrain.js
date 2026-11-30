(function powerModule(root){
'use strict';
const base=root.GodslayerModel,limits=base.limits,ids=['body','engine','gearbox','differential','driver','tank','frontAxle','rearAxle'],fields=['mass','x','y','kz'];
const meta={engine:['发动机','#F39555'],gearbox:['变速箱（不含主减与差速器）','#67AEF4'],differential:['主减速器与差速器','#D1A1EA']};
const initial=()=>({orientation:'transverse',gearboxSide:'left',differentialMount:'integrated'});
const within=(v,r)=>Number.isFinite(v)&&v>=r[0]&&v<=r[1];
const sides=o=>o==='transverse'?['left','right']:['front','rear'];
function archOK(p){return p&&['transverse','longitudinal'].includes(p.orientation)&&sides(p.orientation).includes(p.gearboxSide)&&['integrated','separate'].includes(p.differentialMount);}
function valid(s){
 if(s?.architecture!==undefined||!archOK(s?.powertrain)||!within(s.wheelbase,limits.wheelbase)||!Array.isArray(s.components)||s.components.length!==ids.length)return false;
 const seen=new Set();
 for(const c of s.components){if(!c||!ids.includes(c.id)||seen.has(c.id)||!fields.every(k=>within(c[k],limits[k]))||(c.z!==undefined&&!within(c.z,limits.z)))return false;seen.add(c.id);}
 return s.components.some(c=>c.mass>0);
}
const part=(s,id)=>s.components.find(c=>c.id===id);
function catalog(layout){const original=base.createScenario(layout);return ids.map(id=>{if(!meta[id])return {...part(original,id)};const [name,color]=meta[id];return {id,name,label:name,color};});}
function split(p){
 // Preserve aggregate mass, first moments, yaw inertia and static corner-weight cross moment.
 const sub=[[5/7,-10,100],[3/14,-100/3,-300],[1/14,200,-100]];
 const moment=sub.reduce((sum,[f,x,y])=>sum+f*(x*x+y*y),0);let scale=Math.min(1,p.kz*.9/Math.sqrt(moment));
 for(const [,dx,dy] of sub)for(const [k,d] of [['x',dx],['y',dy]]){const bound=limits[k][d>0?1:0];scale=Math.min(scale,(bound-p[k])/d);}
 const kz=Math.sqrt(Math.max(0,p.kz*p.kz-scale*scale*moment));
 return sub.map(([f,x,y])=>({mass:f*p.mass,x:p.x+scale*x,y:p.y+scale*y,kz,...(p.z===undefined?{}:{z:p.z})}));
}
function migrate(s,layout){
 const current=valid(s);if(s?.architecture!==undefined||(!current&&!base.validate(s)))throw Error('动力总成或布局参数无效。');
 const subs=current?null:split(part(s,'engine')),cfg=current?s.powertrain:initial();
 return {wheelbase:s.wheelbase,powertrain:{orientation:cfg.orientation,gearboxSide:cfg.gearboxSide,differentialMount:cfg.differentialMount},components:catalog(layout).map(c=>{const i=['engine','gearbox','differential'].indexOf(c.id),src=subs&&i>=0?subs[i]:part(s,c.id);for(const k of fields)c[k]=src[k];if(src.z!==undefined)c.z=src.z;return c;})};
}
function commit(s,t){if(!valid(t))throw Error('这次移动超出部件质量或坐标范围。');t.components.forEach(c=>Object.assign(part(s,c.id),c));s.powertrain=t.powertrain;return s;}
const clone=s=>({...s,powertrain:{...s.powertrain},components:s.components.map(c=>({...c}))});
function setComponent(s,id,patch){
 if(!valid(s)||!ids.includes(id)||!patch||!Object.keys(patch).every(k=>fields.includes(k)))throw Error('部件参数无效。');
 const t=clone(s),c=part(t,id),xy={x:c.x,y:c.y};Object.assign(c,patch);
 if(t.powertrain.differentialMount==='integrated'&&['gearbox','differential'].includes(id)){const linked=part(t,id==='gearbox'?'differential':'gearbox');for(const k of ['x','y'])linked[k]+=c[k]-xy[k];}
 return commit(s,t);
}
function setArchitecture(s,layout,patch){
 if(!valid(s)||!['ff','mr'].includes(layout)||!patch||!Object.keys(patch).every(k=>['orientation','gearboxSide','differentialMount'].includes(k)))throw Error('安装方案无效。');
 const t=clone(s),p=t.powertrain,old=s.powertrain;Object.assign(p,patch);
 if(p.orientation!==old.orientation&&!Object.hasOwn(patch,'gearboxSide'))p.gearboxSide=p.orientation==='transverse'?'left':'rear';
 if(!archOK(p))throw Error('安装方向与变速箱位置不匹配。');
 const e=part(t,'engine'),g=part(t,'gearbox'),d=part(t,'differential'),transverse=p.orientation==='transverse',sign=['left','front'].includes(p.gearboxSide)?-1:1;
 const reorient=p.orientation!==old.orientation||p.gearboxSide!==old.gearboxSide;
 if(reorient){g.x=e.x+(transverse?-70/3:sign*480);g.y=e.y+(transverse?sign*400:0);}
 if(p.differentialMount==='integrated'&&(reorient||old.differentialMount!=='integrated')){d.x=g.x+(transverse?700/3:-sign*230);d.y=g.y+(transverse?-sign*200:0);}
 else if(p.differentialMount==='separate'&&old.differentialMount!=='separate'){d.x=layout==='mr'?s.wheelbase:0;d.y=0;}
 return commit(s,t);
}
function geometry(s,layout,trackMm){
 if(!['ff','mr'].includes(layout)||!Number.isFinite(trackMm)||trackMm<=0)throw Error('驱动轴轮距无效。');
 const out={};for(const id of ['engine','gearbox','differential']){const {x,y}=part(s,id);out[id]={x,y};}
 const d=out.differential;out.drivenAxleX=layout==='mr'?s.wheelbase:0;
 for(const [side,sign] of [['Left',-1],['Right',1]]){const wheel=out['wheel'+side]={x:out.drivenAxleX,y:sign*trackMm/2}, flange=out['output'+side]={x:d.x,y:d.y+sign*85};out['shaft'+side+'Mm']=Math.hypot(wheel.x-flange.x,wheel.y-flange.y);}
 return out;
}
root.GodslayerPowertrain=Object.freeze({valid,migrate,setComponent,setArchitecture,geometry});
root.GodslayerModel=Object.freeze({...base,createScenario:layout=>migrate(base.createScenario(layout),layout)});
})(window);
