import {readCookie,writeCookie} from '@/lib/cookies';
'use client';
import { createSpinProfile, spinProgress, createFoodSelector, stopFraction } from '@/lib/case-mechanics';
import { foods, type Food } from '@/lib/foods';
import { copy, foodName, foodSubtitle, priceLabel, type Language } from '@/lib/i18n';
import { useLocalSpinCount } from '@/hooks/use-local-spin-count';
import { PreferencesPanel } from '@/components/preferences-panel';
import { usePreferences } from '@/hooks/use-preferences';
import { personalFoods, personalSelector } from '@/lib/personal-pool';
import { CaseAudio } from '@/lib/case-audio';
import { flushSync } from 'react-dom';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, AudioLines, Volume2, VolumeX, Sparkles, Utensils, Leaf, Mail, Phone, Users, Box, Truck, Cat, ScrollText, PiggyBank, Search } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { FOOD_CATEGORIES, ORACLE_CHARMS, THEME_IDS, THEMES, matchesCategories, parseTheme, type FoodCategory, type ThemeId } from '@/lib/themes';
import { ThemeStage } from '@/components/theme-stage';

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';


const colors=['#4b69ff','#8847ff','#d32ce6','#eb4b4b','#e4ae39'];
const teamMembers: ReadonlyArray<{ name: string; className?: string }> = [
  { name: 'Hoàng Hoa Vinh', className: '23CDDL' },
  { name: 'Nguyễn Bảo Hoàng', className: '23SNV2' },
  { name: 'Lê Trần Bảo Ngọc', className: '23SNV2' },
  { name: 'Nguyễn Thị Mỹ Hoa', className: '23SNV1' },
  { name: 'Lê Thị Phương Anh', className: '23SNV2' },
  { name: 'Nguyễn Anh Thịnh', className: '23SNV2' },
  { name: 'Nguyễn Thị Hà Vi', className: '23SNV2' },
  { name: 'Nguyễn Thị Thùy Vinh', className: '23SNV2' },
  { name: 'Đỗ Thị Mỹ Ly', className: '23SNV2' },
];
function FoodImage({food,language}:{food:Food;language:Language}){
 if(food.customId)return <div className="food-image custom-food-art" role="img" aria-label={food.name}><Utensils size={64}/></div>;
 const common=food.image>=120,lunch=food.image>=72&&!common,expanded=food.image>=36;
 const index=common?(food.image-120)%12:lunch?(food.image-72)%12:expanded?(food.image-36)%12:food.image%4;
 const atlas=common?`food-common-${Math.floor((food.image-120)/12)}`:lunch?`food-lunch-${Math.floor((food.image-72)/12)}`:expanded?`food-expanded-${Math.floor((food.image-36)/12)}`:`food-hd-${Math.floor(food.image/4)}`;
 return <div role="img" aria-label={foodName(food,language)} className="food-image" style={{clipPath:common?"inset(0 0 4% 0)":lunch?"inset(0 0 7% 0)":undefined,backgroundImage:`url(${basePath}/${atlas}.webp)`,backgroundSize:expanded?'400% 300%':'200% 200%',backgroundPosition:expanded?`${index%4/3*100}% ${(common?[0,50,100]:[0,46,92])[Math.floor(index/4)]}%`:`${index%2*100}% ${Math.floor(index/2)*100}%`}}/>
}
function MysteryArt({language}:{language:Language}){return <div className="mystery-art" role="img" aria-label={copy[language].mysteryAlt}>
 <div className="mystery-rays"/>
 <svg className="mystery-emblem" viewBox="0 0 240 150" aria-hidden="true">
  <path className="gold-orbit" d="M120 5 174 27 193 75 174 123 120 145 66 123 47 75 66 27Z"/>
  <path fill="#b27a16" d="m120 10 16 38 44-18-18 38 55 7-55 14 18 34-44-16-16 33-16-33-44 16 18-34-55-14 55-7-18-38 44 18Z"/>
  <path fill="#ffe59a" d="m120 18 13 41 38-21-23 35 49 2-49 10 23 31-38-18-13 34-13-34-38 18 23-31-49-10 49-2-23-35 38 21Z"/>
  <path fill="#372414" stroke="#eac366" strokeWidth="2" d="m120 34 35 20 0 42-35 20-35-20V54Z"/>
  <path fill="#fff3ba" d="M104 61c0-22 36-24 36-2 0 10-12 13-13 20v4h-13v-6c0-9 12-12 12-18 0-8-11-7-11 2zm10 28h13v13h-13z"/>
  <path fill="#fff5ce" d="m34 29 3 7 8 2-8 3-3 8-2-8-8-3 8-2zm164 66 3 9 10 2-10 3-3 10-3-10-9-3 9-2zM186 19l3 3-3 3-3-3zM52 117l3 3-3 3-3-3z"/>
 </svg>
 <div className="mystery-sheen"/>
</div>}
const Card=memo(function Card({food,language,small=false,slot,onClick}:{food:Food;language:Language;small?:boolean;slot?:number;onClick?:()=>void}){const mystery=!small&&food.rarity===4,t=copy[language];const cls=`food-card ${small?'small':''} ${mystery?'mystery-card':''} ${onClick?'is-clickable':''}`;const style={'--rarity':colors[food.rarity],...(slot===undefined?{}:{position:'absolute',left:slot*254})} as React.CSSProperties;const body=<><span className="tier">{t.tiers[food.rarity]}</span>{mystery?<MysteryArt language={language}/>:<FoodImage food={food} language={language}/>}<div className="card-copy"><strong>{mystery?t.mystery:foodName(food,language)}</strong><span>{small?priceLabel(food.price,language,true):foodSubtitle(food,language)}</span></div></>;return onClick?<button type="button" className={cls} data-slot-id={slot} data-food-id={food.image} style={style} onClick={onClick}>{body}</button>:<div className={cls} data-slot-id={slot} data-food-id={food.image} style={style}>{body}</div>});

