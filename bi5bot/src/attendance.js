// 시간 제안, 팀즈 문구, 한 줄 일정 해석, 주·월 달력. prototype/index.html 의 LOGIC 구간과 같은 코드.
import { findRoom } from "./rooms.js";
const pad=n=>String(n).padStart(2,'0'),W='일월화수목금토';
export const key=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
export const toD=k=>{const[a,b,c]=k.split('-').map(Number);return new Date(a,b-1,c)};
export const md=k=>{const d=toD(k);return `${d.getMonth()+1}/${d.getDate()}(${W[d.getDay()]})`};
export const add=(k,n)=>{const d=toD(k);d.setDate(d.getDate()+n);return key(d)};
export const weekOf=k=>{const a=add(k,-((toD(k).getDay()+6)%7));return Array.from({length:7},(_,i)=>add(a,i))};
export const monthOf=k=>{const d=toD(k),a=key(new Date(d.getFullYear(),d.getMonth(),1)),z=key(new Date(d.getFullYear(),d.getMonth()+1,0)),out=[];for(let w=weekOf(a);w[0]<=z;w=weekOf(add(w[6],1)))out.push(...w);return out};
export const nextWork=k=>{do k=add(k,1);while([0,6].includes(toD(k).getDay()));return k};
export const round30=(d,up)=>{const m=d.getHours()*60+d.getMinutes(),r=Math.min(1410,(up?Math.ceil(m/30):Math.floor(m/30))*30);return pad(Math.floor(r/60))+':'+pad(r%60)};
// 조사: 받침이 있고 ㄹ이 아니면 '으로'
export const ro=s=>{const c=s.charCodeAt(s.length-1)-0xAC00;return s+(c>=0&&c<11172&&c%28&&c%28!==8?'으로':'로')};
export const startMsg=o=>o.mode==='off'?`${md(o.date)} 연차입니다`:`${md(o.date)} ${o.time} `+({home:'재택근무 시작합니다',office:'출근합니다',out:`${ro(o.place||'외부')} 직출합니다`})[o.mode];
export const endMsg=o=>{const x=[];if(o.start&&o.start!=='09:00')x.push(o.start.replace(/^0/,'')+' 출근');if(o.rest)x.push(o.rest+'h 휴게');if(o.noLunch)x.push('점없근');
return [`${md(o.date)} ${o.time} ${o.mode==='home'?'재택근무 종료합니다':'퇴근합니다'}${x.length?` (${x.join(', ')})`:''}`,...o.next.map(startMsg)].join('\n')};
// 한 줄 일정 해석: "내일 오후 3시 공차 미팅"
// 시각 한 조각: "오후 3시", "3시 반", "15:30". 오전·오후가 없고 1~7시면 오후로 본다
const TM='(오전|오후)?\\s*(\\d{1,2})(?::(\\d{2})|시\\s*(?:(\\d{1,2})분|(반)(?!차))?)';
const hm=(ap,h,a,b,half)=>{h=+h;const mi=a||b||(half?30:0);if(ap==='오후'&&h<12)h+=12;else if(ap==='오전'&&h===12)h=0;else if(!ap&&!a&&h>=1&&h<=7)h+=12;return h<24?pad(h)+':'+pad(mi):''};
// 기간: "12일~13일", "12~13일", "12/30~1/2", "12일 오후 3시~13일 오전 11시". 시각만 "오후 3시~5시"
const DAYA='(?:(\\d{1,2})\\s*[\\/월]\\s*)?(\\d{1,2})\\s*일?',DAYB='(?:(\\d{1,2})\\s*[\\/월]\\s*(\\d{1,2})\\s*일?|(\\d{1,2})\\s*일)',TIL='\\s*[~～〜]\\s*';
const RANGE=new RegExp(DAYA+'\\s*(?:'+TM+')?'+TIL+DAYB+'\\s*(?:'+TM+')?'),TRANGE=new RegExp(TM+TIL+TM);
// 달 없이 '일'만 쓰면 이번 달(지났으면 다음 달), 달을 쓰면 올해(지났으면 내년). after보다 앞이면 한 달·한 해 뒤로
const dayOf=(mo,d,today,after)=>{const y=toD(after||today);let x=mo?new Date(y.getFullYear(),mo-1,+d):new Date(y.getFullYear(),y.getMonth(),+d);if(x<y){if(mo)x.setFullYear(x.getFullYear()+1);else x=new Date(y.getFullYear(),y.getMonth()+1,+d)}return key(x)};
export const parse=(s,today)=>{let t=' '+s+' ',date=today,endDate='',time='',endTime='',loc='',m;const cut=r=>{m=t.match(r);if(m)t=t.replace(r,' ');return m};
if(cut(RANGE)){date=dayOf(m[1],m[2],today);endDate=dayOf(m[8]||'',m[9]||m[10],today,date);if(endDate===date)endDate='';time=m[3]||m[4]?hm(m[3],m[4],m[5],m[6],m[7]):'';endTime=m[11]||m[12]?hm(m[11],m[12],m[13],m[14],m[15]):''}
else if(cut(/(\d{1,2})[\/월]\s*(\d{1,2})일?/)){const y=toD(today);let d=new Date(y.getFullYear(),m[1]-1,+m[2]);if(d<y)d.setFullYear(d.getFullYear()+1);date=key(d)}
else if(cut(/모레/))date=add(today,2);else if(cut(/내일/))date=add(today,1);else if(cut(/오늘/))date=today;
else if(cut(/(다음\s*주|이번\s*주)?\s*([월화수목금토일])요일/)){const w=(W.indexOf(m[2])+6)%7,n=(toD(today).getDay()+6)%7;date=add(today,w-n+(m[1]&&m[1][0]==='다'?7:(!m[1]&&w<n?7:0)))}
if(endDate);else if(cut(TRANGE)){time=hm(m[1],m[2],m[3],m[4],m[5]);endTime=hm(m[6],m[7],m[8],m[9],m[10]);if(endTime&&time&&endTime<=time&&!m[6]&&+endTime.slice(0,2)<12)endTime=pad(+endTime.slice(0,2)+12)+endTime.slice(2)}
else if(cut(new RegExp(TM))){time=hm(m[1],m[2],m[3],m[4],m[5])}
// 위치: "@장소", 회사 회의실 이름 일부(src/rooms.js: "뾰족" → "7층 뾰족함"), 또는 "7층 스테디룸", "6층 D", "6층 커넥트B"(층 뒤 영문·숫자로 끝나는 방 이름), "3층", "대회의실"
let rm;if(cut(/\s@\s*(\S.*?)\s*$/))loc=m[1].trim();else if(rm=findRoom(t)){loc=rm.loc||'';t=rm.text}else if(cut(/\s([Bb]?\d+층(?:\s*(?:[^\s]*(?:룸|회의실)|[^\s]*[A-Za-z0-9])(?=에서|\s))?|[^\s]*회의실)(?:에서)?(?=\s)/))loc=m[1].trim();
t=t.replace(/\s+/g,' ').trim();const type=['연차','회의','미팅','촬영'].find(x=>t.includes(x))||(/휴가|반차/.test(t)?'연차':'기타');
const off=type==='연차',o={date,endDate,time:off?'':time,endTime:off?'':endTime,type,title:t,loc};if(rm&&rm.ask)o.rooms=rm.ask;return o};
