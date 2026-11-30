
(function bilingualStudio(root){
  'use strict';
  const languages=['zh-CN','en'], preference='godslayer/studio/language';
  const words=new Map(), rules=[];
  const originals=new WeakMap(), originalAttributes=new WeakMap();
  const han=/[\u3400-\u9fff]/;
  const alpha=/[A-Za-z0-9]/;
  const keyForPattern=s=>s.replace(/[.*+?^$(){}|[\]\\]/g,'\\$&');
  let terms=null, dictionaryDirty=true, current='zh-CN', observer=null, started=false;
  try { if(root.localStorage.getItem(preference)==='en')current='en'; }catch{}
  function add(entries,patterns=[]){
    for(const [from,to] of Object.entries(entries)){
      if(from && typeof to==='string')words.set(from,to);
    }
    rules.push(...patterns);
    dictionaryDirty=true;
  }
  function english(original){
    if(typeof original!=='string'||!han.test(original))return original;
    const stripped=original.trim();
    const exact=words.get(stripped);
    if(exact!==undefined)return original.replace(stripped,()=>exact);
    const quoted=stripped.match(/^([\s\S]*?)「([^」]*)」([\s\S]*)$/);
    const includesUserData=/^(?:当前车辆已切换至 |#\d+ · )/.test(stripped);
    if(includesUserData || (quoted && /已保存|已载入|已切换到|已更新|自定义车辆/.test(quoted[1]))){
      for(const [pattern,replacement] of rules){
        pattern.lastIndex=0;
        if(pattern.test(stripped)){
          pattern.lastIndex=0;
          return original.replace(stripped,()=>stripped.replace(pattern,replacement));
        }
      }
      if(!quoted)return original;
      const prefix=english(quoted[1]).trim();
      const suffix=english(quoted[3]).trim();
      return original.replace(stripped,()=>[prefix,'“'+quoted[2]+'”',suffix].filter(Boolean).join(' ').replace(/\s+([.,!?])/g,'$1'));
    }
    let value=stripped;
    for(const [pattern,replacement] of rules){
      pattern.lastIndex=0;
      if(pattern.test(value)){
        pattern.lastIndex=0;
        value=value.replace(pattern,replacement);
        break;
      }
    }
    if(dictionaryDirty){
      const keys=[...words.keys()].filter(k=>han.test(k)).sort((a,b)=>b.length-a.length);
      terms=keys.length?new RegExp(keys.map(keyForPattern).join('|'),'g'):null;
      dictionaryDirty=false;
    }
    if(terms && han.test(value))value=value.replace(terms,(hit,index,all)=>{
      const en=words.get(hit),left=all[index-1]||'',right=all[index+hit.length]||'';
      return (left&&alpha.test(left)&&alpha.test(en[0]||'')?' ':'')+en+
        (right&&(alpha.test(right)||han.test(right))&&alpha.test(en.slice(-1))?' ':'');
    });
    value=value.replace(/（/g,' (').replace(/）/g,')').replace(/，/g,', ').replace(/。/g,'. ')
      .replace(/：/g,': ').replace(/；/g,'; ').replace(/、/g,', ').replace(/「/g,'“').replace(/」/g,'”')
      .replace(/[ \t\u3000]{2,}/g,' ').replace(/\s+([,.:;)])/g,'$1').trim();
    return original.replace(stripped,()=>value);
  }
  function originalText(node){
    if(!node)return '';
    if(node.nodeType===3){
      const saved=originals.get(node);
      return saved && saved.out===node.nodeValue?saved.src:node.nodeValue;
    }
    return Array.from(node.childNodes||[],originalText).join('');
  }
  function localize(el,src){
    if(el.matches?.('#vehicleName,[data-vh-current],[data-ar-vehicle]')){
      return /^(207 两厢|当前车辆)$/.test(src)?english(src):src;
    }
    if(el.matches?.('#vehicleMeta,[data-vh-ident]')){
      return src.split(' · ').map(part=>part==='东风标致'?'Dongfeng Peugeot':part.replace(/^(\d{4}) 年$/,'$1')).join(' · ')
        .replace(/^自定义车辆$/,'Custom vehicle');
    }
    if(el.closest?.('.version small')){
      const last=src.lastIndexOf(' · '); if(last>=0)return src.slice(0,last).replace(/^207 两厢$/,'207 Hatchback')+src.slice(last);
    }
    if(el.matches?.('[data-vr-record] option')){
      const pieces=src.split(' · ');
      if(pieces.length>=6){
        const count=pieces.shift(), tail=pieces.splice(-4);
        return [count,pieces.join(' · ').replace(/^207 两厢$/,'207 Hatchback'),...tail.map(english)].join(' · ');
      }
    }
    if(el.tagName==='TITLE'){
      const last=src.lastIndexOf(' · '), first=last===-1?-1:src.lastIndexOf(' · ',last-1);
      if(first>=0&&src.slice(last+3).includes('弑神计划'))return src.slice(0,first).replace(/^207 两厢$/,'207 Hatchback')+' · '+english(src.slice(first+3,last))+' · Godslayer';
    }
    return english(src);
  }
  const skip='script,style,noscript,template,[data-i18n-skip],.version h3,.version p';
  const attrs=['aria-label','aria-description','aria-valuetext','title','placeholder','alt','label'];
  function nodeText(node){
    const parent=node.parentElement;if(!parent||parent.closest(skip)||parent.closest('textarea'))return;
    const val=node.nodeValue,old=originals.get(node);
    if(!old&&!han.test(val))return;
    const src=old&&old.out===val?old.src:val;
    const out=current==='en'?localize(parent,src):src;
    if(src===out && !old)return;
    if(out!==val){
      if(parent.tagName==='OPTION'&&!parent.hasAttribute('value'))parent.setAttribute('value',parent.value);
      node.nodeValue=out;
    }
    originals.set(node,{src,out});
  }
  function updateAttribute(el,key){
    if(!el.hasAttribute(key)||el.closest(skip))return;
    const val=el.getAttribute(key);
    let map=originalAttributes.get(el);
    const old=map?.get(key);
    if(!old&&!han.test(val))return;
    const src=old&&old.out===val?old.src:val,out=current==='en'?english(src):src;
    if(out!==val)el.setAttribute(key,out);
    if(!map){map=new Map();originalAttributes.set(el,map);}
    map.set(key,{src,out});
  }
  function inspect(node){
    if(node.nodeType===3){nodeText(node);return;}
    if(node.nodeType!==1||node.closest(skip))return;
    for(const attr of attrs)if(node.hasAttribute(attr))updateAttribute(node,attr);
    for(const child of node.childNodes)inspect(child);
  }
  const options={subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attrs};
  function observe(){observer.observe(document.documentElement,options);}
  function onChanges(mutations){
    observer.disconnect();
    try{
      const added=new Set();
      for(const m of mutations){
        if(m.type==='attributes')updateAttribute(m.target,m.attributeName);
        else if(m.type==='characterData')nodeText(m.target);
        else for(const n of m.addedNodes)added.add(n);
      }
      for(const n of added)if(n.isConnected)inspect(n);
    }finally{observe();}
  }
  function setLanguage(lang,persist=true){
    if(!languages.includes(lang))return;
    current=lang;
    if(persist)try{root.localStorage.setItem(preference,lang);}catch{}
    document.documentElement.lang=lang;
    observer?.disconnect();
    try{
      document.querySelectorAll('#languageToggle [data-locale]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.locale===lang)));
      inspect(document.documentElement);
    }finally{if(observer)observe();}
  }
  function start(){
    if(started)return;
    started=true;
    const controls=document.getElementById('languageToggle');
    controls?.addEventListener('click',e=>{
      const b=e.target.closest('[data-locale]');if(b)setLanguage(b.dataset.locale);
    });
    observer=new MutationObserver(onChanges);
    setLanguage(current,false);
    root.addEventListener('storage',e=>{if(e.key===preference)setLanguage(e.newValue==='en'?'en':'zh-CN',false);});
  }
  root.GodslayerEnglish=Object.freeze({add,english,originalText,setLanguage,getLanguage:()=>current,start});
})(window);
