/** Enhances the no-JS `<details>` menu: aria-expanded, close on link click, Escape and outside click. */
export const MENU_JS = `(function(){
var menus=document.querySelectorAll("details[data-wf-menu]");
function sync(m){var s=m.querySelector("summary");if(s)s.setAttribute("aria-expanded",m.open?"true":"false");}
function close(m){if(m.open){m.open=false;sync(m);}}
menus.forEach(function(m){
sync(m);
m.addEventListener("toggle",function(){sync(m);});
m.addEventListener("click",function(e){var t=e.target;if(t&&t.closest&&t.closest("a"))close(m);});
});
document.addEventListener("keydown",function(e){if(e.key==="Escape"){menus.forEach(function(m){if(m.open){close(m);var s=m.querySelector("summary");if(s)s.focus();}});}});
document.addEventListener("click",function(e){menus.forEach(function(m){if(m.open&&!m.contains(e.target))close(m);});});
})();
`;


/** Opens gallery links in one shared dialog and wires the carousel buttons. Plain clicks only; modified clicks keep the link. */
export const GALLERY_JS = `(function(){
var dlg=null,img,cap,count,closeBtn,links=[],idx=0,opener=null;
function el(tag,cls,label){var n=document.createElement(tag);if(cls)n.className=cls;if(label){n.setAttribute("aria-label",label);}return n;}
function btn(cls,label,text){var b=el("button",cls,label);b.type="button";b.textContent=text;return b;}
function build(){
dlg=el("dialog","wf-lightbox","Image viewer");
var fig=el("figure","wf-lightbox__figure");
img=el("img","wf-lightbox__img");
cap=el("figcaption","wf-lightbox__caption");
fig.appendChild(img);fig.appendChild(cap);
count=el("p","wf-lightbox__count");
var prev=btn("wf-lightbox__btn wf-lightbox__prev","Previous image","\\u2039");
var next=btn("wf-lightbox__btn wf-lightbox__next","Next image","\\u203A");
closeBtn=btn("wf-lightbox__btn wf-lightbox__close","Close","\\u00D7");
prev.addEventListener("click",function(){step(-1);});
next.addEventListener("click",function(){step(1);});
closeBtn.addEventListener("click",function(){dlg.close();});
dlg.addEventListener("click",function(e){var t=e.target;if(t!==img&&t!==cap&&!(t.closest&&t.closest("button")))dlg.close();});
dlg.addEventListener("keydown",function(e){if(e.key==="ArrowLeft"){e.preventDefault();step(-1);}else if(e.key==="ArrowRight"){e.preventDefault();step(1);}});
dlg.addEventListener("close",function(){if(opener&&opener.focus)opener.focus();opener=null;});
[fig,count,prev,next,closeBtn].forEach(function(n){dlg.appendChild(n);});
document.body.appendChild(dlg);
}
function show(){
var a=links[idx],i=a.querySelector("img"),item=a.closest("li"),c=item&&item.querySelector("figcaption");
img.removeAttribute("src");img.alt=i?i.alt:"";img.src=a.href;
cap.textContent=c?c.textContent:"";cap.hidden=!(c&&c.textContent);
count.textContent=(idx+1)+" / "+links.length;
}
function step(d){idx=(idx+d+links.length)%links.length;show();}
document.addEventListener("click",function(e){
if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
var a=e.target&&e.target.closest?e.target.closest("a[data-wf-lightbox]"):null;
if(!a||typeof HTMLDialogElement==="undefined")return;
var root=a.closest("section")||document;
links=Array.prototype.slice.call(root.querySelectorAll("a[data-wf-lightbox]"));
idx=links.indexOf(a);
if(idx<0)return;
e.preventDefault();
if(!dlg)build();
opener=a;show();dlg.showModal();closeBtn.focus();
});
document.querySelectorAll(".wf-gallery--carousel").forEach(function(root){
var list=root.querySelector(".wf-gallery__list"),p=root.querySelector("[data-wf-carousel-prev]"),n=root.querySelector("[data-wf-carousel-next]");
if(!list||!p||!n)return;
function sync(){
var more=list.scrollWidth>list.clientWidth+1;
p.hidden=!more||list.scrollLeft<=1;
n.hidden=!more||list.scrollLeft+list.clientWidth>=list.scrollWidth-1;
}
function go(d){var still=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;list.scrollBy({left:d*list.clientWidth*0.9,behavior:still?"auto":"smooth"});}
p.addEventListener("click",function(){go(-1);});
n.addEventListener("click",function(){go(1);});
list.addEventListener("scroll",sync,{passive:true});
window.addEventListener("resize",sync);
sync();
});
})();
`;

/** Sends the contact form in the background and shows the result in its status line; without JS the form posts normally. */
export const FORM_JS = `(function(){
var COPY={invalid_form:"Please fill in your name, a valid email address and a message.",too_many_messages:"You've sent several messages in a short time. Please try again in a few minutes.",inbox_full:"This site can't take more messages right now. Please try again later."};
var GENERIC="Your message couldn't be sent. Please try again.";
var NETWORK="Couldn't send your message. Check your connection and try again.";
document.querySelectorAll("form[data-wf-form]").forEach(function(form){
var button=form.querySelector("button[type=submit]"),status=form.querySelector("[data-wf-form-status]");
function say(t){if(status)status.textContent=t;}
form.addEventListener("submit",function(e){
e.preventDefault();
if(button&&button.disabled)return;
if(button)button.disabled=true;
say("");
fetch(form.action,{method:"POST",body:new URLSearchParams(new FormData(form)),headers:{Accept:"application/json"}}).then(function(r){
return r.json().catch(function(){return null;}).then(function(d){
if(r.ok&&d&&d.ok){say(form.getAttribute("data-wf-success")||"");form.reset();}
else{var c=d&&typeof d.error==="string"&&Object.prototype.hasOwnProperty.call(COPY,d.error)?COPY[d.error]:GENERIC;say(c);}
});
}).catch(function(){say(NETWORK);}).then(function(){if(button)button.disabled=false;});
});
});
})();
`;

export function siteJs(features: { menu: boolean; gallery: boolean; form: boolean }): string | null {
  const parts = [features.menu ? MENU_JS : "", features.gallery ? GALLERY_JS : "", features.form ? FORM_JS : ""].filter(Boolean);
  return parts.length ? parts.join("\n") : null;
}
