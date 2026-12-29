import { createCanvas, GlobalFonts, loadImage } from '@napi-rs/canvas';
import { writeFileSync, writeSync, existsSync } from 'node:fs';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
for(const [family,src,w,style='normal'] of [['Book','fraunces',700],['Bold','fraunces',900],['Ink','kaushan-script',400],['UI','nunito-sans',900],['Small','barlow-condensed',700]]){
 if(!GlobalFonts.registerFromPath('node_modules/@fontsource/'+src+'/files/'+src+'-latin-'+w+'-'+style+'.woff2',family))throw Error(family);
}
const art={}; for(const n of ['worlds','key','story','ending','journey'])if(existsSync('../art/'+n+'.png'))art[n]=await loadImage('../art/'+n+'.png');
const W=1600,H=900, res=+(process.env.WIDTH||1920)/W, canvas=createCanvas(W*res,H*res);
let c=canvas.getContext('2d'), t=0;
const {sin,cos,abs,PI,max,min,floor,round,pow,sqrt}=Math,T=2*PI,cl=u=>min(1,max(0,u)), lerp=(a,b,u)=>a+(b-a)*u, mod=(a,b)=>((a%b)+b)%b, random=n=>mod(sin(1234.88*n+165.91)*8887.91,1), ease=x=>cl(x)**2*(3-2*cl(x)),fade=(x,l,d=.35)=>ease(x/d)*ease((l-x)/d),out=x=>1-(1-cl(x))**3;
const save=()=>c.save(),restore=()=>c.restore(),alpha=a=>c.globalAlpha*=cl(a),move=(x,y,s=1,r=0)=>{save();c.translate(x,y);if(r)c.rotate(r);if(s!==1)c.scale(s,s)},end=()=>restore(),paint=(f,l,w)=>{if(f){c.fillStyle=f;c.fill()}if(l){c.strokeStyle=l;c.lineWidth=w;c.stroke()}},box=(x,y,w,h,f,r=0,l,z)=>{c.beginPath();if(r)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h);paint(f,l,z)},oval=(x,y,a,b,f,l,z)=>{c.beginPath();c.ellipse(x,y,a,b,0,0,T);paint(f,l,z)},dot=(x,y,r,f,l,z)=>oval(x,y,r,r,f,l,z),line=(a,f,l,z,closed=true)=>{c.beginPath();for(let i=0;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);if(closed)c.closePath();paint(f,l,z)},stroke=(a,f,w)=>line(a,null,f,w,false),gradient=(x,y,X,Y,...stops)=>{const g=c.createLinearGradient(x,y,X,Y);stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));return g},vgrad=(a,b,...g)=>gradient(0,a,0,b,...g),shadow=(f='#08143099',r=10,x=0,y=4)=>{c.shadowColor=f;c.shadowBlur=r*res;c.shadowOffsetX=x*res;c.shadowOffsetY=y*res},unshadow=()=>shadow('transparent',0,0,0);
const white='#fffdf5', gold='#ffdc80', navy='#172046',red='#e8343d',coral='#ff605c';
function text(s,x,y,size,font='UI',f=white,a='center',border=null,bw=0,sp=0){c.font=size+'px '+font;c.textAlign=a;c.textBaseline='middle';c.letterSpacing=sp+'px';if(border){c.lineWidth=bw;c.strokeStyle=border;c.strokeText(s,x,y)}c.fillStyle=f;c.fillText(s,x,y);c.letterSpacing='0px'}
function glow(x,y,r,col,a=1){save();alpha(a);let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');box(x-r,y-r,2*r,2*r,g);end()}
function star(x,y,r,col='#fffbea',rot=0){move(x,y,r,rot);line([0,-1,.18,-.17,.72,0,.18,.16,0,1,-.19,.16,-.72,0,-.18,-.17],col);end()}
function flower(x,y,r,f='#ff93a1',l='#ffdfb0',a=0){move(x,y,r,a);for(let j=0;j<5;j++){c.rotate(T/5);c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-.62,-.44,-.42,-1.13,-.16,-1);c.lineTo(0,-.83);c.lineTo(.17,-1);c.bezierCurveTo(.54,-1.02,.51,-.4,0,0);paint(f,l,.052)}dot(0,0,.22,'#ffdc6e');end()}
function artFrame(name,q,z=1,ax=.5,ay=.5){let im=art[name]||art.key,cols=q<0?1:2,w=im.width/cols,h=im.height/cols,ox=q<0?0:(q%2)*w,oy=q<0?0:floor(q/2)*h,sw=min(w-6,(h-6)*16/9)/z,sh=sw*9/16;c.drawImage(im,ox+3+(w-6-sw)*ax,oy+3+(h-6-sh)*ay,sw,sh,0,0,W,H)}
function particles(time,num,mode='pink',depth=1,wind=1){
 for(let j=0;j<num;j++){
  let n=j+103*depth,h=random(n+4.75),v=random(11+n),p=random(n+8.6),d=(.25+.88*p)*depth,tw=n*7+time*(1.2+v*2),x=mod(1900*h+time*d*wind*(55+90*v)+50*sin(tw*.6),1900)-150,y=mod(1150*v+time*d*(mode==='gold'?-60:58)+20*cos(tw),1150)-125;
  if(mode==='gold'){save();alpha(.5+.45*sin(tw));if(j%6===0)star(x,y,d*10,'#fff4af',tw*.18);else dot(x,y,d*3,'#fff8c1');end();continue}
  move(x,y,d,tw*.64);c.scale(.25+.78*abs(cos(tw)),1);alpha(.64+.3*h);
  c.beginPath();c.moveTo(0,13);c.bezierCurveTo(-1,7,-15,-6,-4,-11);c.lineTo(0,-7);c.lineTo(3,-12);c.bezierCurveTo(14,-6,5,11,0,13);paint(mode==='jade'?(h>.6?'#caffad':'#5ecc99'):(h>.65?'#fff3ee':h>.3?'#ffc4d3':'#ff8eac'));end()
 }
}
function burst(x,y,u,r=150,seed=1,n=26,color='#ffdd72'){
 if(u<0||u>=1)return;save();alpha(1-u*u);dot(x,y,r*.75*out(u)+1,null,'#ffffe5a3',5*(1-u));glow(x,y,r*(.4+u),'#fffab2',.83*(1-u));
 for(let j=0;j<n;j++){let a=random(j+seed)*T,d=(.52+.64*random(j+1.61))*r*out(u);let xx=x+cos(a)*d,yy=y+sin(a)*d+65*u*u;if(j%4===0)star(xx,yy,(16+10*random(j))*(1-u),white,a+u);else dot(xx,yy,(6+3*random(j))*(1-u),j%2?color:white)}end()
}
function letter(x,y,s,r=0,open=false){
 move(x,y,s,r);shadow('#3e0d315a',11,0,7);box(-64,-42,128,84,'#fff6d9',4,'#b46548',2);unshadow();
 line([-63,-41,0,9,63,-41,63,41,-63,41],'#ffdfae');line([-63,41,0,-1,63,41],'#fff0ce','#edbe82',1.7);
 line([-63,-41,0,open?-90:10,63,-41],'#fffbeb','#bd7848',1.8);if(!open){dot(0,6,14,'#b0273d','#ffe6a0',2);flower(0,6,8,'#ffb294','#ffe2a6')};end()
}
function bell(x,y,s=1,a=0){
 move(x,y,s,a);let fg=gradient(-35,0,36,0,'#ae5220','#ffeb80','#ffe9a0','#e89b21','#9a471b');box(-10,-48,20,22,fg,7,'#6f3218',3);dot(0,0,35,fg,'#682f21',3);box(-38,-6,76,10,fg,4,'#77351c',2);
 dot(0,15,7,'#562535');stroke([0,15,0,33],'#562535',4);oval(-16,-19,7,4,'#fff7cd');end()
}
function fox(x,y,size,angle,fly=0,press=0,look=1){
 const ink='#4b2535',f='#fffae9',grey='#c7baca',shade='#e7dcdd', verm='#f33636',shadeR='#b71c35',beat=sin(t*5.6), blink=mod(t+.12,3.4)<.115;
 move(x,y,size,angle);c.scale(look,1);c.translate(0,press*1.5+beat*1.3);
 // Folded tail and four individually jointed paws.
 move(-16,6,1,beat*.13-.48*fly);line([0,4,-31,7,-50,-9,-58,-44,-30,-35,-14,-21,-9,-8],f,ink,2.5);
 line([-50,-9,-28,-17,-14,-21,-9,-8,0,4,-31,7],shade);line([-58,-44,-31,-35,-47,-19],verm,ink,1.6);line([-47,-19,-30,-35,-28,-17],grey);stroke([-47,-19,-28,-17,-31,7],'#937687',1);end();
 for (let side of [-1,1]) for(let leg of [-1,1]){move(leg*13+side*4,13,1,-leg*fly*(.92+.19*side*sin(t*18)));line([-6,-5,7,0,6,18,0,22,-5,18],side<0?grey:f,ink,2);line([-6,-5,0,22,-5,18],grey);end()}
 line([-28,4,-13,-13,14,-14,26,6,14,23,-13,22,-29,13],f,ink,2.5);line([-28,4,-13,-13,-12,21,-29,13],shade);line([-12,21,6,3,14,22],grey);line([-12,21,22,16,14,23],shade);
 move(5,3,1,.1+.18*sin(t*7));line([0,0,-27,6-6*fly,-44,10+5*beat-14*fly,-39,3-10*fly,-48,-1-12*fly,-28,-2,0,-6],verm,shadeR,1.3);end();
 move(11,-12+press*4,1,.06*beat-.12*fly);for(let k of [-1,1]){move(k*22,-11,1,k*(.14+fly*.28+.06*cos(t*8+k)));c.scale(k,1);line([-13,2,12,-33,11,12],f,ink,2.5);line([.5,-17,12,-33,11,-6],verm);line([-7,2,6,-12,7,6],'#ffb9ae');end()}
 line([-41,3,-19,-15,6,-22,26,-13,40,4,14,25,-11,24],f,ink,2.6);line([-41,3,-8,3,14,25,-11,24],shade);line([-19,-15,6,-22,-8,3,-41,3],'#efe8e6');line([40,4,14,25,26,2],'#edd2cc');
 for(let i of [-1,1]){let xx=i===1?26:-5;if(blink||press>.5||fly>.3){c.beginPath();c.moveTo(xx-5,1);c.quadraticCurveTo(xx,-7,xx+5,0);paint(null,'#331f37',3)}else{oval(xx,-1,3.6,5.3,'#311f30');dot(xx+1,-3,1.35,'white')}oval(xx,6,5.4,2.25,'#ff9d9d')}
 line([9,3,17,3,13,7],ink,ink,1.45);if(fly>.2){line([7,9,18,9,13,16],'#e15a54',ink,1.4)}else stroke([8,9,12,8,16,10],ink,1.4);end();
 stroke([-5,11,11,15,26,12],shadeR,5);bell(18,20,.225,.16*sin(t*8));end()
}
function lantern(x,y,i,live,jump,shift,world){
 const low='#781f35',rim='#2a1f40',swing=sin(t*2+i)*.14;
 move(x,y+49,1.03);let bounce=jump<0?0:13*sin(jump*18)*Math.exp(-jump*5);
 c.translate(0,bounce);if(live)glow(0,55,140,'#ffbc46',.43);
 if(shift){for(let dir of [-1,1]){let y=61+5*sin(6*t);stroke([dir*89-9,y+dir*5,dir*89,y-dir*6,dir*89+9,y+dir*5],white,5)}}
 move(0,116,1,swing);line([-5,0,5,0,8,46,0,39,-8,46],red,rim,2);dot(0,15,6,gold,'#852d38',2);end();
 let g=gradient(-64,0,64,0,'#a72043','#ff433f','#ff7553','#ffb263','#ff5c39','#b91b37');
 box(-63,5,126,104,g,42,rim,4);for(let j=1;j<=7;j++){let yy=j*12+7,b=61-max(0,abs(j-4)-2)*4;c.beginPath();c.moveTo(-b,yy);c.quadraticCurveTo(0,yy+6,b,yy);paint(null,'#8315347d',1.9)}
 box(-39,105,78,13,rim,5,low,1.5);box(-32,108,64,4,gold,1);box(-74,-4,148,17,rim,6,'#53203c',2);
 box(-68,-5,136,7,live?'#fffad1':gold,4);for(let j of [-1,1]){box(j*55-4,2,8,11,'#bc7329',2)}
 dot(0,59,32,'#9f2436','#ffd985',3);dot(0,59,26,'#ff7c4e','#d83243',3);
 flower(0,59,19,'#fff2c3','#ffde94',swing);
 if(live){save();shadow('#ffeb88',14,0,0);stroke([-63,-3,63,-3],'white',5);end()}
 end()
}
function goal(x,y,u){
 move(x,y);let beam=gradient(-20,0,20,0,'#741936','#da2937','#ff4a36','#f7713b','#911638'),ink='#2b2040';
 glow(0,0,174,'#ffcd5b',.47+.07*sin(t*5));
 for(let sign of [-1,1]){
 move(sign*98,0);box(-13,-107,26,226,beam,2,ink,3);box(-18,81,36,45,ink,5);box(-20,82,40,8,gold,1);
 box(-16,-94,32,13,'#ffbc5c',3,ink,2);end()}
 box(-141,-84,282,15,'#ec4334',2,ink,3);box(-16,-120,32,43,'#c3323e',1,ink,3);
 line([-160,-129,-69,-115,66,-115,160,-129,139,-99,60,-93,-58,-93,-139,-99],red,ink,4);
 line([-168,-141,-75,-128,68,-128,168,-141,161,-126,66,-111,-66,-111,-161,-126],ink,'#ffc779',2);
 for(let i=-1;i<=1;i+=2){stroke([i*94,-69,i*49,-50,0,-60],'#8f4326',7);stroke([i*94,-71,i*49,-52,0,-62],gold,3)}
 bell(0,-31,.68,.16*sin(t*4)+(u>0?.67*Math.exp(-u)*sin(22*u):0));
 if(u<=0){let yy=30+8*sin(t*3);glow(0,yy,100,'#ffeb67',.81);letter(0,yy,.77,.12*sin(t*3));for(let j=0;j<4;j++)star(66*cos(t*2+j*2.6),yy+48*sin(t*2+j*2.6),7+5*cos(j+t*4))}
 box(-141,104,282,17,ink,5,'#862d2e',3);box(-131,106,262,4,gold,1);box(-110,120,220,14,'#c63835',4,ink,3);
 if(u>0){burst(0,18,u/1.3,258,8,55);if(u>.45){let yy=50-92*out((u-.45)/.6);star(-43,yy,18,'#fff5b9');star(43,yy,18,'#fff5b9');}}
 end()
}
function gust(x,bottom,height){
 move(x,bottom);box(-88,-height,176,height,vgrad(-height,0,'#63ffc400','#76ffdd66','#0bd7b8b0'),25);
 for(let i=0;i<19;i++){let v=mod(t*1.05+i*.338,1);save();alpha(.82*sin(v*PI));let d=-75+random(i*9.2)*150+6*sin(t*4+i);stroke([d,-v*height,d,-v*height+10+36*random(i)],'#baffef',2+2*random(i));end()}
 for(let j=0;j<3;j++){let yy=-45-j*34-mod(t*55,34);save();alpha(1-j*.2);stroke([-27,yy,0,yy-14,27,yy],'#f3fff4',7);end()}
 oval(0,0,90,18,'#097885','#92fff1',4);oval(0,0,71,8,'#89fcdd');end()
}
function gate(x,y,dir,du){
 move(x,y);glow(0,0,141,'#bf61ff',.62);c.scale(.64,1);
 for(let i=0;i<4;i++){move(0,0,1,t*dir+i*.7);let r=91+i*4;dot(0,0,r,i===0?'#481879d9':null,i%2?'#f5caff':'#a44df5',2.2);if(i===1){for(let j=0;j<8;j++){c.rotate(PI/4);star(0,r,14,gold)}}end()}
 for(let j=0;j<3;j++){let u=mod(t*.7+j*.333,1);save();alpha(1-u);dot(0,0,80*u,'#951ffe41','#e8affa',4);end()}
 end();for(let h=0;h<2;h++){let off=h*19-10;stroke([x+off-6,y-13,x+off+6,y,x+off-6,y+13],white,5)}
 if(du>0)burst(x,y,du/.6,170,3,21,'#f388ff')
}
function bramble(x,y,n=3){
 move(x,y,1,.045*sin(t*3+x));for(let j=0;j<n;j++){move(0,j*75,1,.1*sin(t*2+j));let a=[];for(let k=0;k<20;k++){let r=k%2?29:49;a.push(r*cos(k*PI/10),r*sin(k*PI/10))}line(a,'#2e184e','#fa507f',3);dot(0,0,25,'#1e1737','#6f2a62',3);for(const k of [-1,1]){move(k*11,0,1,-k*.43);oval(0,0,8,3.7,'#ff4264');end()}end()}end()
}
const tracks=[
 {start:20,end:38,name:'Sakura Academy',num:1,pts:[[205,573],[615,409],[1010,553],[1370,357]],shots:[[23.4,1.48,186],[27.6,1.38,207],[31.25,1.45,161]],tips:[[20.1,23.48,'Pull back to aim. Release to leap.'],[24.9,27.5,'Land on a lantern to jump again.'],[28.97,31.7,'Catch the wish at the gate.']]},
 {start:42,end:54,name:'Bamboo Forest',num:7,pts:[[192,420],[510,586],[1050,317],[1380,520]],shots:[[43.6,1.18,179],[46.91,1.86,81,'wind'],[50.7,1.2,172]],gust:[775,707,455],haz:[[880,446,4]],tips:[[44.71,48.45,'Ride the wind over the thorns.']]},
 {start:58,end:68,name:'Sky Islands',num:13,pts:[[175,592],[554,427,97],[964,455,-120],[1380,329]],shots:[[59.32,1.26,141],[62.3,1.3,148],[65.31,1.16,115]],haz:[[757,520,3]],tips:[[58.04,61.26,'Time the moving lanterns.']]},
 {start:71,end:78,name:'Moonlight Village',num:19,pts:[[200,574],[521,368],[1080,566],[1385,301]],shots:[[71.8,.9,110],[73.88,1.54,114,'gate'],[76.34,1.05,110]],portal:[[682,387],[937,442]],haz:[[804,207,8]],tips:[[71,74.14,'Leap through the paired mirrors.']]},
 {start:82,end:95,name:'Celestial Castle',num:25,pts:[[164,579],[623,367,-71],[1068,594,54],[1381,345]],shots:[[83.64,1.67,73,'wind'],[87.23,1.8,100,'gate'],[91.44,1.69,163]],gust:[367,706,492],portal:[[725,400],[932,434]],haz:[[466,469,4],[829,206,8],[1222,489,4]],tips:[[82,84.45,'Reach the last wish.']]}
];
function place(tr,j,time){let [x,y,b=0]=tr.pts[j];return [x,y+b*sin((time-tr.start)*2.05+j*1.6)]}
function flyPath(tr,j,u){
 let [start,d,h,mode]=tr.shots[j],a=place(tr,j,start),b=place(tr,j+1,start+d);
 if(j===2)b[1]+=21;
 if(mode==='gate'){if(u<.5){b=tr.portal[0];u*=2;h=76}else{a=tr.portal[1];u=u*2-1;h=67}}
 let x=lerp(a[0],b[0],u),y=lerp(a[1],b[1],u)-4*h*u*(1-u);
 if(mode==='wind'){let f=cl((x-tr.gust[0]+100)/200);y+=(1-u)*u*(285-680*ease(f))}
 return [x,y]
}
function petalToken(x,y,n){
 let p=sin(4*t+n);glow(x,y,61,'#ffb544',.59);move(x,y,1+.055*p,p*.11);dot(0,0,28,'#bd4a23','#fff9c3',3);dot(0,0,24,'#ffb21d','#fd7e17',2.5);flower(0,0,17,'#fff8c2','#fff4d3');star(19,-18,12+6*p);end()
}
function panel(x,y,w,h,r=24){shadow('#16152f4f',12,0,5);box(x,y,w,h,'#111c3ff0',r,'#ffe4a8',2.2);unshadow()}
function hud(tr,idx){
 const num=String(tr.num).padStart(2,'0');
 move(38,35);panel(0,0,368,83,42);dot(43,41.5,35,'#d73945','#ffbc75',2.6);text(num,43,43,36);text(tr.name,93,43,tr.name.length>15?28:31,'UI',white,'left');end();
 panel(1253,35,201,83,42);for(let i=0;i<3;i++){let tim=tr.shots[i],u=t-tim[0]-tim[1]*(tim[3]==='gate'?.25:.52);flower(1295+59*i,77,22*(1+(u>0&&u<.4?.25*sin(u*PI/.4):0)),u>0?'#ffbb2c':'#3f496a',u>0?'#fff6ba':'#939bb0')}
 panel(1479,35,83,83,42);for(let k of [-1,1])box(1515+k*10,59,11,35,white,4)
 for(let [s,e,msg] of tr.tips)if(t>=s&&t<e){save();alpha(fade(t-s,e-s,.25));c.font='35px UI';let w=c.measureText(msg).width+114;move(800,809+14*(1-out((t-s)/.35)));panel(-w/2,-38,w,76,38);star(-w/2+40,0,17,gold);text(msg,15,2,35);end();end()}
}
function game(i){
 const tr=tracks[i],s=t-tr.start,last=tr.shots[2],done=t-last[0]-last[1];let j=0;
 while(j<3&&t>=tr.shots[j][0]+tr.shots[j][1])j++;
 let [ts,d,h,mode]=tr.shots[min(j,2)], u=(t-ts)/d,first=j?tr.shots[j-1][0]+tr.shots[j-1][1]:tr.start,rest=ts-first;
 let pull=j===3?0:ease(((t-first)/rest-.14)*1.42),air=j<3&&u>=0;
 let [x,y]=air?flyPath(tr,j,u):place(tr,j,t);if(j===3)y+=21;
 let center=cl(x/1600), zoom=1.065+.02*cos(s*.77);
 if(i===4)artFrame('ending',0,zoom,center,.5);else artFrame('worlds',i,zoom,center,.5);
 box(0,0,1600,900,vgrad(0,900,'#0e163d62','#1119461a','#1015442b','#111b4055'));
 particles(t,38,i===1?'jade':i===0?'pink':'gold',.85);
 let finish=out(done/.65);let sz=1+finish*.08;
 move(800,450,sz);c.translate(-800-finish*36,-450);
 if(tr.gust)gust(...tr.gust);
 if(tr.haz)tr.haz.forEach(a=>bramble(...a));
 if(tr.portal)tr.portal.forEach(([x,y],k)=>gate(x,y,k?-1:1,t-tr.shots[1][0]-.5*tr.shots[1][1]));
 for(let k=0;k<3;k++){
 let p=place(tr,k,t),m=tr.pts[k][2];if(m){
   let y0=tr.pts[k][1]+50;save();c.setLineDash([7,9]);stroke([p[0],y0-abs(m),p[0],y0+abs(m)],'#ffffffba',5);end();
   for(let v of [-1,1])dot(p[0],y0+abs(m)*v,6,white,navy,2);
 }
 lantern(...p,k,k===j&&!air,k?t-tr.shots[k-1][0]-tr.shots[k-1][1]:-1,m,i)
 }
 goal(...place(tr,3,t),done);
 for(let k=0;k<3;k++){
 const [a,d,h,m]=tr.shots[k],f=m==='gate'?.25:.52;let p=flyPath(tr,k,f),v=t-(a+d*f);
 if(v<0)petalToken(p[0],p[1]+6*sin(t*4+k),k);
 else if(v<.62){burst(...p,v/.62,99,k);let b=out(v/.62);let xx=lerp(p[0],1295+59*k,b),yy=lerp(p[1],77,b)-123*sin(b*PI);flower(xx,yy,19,'#ffb435',white,9*b)}
 }
 let angle=0,squash=0;
 if(air){
 let onB=mode==='gate'&&u>.5,clipMin=onB?.5:0;
 let pts=[];for(let n=0;n<=27;n++){let q=max(clipMin,u-(27-n)*.0105);let [a,b]=flyPath(tr,j,q);pts.push(a,b);
 if(n<26){if(n%2===0)star(a+8*cos(t*28+n),b+14*sin(t*18+n),3+n*.26,'#fff9cf',t+n);}
 }
 for(let n=1;n<28;n++){let pp=pts.slice(n*2-2,n*2+2);stroke(pp,'#ff904078',n*1.06);stroke(pp,'#fffacc',n*.46)}
 let a=flyPath(tr,j,max(clipMin,u-.01)),b=flyPath(tr,j,min(mode==='gate'&&!onB?.49999:1,u+.01));angle=.53*Math.atan2(b[1]-a[1],b[0]-a[0]);
 if(mode==='gate')squash=pow(max(0,1-abs(u-.5)*12),2);
 burst(...place(tr,j,ts),(t-ts)/.45,107,j,17);
 }else if(j!==3){
 if(j>0)burst(x,y+46,(t-first)/.5,83,j,11);
 let strength=ease((pull-.02)/.83),a=flyPath(tr,j,0),b=flyPath(tr,j,.1),theta=Math.atan2(b[1]-a[1],b[0]-a[0]);
 if(strength>.01){
 let startPt=mode==='gate'?.49:1;
 for(let n=1;n<=24;n++){let q=n/24*startPt;if(q>strength*startPt)break;
  let p=flyPath(tr,j,q);p[1]+=(y-a[1])*(1-q);dot(...p,5+2.4*sin(n*.63-10*t),n%3===0?gold:white,'#20245599',2)
 }
 let [X,Y]=flyPath(tr,j,startPt*strength);dot(X,Y,19+2*sin(t*12),null,'#33315d88',8);dot(X,Y,19+2*sin(t*12),null,white,4);
 let px=x-120*strength*cos(theta),py=y-114*strength*sin(theta);save();alpha(ease(pull*4));stroke([x,y,px,py],'#5c204d9a',12);stroke([x,y,px,py],'#ffd670',6);
 dot(px,py,29,'#fff6',white,3);dot(px,py,12,white);dot(px,py,31+7*sin(t*4),null,'#fff8',1.4);end()
 }else{save();alpha(.7*fade(t-first,rest,.11));star(x,y-94+4*sin(6*t),14,gold);end()}
 angle=-.095*pull;y-=3*pull
 }
 if(j<3){fox(x,y,1.51*(1-.9*squash),angle,air?1:0,air?0:pull);unshadow()}
 else{
 let [gx,gy]=place(tr,3,t);fox(gx,gy+49+5*sin(t*5),1.44,.01,0,0,-1);
 if(i!==4){let cc=out(done/.55);move(gx-157*cc,gy-69*cc,cc);letter(0,0,1,-.17);end()}
 }
 end();
 hud(tr,i);
 if(i===0&&done>.43){
  let b=out((done-.43)/.52);
  save();alpha(b);box(0,0,1600,900,'#11132d8e');particles(t,77,'gold',1.6);
  move(800,450+(1-b)*240,.77+.23*b);
  shadow('#130f2eaa',29,0,16);
  box(-444,-220,888,445,'#fff3db',25,'#f1ba75',4);unshadow();
  box(-430,-207,860,418,null,16,'#cf9258',2);
  for(const a of [-1,1])for(let h of [-1,1])flower(a*407,h*183,15,'#ef806e','#f3b374');
  letter(0,-196,1.6,-.14,true);
  text('WISH   01   /   25',0,-99,30,'UI','#af3644','center',null,0,4);
  text('“I want to sing on stage.”',0,-5,56,'Book',navy);
  for(let a=-1;a<=1;a++){let k=out((done-1.02-(a+1)*.21)/.36);if(k>0){flower(101*a,115,44*k,'#fd7870','#d94436',.13*a);star(101*a+29,79,17*k,'#ffb02b')}}
  end();end()
 }
 if(done>.05&&i>0&&i<3){let v=out((done-.08)/.35);save();alpha(v);move(800,445+39*(1-v),.8+v*.2);shadow(navy,8,0,5);text('Wish found!',0,0,91,'Book',white,'center',navy,10);end();end()}
}
function subtitle(str,local,duration,y=781){
 let e=fade(local,duration,.42);if(e===0)return;save();alpha(e);box(0,484,W,416,vgrad(484,900,'#0e0f2c00','#0e0f2c41','#070e26db'));shadow('#070b26',12,0,3);text(str,W/2,y+10*(1-e),50,'Book',white,'center','#1114318a',3);end()
}
function letterbox(local,duration){let b=43;box(0,0,W,b,'#0a1026');box(0,H-b,W,b,'#0a1026')}
function scene(s,e,name,q,txt,action,dir=1){
 let l=t-s,d=e-s,u=cl(l/d);let r=dir===1?u:1-u;artFrame(name,q,1.025+.119*r,.34+.3*u,.37+.19*sin(u*PI));
 particles(t,42,q===0&&name==='journey'?'jade':name==='ending'&&q!==3?'gold':'pink',1.09,dir*1.2);
 particles(t,34,'gold',1.22,.27);
 if(action)action(l,u);
 if(txt)subtitle(txt,l,d);letterbox(l,d)
}
function title(l){
 let u=cl(l/8),r=out(l/1.15);artFrame('key',-1,1.095-.093*u,.7,.28);
 box(0,0,W,H,gradient(0,0,1070,0,'#081c50ae','#28134063','#0c103000'));
 particles(t,42,'pink',1.08);particles(t,30,'gold',1.13);
 save();alpha(r);move(340,502+55*(1-r),.819+r*.043,-.076);
 shadow('#111235b0',13,0,7);
 text('Sakura',-16,-100,193,'Ink','#ff98a1','center','#341d40',16);
 unshadow();text('Sakura',-16,-107,193,'Ink',vgrad(-185,-20,'#fffdee','#fff4db','#ffadaf'),'center','#fffbe8',2);
 text('ACADEMY',3,41,63,'Bold',white,'center','#2e2045',10,9);
 for(let sign of [-1,1]){stroke([sign*213,42,sign*276,42],gold,3);flower(sign*297,42,18,'#ff9ca6','#fff2be',.24)}
 text('The Lost Spirits',0,134,58,'Book','#ffdf8c','center','#291934',8);
 end();end();
 let f=out((l-1.25)/.75);
 save();alpha(f);shadow('#0c123c',8,0,3);text('5 WORLDS   •   25 LEVELS',342,727,30,'UI',white,'center','#201c419e',4,3);end()
}
function cinema(){
 let index=tracks.findIndex(tr=>t>=tr.start&&t<tr.end);if(index!==-1)game(index);
 else if(t<4.5)scene(0,4.5,'story',0,'It was my last day at Sakura Academy.',(l,u)=>{glow(230,356,210,'#ffc174',.31+.1*sin(l));particles(t,10,'pink',2.7)});
 else if(t<8)scene(4.5,8,'story',1,'The final bell never rang.',(l,u)=>{for(let i=0;i<7;i++){let k=cl(u*1.18-i*.07);if(k>.03)letter(800+(i%2?-1:1)*(360+200*random(i)+260*k),620-k*830, .18+.89*k, (i%2?-1:1)*(.08+k*.64))}},-1);
 else if(t<12){let l=t-8;
 artFrame('worlds',0,1.7+l*.13,.36,.025);box(0,0,W,H,'#23204f37');
 particles(t,43,'pink',1.6,2);
 for(let j=0;j<25;j++){let v=mod((j+.4)/25+l*.119,1),a=7.3*j+1.2*v,s=.095+v*v*1.52;let x=815+(120+v*900)*cos(a),y=346+(132+v*434)*sin(a)-156*v;letter(x,y,s,.62*sin(j+l*1.6))}
 subtitle('All 25 of our wishes blew away.',l,4);letterbox(l,4)}
 else if(t<16)scene(12,16,'story',2,'Then my paper fox came to life.',l=>{for(let j=0;j<13;j++){star(815+440*sin(t+j*63),432+305*cos(t*1.15+j*3),6*(1+sin(t*5+j)),'#fff6d9',t*.13)}});
 else if(t<20)scene(16,20,'story',3,'“Koma! Wait for me!”',()=>particles(t,15,'pink',1.6,-4.9),-1);
 else if(t<42)scene(38,42,'journey',0,'The forest spirits showed us a shortcut.',()=>particles(t,13,'jade',2.6,-2.9));
 else if(t<58)scene(54,58,'journey',1,'We followed the wishes above the clouds.',()=>particles(t,19,'gold',1.9,-3),-1);
 else if(t<71)scene(68,71,'journey',2,'By nightfall, we had found eighteen.',l=>{for(let i=0;i<62;i++){let x=mod(random(i)*1650-t*82,1650),y=mod(random(210+i)*1000+t*820,1000);stroke([x,y,x-2,y+19],'#cddfff57',1.25)}});
 else if(t<82)scene(78,82,'ending',1,'One wish was still missing.',()=>particles(t,97,'gold',1.6));
 else if(t<97.6)scene(95,97.6,'journey',3,'',l=>{burst(814,418,l/1.6,773,5,83);particles(t,54,'gold',2.35)});
 else if(t<102.5)scene(97.6,102.5,'ending',2,'I knew that handwriting.');
 else if(t<107.8){
 let l=t-102.5;artFrame('ending',0,1.13,.5,.6);box(0,0,W,H,'#120e36ad');particles(t,72,'gold',1.4);
 let a=out(l/.69);move(800,449+192*(1-a),.9+.1*a,-.043);
 shadow('#020c27b8',24,2,15);box(-566,-219,1132,438,'#fff3d6',5);unshadow();box(-554,-208,1108,416,null,3,'#bd7852',2);
 for(let i=0;i<7;i++)stroke([-515,-135+i*52,515,-135+i*52],'#bf855334',1.75);
 flower(-494,-152,31,'#ffa8a0','#de8e7a',.3);flower(499,159,33,'#ffa8a0','#de8e7a',.5);
 text('WISH    25   /   25',0,-128,29,'UI','#ac3753','center',null,0,3);
 save();c.beginPath();c.rect(-550,-110,1100*ease((l-.35)/1.55),218);c.clip();text('I wish today would never end.',-3,-4,69,'Ink','#26213f');end();save();alpha(ease((l-1.74)/.55));text('Mio',325,115,65,'Ink','#a83745');end();end();particles(t,21,'pink',1.53);letterbox(l,5.3)
 }
 else if(t<112.4)scene(107.8,112.4,'ending',3,'“Go on, Koma. Ring the bell.”',()=>particles(t,13,'pink',2.6),-1);
 else title(t-112.4);
 const cuts=[4.5,8,12,16,20,38,42,54,58,68,71,78,82,95,97.6,102.5,107.8,112.4];
 for(let at of cuts){let v=t-at;if(abs(v)>.53)continue;
 if([8,16,38,54,68,95,107.8,112.4].includes(at)){save();alpha(.91*pow(cl(1-abs(v)/.39),2));box(0,0,W,H,'#fff3db');end()}
 else if([20,42,58,71,82].includes(at)){
 let x=-540+cl((v+.31)/.62)*3000;
 for(let j=0;j<3;j++){let o=x-j*86;line([o,0,o+138,0,o-254,900,o-392,900],['#ffcc71','#fe5860','#1c2345'][j])}
 }else{save();alpha(.76*pow(cl(1-abs(v)/.25),1.6));box(0,0,W,H,'#070b23');end()}}
 if(t<.68||t>119){save();alpha(t<1?1-ease(t/.68):ease(t-119));box(0,0,W,H,'#080e23');end()}
}
function frame(time){t=time;c.save();c.scale(res,res);c.lineCap='round';c.lineJoin='round';c.imageSmoothingQuality='high';cinema();c.restore()}
const cmd=process.argv[2];
if(cmd==='stills'){for(let v of process.argv.slice(3)){frame(+v);writeFileSync('../review/f'+v+'.jpg',canvas.toBuffer('image/jpeg',94))}}
if(cmd==='film'){let fps=30,from=+process.argv[3]||0,to=+process.argv[4]||120;for(let f=from*fps;f<to*fps;f++){frame(f/fps);let buf=canvas.data();if(!process.stdout.write(buf))await once(process.stdout,'drain');if(f%300===0)console.error('Frame '+f)}}
if(cmd==='cues'){let events=[[4.53,0],[7.8,0],[8.47,0],[11.9,4],[15.9,1],[32.68,5],[37.83,0],[53.7,0],[67.8,0],[77.89,6],[94.6,6],[102.53,0],[107.95,6]];
for(let tr of tracks)for(let [j,[ts,d,h,m]] of tr.shots.entries()){
 events.push([ts,1],[ts+d*(m==='gate'?.25:.52),2]);if(m==='gate')events.push([ts+d/2,4]);if(j<2)events.push([ts+d,3]);else if(tr.num>1&&tr.num<25)events.push([ts+d,5]);}
writeFileSync('cues.json',JSON.stringify(events.sort((a,b)=>a[0]-b[0])))}
