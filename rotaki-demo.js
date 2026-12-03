/* Rotaki — peças compartilhadas da DEMONSTRAÇÃO (tablet do carrinho, tela do caixa e tela da catraca).
   O "servidor" aqui é simulado dentro do navegador (localStorage + BroadcastChannel): as três telas
   conversam entre si quando abertas no MESMO navegador (abas diferentes). No sistema real, troque
   Rotaki.API por chamadas ao servidor (as funções já têm o formato de uma API: criar, pagar, liberar saída). */
(function(){
"use strict";
const KEY="rotaki-pedidos";
const ch=("BroadcastChannel" in window)?new BroadcastChannel("rotaki"):null;
const read=()=>{try{return JSON.parse(localStorage.getItem(KEY)||"{}")||{}}catch(e){return {}}};
const listeners=[];
const notify=()=>listeners.forEach(f=>{try{f()}catch(e){console.error(e)}});
const write=o=>{try{localStorage.setItem(KEY,JSON.stringify(o))}catch(e){}if(ch)ch.postMessage("pedidos");notify()};
if(ch)ch.onmessage=notify;
addEventListener("storage",e=>{if(e.key===KEY)notify()});

/* ---------- código de barras EAN-13 ---------- */
function ean13Check(d12){let s=0;for(let i=0;i<12;i++)s+=(+d12[i])*(i%2?3:1);return (10-s%10)%10}
function ean13(d12){d12=String(d12).padStart(12,"0").slice(-12);return d12+ean13Check(d12)}
function eanOk(c){c=String(c);return /^\d{13}$/.test(c)&&ean13Check(c.slice(0,12))===+c[12]}
const LC=["0001101","0011001","0010011","0111101","0100011","0110001","0101111","0111011","0110111","0001011"];
const GC=["0100111","0110011","0011011","0100001","0011101","0111001","0000101","0010001","0001001","0010111"];
const RC=LC.map(p=>p.replace(/./g,c=>c==="0"?"1":"0"));
const PAR=["LLLLLL","LLGLGG","LLGGLG","LLGGGL","LGLLGG","LGGLLG","LGGGLL","LGLGLG","LGLGGL","LGGLGL"];
/* desenha o código como SVG (preto no branco, com margem para o leitor conseguir ler) */
function eanSVG(code,opt){opt=opt||{};const c=String(code);if(!eanOk(c))return "";
 let bits="101";const par=PAR[+c[0]];
 for(let i=1;i<=6;i++)bits+=(par[i-1]==="L"?LC:GC)[+c[i]];
 bits+="01010";for(let i=7;i<=12;i++)bits+=RC[+c[i]];bits+="101";
 const m=opt.module||2,h=opt.height||60,q=11*m,W=bits.length*m+q*2,TH=opt.text===false?0:18;
 let r="";for(let i=0;i<bits.length;){if(bits[i]==="1"){let j=i;while(bits[j]==="1")j++;r+='<rect x="'+(q+i*m)+'" y="'+m*4+'" width="'+(j-i)*m+'" height="'+h+'"/>';i=j}else i++}
 const H=h+m*8+TH,txt=TH?'<text x="'+W/2+'" y="'+(h+m*4+15)+'" text-anchor="middle" font-family="ui-monospace,Consolas,monospace" font-size="15" letter-spacing="2" fill="#000">'+c+"</text>":"";
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+W+" "+H+'" role="img" aria-label="'+(opt.label||c)+'"><rect width="'+W+'" height="'+H+'" fill="#fff"/><g fill="#000">'+r+"</g>"+txt+"</svg>"}

/* ---------- leitor pela câmera (BarcodeDetector: Chrome/Edge no Android, ChromeOS e Mac) ---------- */
const canScan=()=>"BarcodeDetector" in window&&!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia);
async function startScanner(video,onCode){
 if(!canScan())throw new Error("sem-leitor");
 const det=new BarcodeDetector({formats:["ean_13"]});
 const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"environment"},audio:false});
 video.srcObject=stream;video.setAttribute("playsinline","");await video.play();
 let on=true,last="",lastT=0;
 (async function loop(){while(on){try{const r=await det.detect(video);for(const b of r){const v=b.rawValue,n=Date.now();if(v===last&&n-lastT<1800)continue;last=v;lastT=n;onCode(v)}}catch(e){}await new Promise(z=>setTimeout(z,220))}})();
 return ()=>{on=false;stream.getTracks().forEach(t=>t.stop());video.srcObject=null}}

/* ---------- bipe curto (confirma a leitura para quem não está olhando a tela) ---------- */
let ac;function beep(ok){try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();const o=ac.createOscillator(),g=ac.createGain();
 o.frequency.value=ok===false?220:ok==="yes"?660:880;o.type="sine";g.gain.setValueAtTime(.0001,ac.currentTime);g.gain.exponentialRampToValueAtTime(.25,ac.currentTime+.01);
 g.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+(ok===false?.45:.16));o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+.5)}catch(e){}}

/* ---------- API simulada (pedidos) ---------- */
const API={
 onChange(f){listeners.push(f)},
 all(){return read()},
 get(code){return read()[code]||null},
 /* cria o pedido quando o cliente toca em "Finalizar compra" */
 create(p){const o=read();let code;do{code=ean13("29"+String(Date.now()%1e7).padStart(7,"0")+String(Math.floor(Math.random()*1000)).padStart(3,"0"))}while(o[code]);
  o[code]=Object.assign({code,num:code.slice(8,12),status:"aguardando",criado:Date.now()},p);write(o);return o[code]},
 cancel(code){const o=read();if(o[code]&&o[code].status==="aguardando"){o[code].status="cancelado";write(o)}return o[code]||null},
 /* o caixa confirma o pagamento */
 pay(code,forma){const o=read(),x=o[code];if(!x)return {ok:false,motivo:"naoexiste"};if(x.status!=="aguardando")return {ok:false,motivo:x.status,pedido:x};
  x.status="pago";x.forma=forma;x.pago=Date.now();write(o);return {ok:true,pedido:x}},
 /* a catraca pergunta se pode liberar a saída (só uma vez por pedido) */
 exit(code){const o=read(),x=o[code];if(!x)return {ok:false,motivo:"naoexiste"};if(x.status!=="pago")return {ok:false,motivo:x.status,pedido:x};
  x.status="saiu";x.saiu=Date.now();write(o);return {ok:true,pedido:x}}
};
const money=v=>"R$ "+Number(v||0).toFixed(2).replace(".",",");
window.Rotaki={ean13,eanOk,eanSVG,canScan,startScanner,beep,API,money};
})();