const THEME_ICONS: Record<ThemeId, typeof Box> = {
  supply: Box,
  'tram-van-vi': Truck,
  'hoi-meo': Cat,
  'que-trua': ScrollText,
  'khui-vi': PiggyBank,
  'duyen-vi': Sparkles,
};

export default function Home(){
 const {count:localSpins,enabled:counterEnabled,recordSpin}=useLocalSpinCount();
 const [language,setLanguage]=useState<Language>('vi');
 const [theme,setTheme]=useState<ThemeId>('supply');
 const [categories,setCategories]=useState<FoodCategory[]>([]);
 const [inventoryQuery,setInventoryQuery]=useState('');
 const [stageTrigger,setStageTrigger]=useState(0);
 const [stageAction,setStageAction]=useState<{label:string;disabled:boolean}|null>(null);
 const [oracleNote,setOracleNote]=useState<(typeof ORACLE_CHARMS)[number]|null>(null);
 const preferences=usePreferences();
 const [budget,setBudget]=useState('50'),[custom,setCustom]=useState('50'),[veg,setVeg]=useState(false),[sound,setSound]=useState(true),[spinning,setSpinning]=useState(false),[result,setResult]=useState<Food|null>(null),[revealed,setRevealed]=useState(false);
 const [reel,setReel]=useState(()=>foods.slice(0,12).map((food,id)=>({food,id}))),[moving,setMoving]=useState(false);
 const busy=useRef(false),viewport=useRef<HTMLDivElement>(null);
 useEffect(()=>{let selected:Language='vi';try{const saved=readCookie<string>('language');selected=saved==='en'||saved==='vi'?saved:'vi'}catch{}setLanguage(selected);document.documentElement.lang=selected;document.title=selected==='en'?'What should I eat for lunch? · Măm Măm UED':'Trưa nay ăn gì? · Măm Măm UED'},[]);
 useEffect(()=>{const fromUrl=parseTheme(new URLSearchParams(window.location.search).get('theme'));const fromCookie=parseTheme(readCookie<string>('theme'));const initial=fromUrl??fromCookie??'supply';setTheme(initial);document.documentElement.dataset.theme=initial},[]);
 const changeTheme=(next:ThemeId)=>{if(spinning||next===theme)return;setTheme(next);setOracleNote(null);document.documentElement.dataset.theme=next;try{writeCookie('theme',next)}catch{}try{const url=new URL(window.location.href);url.searchParams.set('theme',next);window.history.replaceState(null,'',url.pathname+url.search+url.hash)}catch{}};
 const changeLanguage=(next:Language)=>{setLanguage(next);document.documentElement.lang=next;document.title=next==='en'?'What should I eat for lunch? · Măm Măm UED':'Trưa nay ăn gì? · Măm Măm UED';try{writeCookie('language',next)}catch{}};

 const [preferencesReady,setPreferencesReady]=useState(false);
 const [cookieError,setCookieError]=useState('');
 useEffect(()=>{const saved=readCookie<Record<string,unknown>>('settings');if(saved&&typeof saved==='object'){if(typeof saved.budget==='string'&&['35','50','75','100','150','unlimited','custom'].includes(saved.budget))setBudget(saved.budget);if(typeof saved.custom==='string'&&Number(saved.custom)>=30&&Number(saved.custom)<=180)setCustom(saved.custom);if(typeof saved.veg==='boolean')setVeg(saved.veg);if(typeof saved.sound==='boolean')setSound(saved.sound)}setPreferencesReady(true)},[]);
 useEffect(()=>{if(preferencesReady){try{writeCookie('settings',{budget,custom,veg,sound});setCookieError('')}catch{setCookieError(language==='vi'?'Không thể lưu cookie. Lựa chọn chỉ giữ trong lần mở trang này.':'Cookies unavailable. Preferences last only for this visit.')}}},[preferencesReady,budget,custom,veg,sound,language]);
 const isUnlimited=budget==='unlimited';
 const target=budget==='custom'?Number(custom):Number(budget);
 const validTarget=isUnlimited||(Number.isInteger(target)&&target>=30&&target<=180);
 const population=useMemo(()=>personalFoods(preferences.profile),[preferences.profile]);
 useEffect(()=>{const last=readCookie<{name?:unknown;price?:unknown;veg?:unknown}>('last-choice');if(last&&typeof last==='object'){const match=population.find(f=>f.name===last.name&&f.price===last.price&&!!f.veg===last.veg);if(match)setResult(match)}},[population]);
 const eligible=useMemo(()=>population.filter(f=>(!veg||f.veg)&&matchesCategories(f,categories)),[population,veg,categories]);
 const lunchSelector=useMemo(()=>personalSelector(eligible,isUnlimited||!validTarget?50:target),[eligible,isUnlimited,target,validTarget]);
 const filteredMean=useMemo(()=>{if(!eligible.length)return 0;if(isUnlimited)return eligible.reduce((s,f)=>s+f.price,0)/eligible.length;return lunchSelector?.expectedPrice??0},[eligible,isUnlimited,lunchSelector]);
 const pickFood=useCallback((exclude:Food[]=[])=>{if(!eligible.length)return null;const pool=exclude.length?eligible.filter(f=>!exclude.includes(f)):eligible;const src=pool.length?pool:eligible;if(isUnlimited||!lunchSelector)return src[Math.floor(Math.random()*src.length)];try{return lunchSelector.choose(src)}catch{return src[Math.floor(Math.random()*src.length)]}},[eligible,isUnlimited,lunchSelector]);

 const audio=useRef<CaseAudio|null>(null);
 useEffect(()=>{
  const engine=new CaseAudio(basePath);audio.current=engine;engine.preload();
  const hide=()=>{if(document.hidden)engine.pause();else engine.recover()};
  document.addEventListener('visibilitychange',hide);
  return ()=>{document.removeEventListener('visibilitychange',hide);engine.dispose();audio.current=null};
 },[]);
 const [visibleStart,setVisibleStart]=useState(0);
 const t=copy[language];
 const activeTheme=THEMES[theme];
 const filteredInventory=useMemo(()=>{const q=inventoryQuery.trim().toLocaleLowerCase(language);return eligible.filter(f=>!q||foodName(f,language).toLocaleLowerCase(language).includes(q)||foodSubtitle(f,language).toLocaleLowerCase(language).includes(q))},[eligible,inventoryQuery,language]);
 const inventoryCards=useMemo(()=>[...filteredInventory].sort((a,b)=>a.rarity-b.rarity||a.price-b.price||foodName(a,language).localeCompare(foodName(b,language),language)).map(f=><Card food={f} language={language} small key={f.customId??f.image} onClick={()=>{setOracleNote(null);setResult(f);setRevealed(true)}}/>),[filteredInventory,language]);
 const renderFoodArt=useCallback((food:Food)=><FoodImage food={food} language={language}/>,[language]);
 const handleStageComplete=useCallback((winner:Food,opts?:{openDialog?:boolean;charm?:(typeof ORACLE_CHARMS)[number]})=>{recordSpin(winner);setResult(winner);setOracleNote(opts?.charm??null);if(opts?.openDialog!==false)setRevealed(true)},[recordSpin]);
 const toggleCategory=(cat:FoodCategory)=>setCategories(prev=>prev.includes(cat)?prev.filter(c=>c!==cat):[...prev,cat]);

 const track=useRef<HTMLDivElement>(null);
 const position=useRef(-400);
 const attachTrack=useCallback((node:HTMLDivElement|null)=>{track.current=node;if(node)node.style.transform=`translate3d(${position.current}px,0,0)`},[]);
 const frame=useRef(0);
 useEffect(()=>{if(spinning||!eligible.length||!lunchSelector)return;setReel(current=>current.map(item=>({...item,food:eligible.find(f=>(f.customId??f.image)===(item.food.customId??item.food.image))??lunchSelector.choose(eligible)})))},[eligible,lunchSelector,spinning]);
 useEffect(()=>()=>{cancelAnimationFrame(frame.current)},[]);
 function open(){
  if(theme!=='supply'){if(stageAction?!stageAction.disabled:!spinning&&validTarget&&eligible.length)setStageTrigger(c=>c+1);return}
  if(busy.current||!validTarget||!eligible.length||!track.current||!viewport.current)return;
  audio.current?.unlock();
  const winner=pickFood();
  if(!winner)return;
  busy.current=true;
  setOracleNote(null);

  const step=254,tileWidth=240,width=viewport.current.clientWidth;
  const start=position.current;
  const center=Math.floor((width/2-start)/step);
  const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const profile=createSpinProfile(Math.random,reducedMotion);
  const target=center+profile.tiles;
  const end=width/2-tileWidth*stopFraction()-target*step;
  // Keep visible cards at permanent world coordinates. Generate new cards
  // offscreen to the right; the track only travels left, without a reset.
  const rightEdge=Math.ceil((width-start)/step)+1;
  const items=reel.filter(item=>item.id>=center-Math.ceil(width/step)-2&&item.id<=rightEdge);
  const last=Math.max(...items.map(item=>item.id));
  const recent:Food[]=[];
  for(let id=last+1;id<=target+4;id++){
   const food=id===target?winner:(pickFood(recent)??winner);
   items.push({id,food});recent.push(food);if(recent.length>8)recent.shift();
  }
  flushSync(()=>{setReel(items);setSpinning(true);setMoving(true);setResult(null)});
  audio.current?.play('csgo_ui_crate_open');
  const duration=profile.durationMs;
  const started=performance.now();
  let renderedStart=visibleStart;
  let lastCell=Math.floor((start-width/2)/step);
  const animate=(now:number)=>{
   const progress=Math.max(0,Math.min(1,(now-started)/duration));
   const next=start+(end-start)*spinProgress(progress,profile.friction);
   position.current=next;
   // Only mount a viewport-sized strip, with 4 cards of overscan on either side.
   // Absolute slot coordinates and transform never reset when the window advances.
   const firstVisible=Math.max(0,Math.floor(-next/step));
   if(firstVisible-renderedStart>=4||firstVisible<renderedStart){renderedStart=Math.max(0,firstVisible-2);setVisibleStart(renderedStart)}
   if(track.current)track.current.style.transform=`translate3d(${next}px,0,0)`;
   // Tick when a card actually crosses the pointer, including on slow devices.
   const cell=Math.floor((next-width/2)/step);
   if(cell!==lastCell){audio.current?.play('csgo_ui_crate_item_scroll');lastCell=cell}
   if(progress<1){frame.current=requestAnimationFrame(animate);return}
   recordSpin(winner);
   busy.current=false;setSpinning(false);setMoving(false);setResult(winner);setRevealed(true);
   audio.current?.play((['item_reveal3_rare','item_reveal4_mythical','item_reveal5_legendary','item_reveal6_ancient','item_reveal_orange'] as const)[winner.rarity]);
  };
  frame.current=requestAnimationFrame(animate);
 }

 return <div className="site-shell">
 <header><a href={`${basePath}/`} className="brand">
  <picture>
   <source media="(max-width: 900px)" srcSet={`${basePath}/brand/icon.png`}/>
   <img className="brand-logo" src={`${basePath}/brand/logo.png`} width={178} height={60} alt="Măm Măm UED" fetchPriority="high"/>
  </picture>
 </a><div className="header-actions"><PreferencesPanel preferences={preferences} language={language} disabled={spinning}/><button className="language-button" onClick={()=>changeLanguage(language==='vi'?'en':'vi')} aria-label={t.language}>{language==='vi'?'EN':'VI'}</button><button className="sound-button" onClick={()=>{audio.current?.setMuted(sound);setSound(!sound)}} aria-label={sound?t.turnSoundOff:t.turnSoundOn}>{sound?<Volume2 size={18}/>:<VolumeX size={18}/>}<span>{sound?t.soundOn:t.soundOff}</span></button></div></header>
 <main><>{cookieError&&<p role="status" className="preferences-message">{cookieError}</p>}
 <nav className="theme-bar" aria-label={language==='vi'?'Chọn giao diện & kiểu chọn món':'Choose theme & picking mode'}>
  {THEME_IDS.map(id=>{const Icon=THEME_ICONS[id];return <button key={id} type="button" className={`theme-pill ${theme===id?'is-active':''}`} aria-pressed={theme===id} disabled={spinning} onClick={()=>changeTheme(id)}><Icon size={16} aria-hidden="true"/><span>{THEMES[id].label[language]}</span></button>})}
 </nav>
 <div className="intro"><h1>{activeTheme.title[language]}</h1><p className="intro-sub">{activeTheme.subtitle[language]}</p></div>
 {!eligible.length&&<p className="preferences-message">{language==='vi'?'Pool không có món phù hợp. Tắt bớt bộ lọc hoặc thêm món.':'No matching dishes. Remove a filter or add dishes.'}</p>}
 {counterEnabled&&<p className="local-counter" title={language==='vi'?'Lượt mở trên trình duyệt này, lưu bằng cookie':'Spins on this browser, stored in cookies'}>{language==='vi'?'Bạn đã mở':'You have opened'} <strong>{localSpins===null?'—':new Intl.NumberFormat(language==='vi'?'vi-VN':'en-US').format(localSpins)}</strong> {language==='vi'?'lượt trên trình duyệt này':'rolls on this browser'}</p>}
 {result&&!spinning&&<p className="local-counter">{language==='vi'?'Lựa chọn gần nhất: ':'Last choice: '}<strong>{foodName(result,language)}</strong></p>}
 {theme==='supply'?<section className="case-panel" aria-label={t.caseLabel}>
 <div className={`reel-window ${moving?'is-spinning':''} `} ref={viewport}><div className="selector-line"/><div className="reel-track" ref={attachTrack}>{reel.filter(({id})=>id>=visibleStart&&id<visibleStart+12).map(({food,id})=><Card key={id} food={food} language={language} slot={id}/>)}</div><div className="reel-fade left"/><div className="reel-fade right"/></div></section>:<ThemeStage theme={theme} language={language} basePath={basePath} soundEnabled={sound} dialogOpen={revealed} eligible={eligible} disabled={!validTarget||!eligible.length} triggerId={stageTrigger} pickFood={pickFood} renderFoodArt={renderFoodArt} audio={audio.current} onSpinState={setSpinning} onActionHint={setStageAction} onComplete={handleStageComplete}/>}
 <div className="category-bar" role="group" aria-label={language==='vi'?'Lọc theo nhóm món':'Filter by dish category'}>
  <button type="button" className={`cat-pill ${categories.length===0?'is-active':''}`} aria-pressed={categories.length===0} disabled={spinning} onClick={()=>setCategories([])}>{t.allCategories}</button>
  {FOOD_CATEGORIES.map(c=><button key={c.id} type="button" className={`cat-pill ${categories.includes(c.id)?'is-active':''}`} aria-pressed={categories.includes(c.id)} disabled={spinning} onClick={()=>toggleCategory(c.id)}>{c[language]}</button>)}
 </div>
 <div className="control-bar"><div className="filters"><div className="budget"><label id="budget-label">{t.spend}</label><Select value={budget} onValueChange={v=>setBudget(v??'50')} disabled={spinning}><SelectTrigger aria-labelledby="budget-label"><SelectValue>{budget==='custom'?t.custom:budget==='unlimited'?t.unlimited:priceLabel(budget,language)}</SelectValue></SelectTrigger><SelectContent>{['35','50','75','100','150'].map(v=><SelectItem key={v} value={v}>{priceLabel(v,language)}</SelectItem>)}<SelectItem value="unlimited">{t.unlimited}</SelectItem><SelectItem value="custom">{t.custom}</SelectItem></SelectContent></Select>{budget==='custom'&&<div className="custom-spend"><input aria-label={t.customSpend} aria-invalid={!validTarget} type="number" inputMode="numeric" min="30" max="180" step="1" value={custom} disabled={spinning} onChange={e=>setCustom(e.target.value)}/><span>{t.thousandPerMeal}</span></div>}{!validTarget&&<small className="spend-note" role="alert">{t.spendError}</small>}{validTarget&&eligible.length>0&&(isUnlimited||veg||categories.length>0||Math.abs(filteredMean-target)>.5)&&<small className="spend-note">{t.vegetarianPool} {priceLabel(Math.round(filteredMean),language,true)} / {language==='vi'?'bữa':'meal'}</small>}</div><label className="veg"><Switch checked={veg} onCheckedChange={setVeg} disabled={spinning} aria-label={t.vegetarianOnly}/><span><Leaf size={15}/> {t.vegetarian}</span></label></div><div className="open-wrap"><button className="open-button" disabled={stageAction?stageAction.disabled:(spinning||!validTarget||!eligible.length)} onClick={open}>{spinning?<AudioLines size={22}/>:<Sparkles size={21}/>} {stageAction?stageAction.label:spinning?activeTheme.opening[language]:result?activeTheme.again[language]:activeTheme.open[language]} <span>↗</span></button></div></div>
 <Dialog open={revealed} onOpenChange={setRevealed}><DialogContent className="winner-dialog" showCloseButton={true}>{result&&<div className="winner-card" style={{'--rarity':colors[result.rarity]} as React.CSSProperties}><span className="winner-badge">{oracleNote?oracleNote.title:t.tiers[result.rarity]}</span><DialogTitle className="winner-title">{foodName(result,language)}</DialogTitle><DialogDescription className="winner-description">{foodSubtitle(result,language)} · <strong>{priceLabel(result.price,language,true)}</strong> {t.perPerson}</DialogDescription>{oracleNote&&<p className="winner-charm">{oracleNote[language]}</p>}{!oracleNote&&result.quip&&language==='vi'&&<p className="winner-quip">“{result.quip}”</p>}<div className="winner-art"><FoodImage food={result} language={language}/></div><div className="winner-actions"><a className="find-button" href={`https://www.google.com/maps/search/${encodeURIComponent(result.name+' '+t.nearby)}`} target="_blank" rel="noreferrer">{t.find} <ArrowUpRight size={16}/></a><a className="grabfood-button" href={`https://food.grab.com/vn/vi/restaurants?${new URLSearchParams({search:result.name,'support-deeplink':'true',searchParameter:result.name})}`} target="_blank" rel="noreferrer" aria-label={language==='vi'?`Đặt ${result.name} qua GrabFood`:`Find ${foodName(result,language)} on GrabFood`}><span className="grabfood-label"><strong>GrabFood</strong></span><ArrowUpRight size={16} aria-hidden="true"/></a><a className="shopeefood-button" href={`https://shopeefood.vn/search?q=${encodeURIComponent(result.name)}`} target="_blank" rel="noreferrer" aria-label={language==='vi'?`Tìm ${result.name} trên ShopeeFood`:`Find ${foodName(result,language)} on ShopeeFood`}><span><strong>ShopeeFood</strong></span><ArrowUpRight size={16} aria-hidden="true"/></a></div><button type="button" className="winner-continue" onClick={()=>setRevealed(false)}>{t.continue}</button></div>}</DialogContent></Dialog>

 <section className="inventory"><div className="section-heading"><div><span className="eyebrow">{t.whatsInside}</span><div className="inventory-title-row"><h2>{activeTheme.catalog[language]} <span>{filteredInventory.length.toString().padStart(2,'0')}</span></h2><PreferencesPanel preferences={preferences} language={language} disabled={spinning} variant="inventory"/></div></div><div className="inventory-tools"><label className="inventory-search"><Search size={15} aria-hidden="true"/><input type="search" value={inventoryQuery} onChange={e=>setInventoryQuery(e.target.value)} placeholder={t.searchCatalog} aria-label={t.searchCatalog}/></label></div></div><div className="inventory-grid">{inventoryCards}</div></section>

 </>
 <footer className="site-footer">
  <div className="footer-grid">
   <div className="footer-brand-col">
    <a href={`${basePath}/`} className="footer-brand-link" aria-label="Măm Măm UED">
     <img src={`${basePath}/brand/logo.png`} width={154} height={52} alt="Măm Măm UED"/>
    </a>
    <p className="footer-tagline">{t.footerTagline}</p>
   </div>
   <div className="footer-team-col">
    <h3 className="footer-heading"><Users size={14} aria-hidden="true"/>{t.team}</h3>
    <ul className="footer-members">
     {teamMembers.map(member=><li key={member.name}><span>{member.name}</span>{member.className&&<span className="member-class">{member.className}</span>}</li>)}
    </ul>
   </div>
   <div className="footer-contact-col">
    <h3 className="footer-heading">{t.contact}</h3>
    <div className="footer-contact-list">
     <a href="mailto:maiianh1820@gmail.com"><Mail size={15} aria-hidden="true"/><span>maiianh1820@gmail.com</span></a>
     <a href="tel:0942978813"><Phone size={15} aria-hidden="true"/><span>0942978813</span></a>
    </div>
   </div>
  </div>
  <div className="footer-bottom">
   <span>© Măm Măm UED</span>
   <nav className="footer-links" aria-label={language==='vi'?'Liên kết chân trang':'Footer links'}>
    <a href={`${basePath}/privacy.html`}>{t.privacy}</a>
    <span aria-hidden="true">·</span>
    <a href={`${basePath}/terms.html`}>{t.terms}</a>
   </nav>
  </div>
 </footer>
 </main></div>
}
