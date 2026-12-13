import {defaultWage, wages} from "./pension-model.js?v=2026-01-01.2";

const examples={solo:[false,0],couple:[true,0],family:[true,2]};
export function sample(name) {
  const [partner,kids]=examples[name];
  return {profile:name,f:{older:false,partner,kids,years:0,delay:0},wage:defaultWage,keep:false};
}

// Retain the short public example URLs. Custom inputs belong in the fragment
// so neither the server nor external source links receive household data.
function inputs({f,wage,keep}) {
  return new URLSearchParams({partner:+f.partner,kids:f.kids,years:f.years,delay:f.delay,
    older:+f.older,keep:+keep,wage});
}
export function contextLink(page,context,anchor="") {
  if (page==="impact") return "impact.html#mode=bills&"+inputs(context);
  const hash=anchor ? "#"+anchor : "";
  if (!context) return page+".html"+hash;
  if (context.profile) return page+".html?household="+context.profile+hash;
  return page+".html"+(hash || "#scenario")+"&"+inputs(context);
}

export function readContext() {
  const [anchor,...rest]=location.hash.slice(1).split("&");
  const profile=new URLSearchParams(location.search).get("household");
  if (rest.length) {
    const fields=new URLSearchParams(rest.join("&"));
    const read=(key,max)=>{
      const v=fields.get(key);
      if (fields.getAll(key).length!==1 || !/^\d+$/.test(v) || +v>max) throw new RangeError(key);
      return +v;
    };
    const wage=read("wage",Number.MAX_SAFE_INTEGER);
    if (!wages.includes(wage)) throw new RangeError("wage");
    const f={partner:!!read("partner",1),kids:read("kids",2),years:read("years",60),
      delay:read("delay",10),older:!!read("older",1)};
    return {anchor,context:{f,wage,keep:!!read("keep",1)}};
  }
  if (profile!==null && !Object.hasOwn(examples,profile)) throw new RangeError("household");
  return {anchor,context:profile ? sample(profile) : null};
}

export function describe({f,wage,keep},tr) {
  return [f.older?"80+":tr("מתחת לגיל 80","Under 80"),
    f.partner?tr("עם בן/בת זוג תלויים","Dependent spouse"):tr("ללא בן/בת זוג תלויים","No dependent spouse"),
    tr("ילדים","Children")+" "+f.kids,tr("שנות ביטוח","Insurance years")+" "+f.years,
    tr("שנות דחייה","Deferral years")+" "+f.delay,tr("שכר ממוצע","Average wage")+" ₪"+wage.toLocaleString("en-US"),
    f.older && (keep?tr("תוספת הגיל נשמרת","Age supplement retained"):tr("ללא תוספת גיל בהצעות","No age supplement in proposals"))
  ].filter(Boolean).join(" · ");
}
