"use client";
/** Page-specific skeletons (Gaurav, 28 Dec 2026): every page mirrors its
 * real layout — container, eyebrow/title, mascot, chips, cards — so
 * content swaps in without jumping. Pulse in globals.css (.skeleton). */
function Bar({ w = "100%", h = 20, r = 10, className = "" }: { w?: string; h?: number; r?: number; className?: string }) {
  return <div className={`skeleton ${className}`} style={{ width: w, height: h, borderRadius: r }} aria-hidden="true" />;
}
function Circle({ size }: { size: number }) {
  return <div className="skeleton shrink-0" style={{ width: size, height: size, borderRadius: 999 }} aria-hidden="true" />;
}
function Head({ titleW = "55%", mb = true }: { titleW?: string; mb?: boolean }) {
  return (<><Bar w="170px" h={14} r={7} /><Bar w={titleW} h={34} r={12} className={`mt-2 ${mb ? "mb-8" : ""}`} /></>);
}
function Options() {
  return (<div className="mt-4 grid gap-2.5 sm:grid-cols-2">{[0,1,2,3].map((i) => <Bar key={i} h={64} r={24} />)}</div>);
}
export type SkeletonVariant = "dashboard"|"lessons"|"lesson"|"quiz"|"review"|"flashcards"|"mock"|"progress"|"reading"|"speaking"|"activity"|"settings"|"translate"|"admin"|"chooseLanguage"|"game"|"lines"|"page";
const WRAP: Record<string,string> = {
  dashboard:"mx-auto w-full max-w-2xl space-y-5 py-8 sm:py-12", lessons:"mx-auto max-w-3xl py-12",
  lesson:"mx-auto max-w-3xl py-4 sm:py-12", quiz:"mx-auto max-w-2xl py-12", review:"mx-auto max-w-2xl py-10",
  flashcards:"mx-auto max-w-2xl py-12", mock:"mx-auto max-w-3xl py-12", progress:"mx-auto max-w-2xl py-12",
  reading:"mx-auto max-w-3xl py-12", speaking:"mx-auto max-w-2xl py-6 sm:py-10", activity:"mx-auto max-w-2xl py-8 sm:py-12",
  settings:"mx-auto max-w-2xl py-12", translate:"mx-auto max-w-3xl py-12", admin:"mx-auto max-w-3xl py-12",
  chooseLanguage:"mx-auto max-w-3xl py-16", game:"mx-auto w-full max-w-3xl py-6 sm:py-10", lines:"w-full",
  page:"mx-auto w-full max-w-3xl py-6 sm:py-10",
};
export default function Skeleton({ variant = "page", lines = 3, label = "Loading" }: { variant?: SkeletonVariant; lines?: number; label?: string }) {
  return (
    <div className={WRAP[variant]} role="status" aria-busy="true" aria-label={label}>
      <span className="sr-only">{label}…</span>
      {variant === "lines" && (<div className="grid gap-3">{Array.from({length:lines}).map((_,i)=>(<div key={i} className="card grid gap-2.5"><Bar w="46%" h={22}/><Bar w="92%" h={16}/><Bar w="74%" h={16}/></div>))}</div>)}
      {variant === "dashboard" && (<>
        <section className="card card-tint flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left"><Circle size={176}/><div className="min-w-0 flex-1"><Bar w="70%" h={30} r={12} className="mx-auto sm:mx-0"/></div></section>
        <section className="card grid gap-3"><Bar h={52} r={16}/><Bar w="52%" h={16} className="mx-auto"/><Bar w="38%" h={14} className="mx-auto"/></section>
        {[0,1].map((i)=>(<section key={i} className="card grid gap-3"><div className="flex items-center justify-between gap-2"><Bar w="34%" h={20}/><Bar w="26%" h={16}/></div><Bar h={14} r={999}/></section>))}
        {[0,1].map((i)=>(<section key={i} className="card grid gap-2.5"><Bar w="36%" h={22}/>{[0,1,2].map((j)=>(<div key={j} className="flex items-center justify-between gap-3"><Bar w="42%" h={16}/><Bar w="52px" h={16}/></div>))}</section>))}
      </>)}
      {variant === "lessons" && (<>
        <Bar w="210px" h={14} r={7}/><Bar w="72%" h={34} r={12} className="mb-2 mt-2"/>
        <div className="mb-4 flex items-center gap-4"><Circle size={124}/><div className="min-w-0 flex-1"><Bar w="78%" h={20} className="mb-2"/><Bar h={14} r={999}/></div></div>
        <div className="card mb-4 flex items-center gap-4"><Circle size={34}/><div className="flex-1"><Bar w="52%" h={26}/><Bar w="68%" h={16} className="mt-2"/></div><Bar w="26px" h={20}/></div>
        <div className="mb-4 flex gap-2 overflow-hidden rounded-3xl border-2 border-ink/[0.07] bg-white/90 px-2 py-2"><Bar w="132px" h={48} r={999}/><Bar w="150px" h={48} r={999}/><Bar w="120px" h={48} r={999}/></div>
        <section className="card grid gap-3">
          <div className="flex items-center justify-between gap-3"><Bar w="46%" h={30} r={12}/><Bar w="150px" h={48} r={999}/></div>
          <Bar w="82%" h={18}/><Bar w="44%" h={18}/><Bar h={14} r={999}/>
          <div className="flex flex-col items-center gap-5 py-4">{[0,36,56,36,0].map((x,i)=>(<div key={i} style={{transform:`translateX(${x}px)`}}><Circle size={72}/></div>))}</div>
        </section>
      </>)}
      {variant === "lesson" && (<>
        <Bar w="120px" h={40} r={999}/><Bar w="190px" h={14} r={7} className="mt-4 sm:mt-6"/><Bar w="58%" h={34} r={12} className="mt-2"/>
        <div className="card mt-4 grid gap-3 sm:mt-6"><Bar w="64%" h={26}/><Bar w="94%" h={18}/><Bar w="86%" h={18}/><Bar w="70%" h={18}/><Options/><Bar h={56} r={16} className="mt-2"/></div>
      </>)}
      {variant === "quiz" && (<>
        <Bar w="170px" h={14} r={7}/><Bar w="110px" h={34} r={12} className="mb-6 mt-2"/>
        <div className="card text-center">
          <div className="mb-3 flex justify-center"><Circle size={132}/></div>
          <Bar w="190px" h={60} r={16} className="mx-auto"/>
        </div>
      </>)}
      {variant === "review" && (<>
        <Head titleW="52%" mb={false}/>
        <Bar w="46%" h={18} className="mt-2"/>
        <div className="card mt-6">
          <div className="flex items-center gap-3"><Circle size={64}/><div className="flex-1"><Bar w="44%" h={22}/><Bar h={14} r={999} className="mt-2"/></div></div>
          <Bar h={52} r={16} className="mt-4"/><Bar w="56%" h={34} r={12} className="mx-auto mt-4"/><Options/>
        </div>
      </>)}
      {variant === "flashcards" && (<>
        <Bar w="170px" h={14} r={7}/><Bar w="190px" h={34} r={12} className="mb-6 mt-2"/>
        <Bar w="52%" h={16} className="mb-6"/>
        <Bar w="44%" h={16} className="mb-3"/>
        <div className="card flex min-h-64 w-full flex-col items-center justify-center gap-3">
          <Bar w="46%" h={42} r={12}/><Circle size={26}/>
        </div>
        <div className="mt-3 flex items-center gap-2"><Bar w="150px" h={48} r={16}/><Bar w="110px" h={48} r={16}/></div>
      </>)}
      {variant === "mock" && (<>
        <Bar w="210px" h={14} r={7}/><Bar w="46%" h={34} r={12} className="mb-6 mt-2"/>
        <div className="card">
          <Bar h={48} r={16}/>
          <Bar w="88%" h={22} className="mt-4"/>
          <Bar w="34%" h={20} className="mt-2"/>
          <Bar w="24%" h={20} className="mt-1"/>
          <div className="mt-5 flex flex-wrap gap-2.5">{[190,190,190,190,190,190].map((w,i)=><Bar key={i} w={`${w}px`} h={52} r={999}/>)}</div>
          <Bar h={64} r={16} className="mt-6"/>
        </div>
      </>)}
      {variant === "progress" && (<>
        <Head titleW="66%" mb={false}/>
        <div className="card card-tint mt-6 flex flex-wrap items-center gap-5"><Circle size={104}/><div className="min-w-0 flex-1"><Bar w="58%" h={26}/><Bar w="80%" h={18} className="mt-2"/></div></div>
        {[0,1].map((i)=>(<div key={i} className="card mt-6 grid gap-2.5"><Bar w="40%" h={24}/>{[0,1,2].map((j)=><Bar key={j} w={`${88-j*12}%`} h={18}/>)}</div>))}
      </>)}
      {variant === "reading" && (<>
        <Head titleW="200px" mb={false}/>
        <div className="mt-5 flex gap-2 overflow-hidden">{[120,110,130,140].map((w,i)=><Bar key={i} w={`${w}px`} h={44} r={999}/>)}</div>
        <div className="mt-4 flex gap-2 overflow-hidden">{[70,60,60,60,60].map((w,i)=><Bar key={i} w={`${w}px`} h={40} r={999}/>)}</div>
        <div className="mt-6 grid gap-3">{[0,1,2].map((i)=>(<article key={i} className="card grid gap-2.5"><Bar w="52%" h={24}/><Bar w="94%" h={16}/><Bar w="78%" h={16}/></article>))}</div>
      </>)}
      {variant === "speaking" && (<>
        <Bar w="170px" h={14} r={7}/><Bar w="64%" h={34} r={12} className="mb-2 mt-2"/>
        {/* level pill + focus chips + voice speed, wrapping like the real row */}
        <div className="mb-2 flex flex-wrap items-center gap-1.5">
          <Bar w="300px" h={44} r={999}/>
          <Bar w="110px" h={44} r={999}/><Bar w="120px" h={44} r={999}/><Bar w="130px" h={44} r={999}/>
          <span className="ml-auto flex items-center gap-2"><Bar w="92px" h={18}/><Bar w="92px" h={44} r={999}/><Bar w="104px" h={44} r={999}/></span>
        </div>
        {/* scenario chips */}
        <div className="mb-4 flex flex-wrap gap-1.5">
          {[110,190,130,120,180,150,140].map((w,i)=><Bar key={i} w={`${w}px`} h={44} r={999}/>)}
        </div>
        <div className="card relative overflow-hidden !px-4 !py-6 text-center sm:!px-8">
          <div className="flex justify-center"><Circle size={210}/></div>
          <Bar w="120px" h={28} r={14} className="mx-auto mt-1"/>
          <Bar w="150px" h={18} className="mx-auto mt-1"/>
          <Bar w="78%" h={52} r={16} className="mx-auto mt-3"/>
          <div className="mx-auto mt-5 flex max-w-md items-center justify-center gap-3"><Circle size={64}/><Bar w="150px" h={52} r={999}/></div>
          <Bar w="88%" h={52} r={16} className="mx-auto mt-4"/>
        </div>
      </>)}
      {variant === "activity" && (<>
        <Bar w="120px" h={40} r={999}/><Bar w="190px" h={14} r={7} className="mt-6"/><Bar w="62%" h={34} r={12} className="mt-2"/>
        <div className="card mt-6">
          <div className="flex items-center gap-3"><Circle size={64}/><div className="flex-1"><Bar w="46%" h={22}/><Bar h={14} r={999} className="mt-2"/></div></div>
          <Bar h={52} r={16} className="mt-4"/><Bar w="58%" h={32} r={12} className="mx-auto mt-4"/><Options/>
        </div>
      </>)}
      {variant === "settings" && (<>
        <Head titleW="170px"/>
        <section className="card mb-6 grid gap-3"><Bar w="120px" h={24}/><div className="flex justify-between"><Bar w="60px" h={16}/><Bar w="38%" h={16}/></div><div className="flex justify-between"><Bar w="60px" h={16}/><Bar w="48%" h={16}/></div></section>
        <section className="card mb-6 grid gap-4"><Bar w="150px" h={24}/><div className="grid grid-cols-3 gap-3">{[0,1,2].map((i)=><Bar key={i} h={72} r={16}/>)}</div></section>
        <section className="card grid gap-4"><Bar w="130px" h={24}/><Bar w="34%" h={16}/><div className="grid gap-3 sm:grid-cols-2">{[0,1].map((i)=><Bar key={i} h={92} r={16}/>)}</div></section>
      </>)}
      {variant === "translate" && (<>
        <Head titleW="210px"/>
        <div className="card grid gap-4">
          <div className="flex flex-wrap items-center gap-3"><Bar w="150px" h={48} r={14}/><Bar w="48px" h={40} r={12}/><Bar w="150px" h={48} r={14}/><Bar w="64px" h={44} r={999} className="ml-auto"/></div>
          <Bar h={112} r={16}/><Bar w="150px" h={52} r={16}/>
        </div>
        <div className="mt-6 flex flex-wrap gap-2">{[120,90,110,100,170].map((w,i)=><Bar key={i} w={`${w}px`} h={38} r={999}/>)}</div>
      </>)}
      {variant === "chooseLanguage" && (<>
        <Head titleW="64%"/>
        <div className="grid gap-4 sm:grid-cols-2">{[0,1].map((i)=>(<div key={i} className="card grid gap-3"><Bar w="52%" h={28}/><Bar w="86%" h={16}/><Bar w="34%" h={18} className="mt-2"/></div>))}</div>
      </>)}
      {variant === "admin" && (<>
        <Head titleW="34%" mb={false}/>
        <div className="mt-6 grid gap-3 sm:grid-cols-4">{[0,1,2,3].map((i)=>(<div key={i} className="card grid justify-items-center gap-2 !p-4"><Bar w="34px" h={26}/><Bar w="70%" h={14}/></div>))}</div>
        <div className="card mt-6 grid gap-3"><Bar w="30%" h={24}/>{[0,1,2,3].map((i)=><Bar key={i} h={44} r={12}/>)}</div>
      </>)}
      {(variant === "game" || variant === "page") && (
        <div className="card grid gap-3"><Bar w="52%" h={28} r={12}/><Bar w="84%" h={18}/><Options/></div>
      )}
    </div>
  );
}
