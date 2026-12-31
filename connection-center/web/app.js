import { createConnection, CONNECTION_TYPES } from '../src/records.js';
const STORAGE_KEY = 'connection-center-demo-v1';
const labels = { game: 'بازی', chat: 'چت', app: 'اپلیکیشن', vpn: 'VPN' };
let activeFilter = null;
let items = load();
const $ = (id) => document.getElementById(id);
function load(){try{return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')}catch{return []}}
function save(){localStorage.setItem(STORAGE_KEY,JSON.stringify(items))}
function show(page){document.querySelectorAll('.view').forEach(v=>v.classList.add('hidden'));$(page).classList.remove('hidden');if(page==='manage')render()}
document.querySelectorAll('[data-page]').forEach(b=>b.addEventListener('click',()=>show(b.dataset.page)));
document.querySelectorAll('[data-filter]').forEach(b=>b.addEventListener('click',()=>{activeFilter=b.dataset.filter;render()}));
$('create-form').addEventListener('submit',e=>{e.preventDefault();try{const type=new FormData(e.currentTarget).get('type');if(!CONNECTION_TYPES.includes(type))throw new Error('نوع سرویس نامعتبر است');const item=createConnection({name:$('service-name').value,type});items.unshift(item);save();$('service-name').value='';show('manage');activeFilter=type;render();alert('ارتباط آزمایشی ساخته شد. برای IP و اتصال واقعی باید ارائه‌دهنده VPS متصل شود.')}catch(err){alert(err.message)}});
function render(){for(const type of CONNECTION_TYPES){$('count-'+type).textContent=String(items.filter(x=>x.type===type).length)}const list=$('records');if(!activeFilter){list.innerHTML='';return}const filtered=items.filter(x=>x.type===activeFilter);list.innerHTML=`<h3>${labels[activeFilter]}</h3>`;if(!filtered.length){list.insertAdjacentHTML('beforeend','<div class="empty">هنوز ارتباطی در این بخش نساختی.</div>');return}for(const item of filtered){const card=document.createElement('article');card.className='record';card.innerHTML=`<div class="record-top"><div><div class="record-name"></div><div class="record-meta">شناسه: ${escapeHtml(item.id)}<br>IP عمومی: تخصیص داده نشده<br>استفاده‌کننده فعال: —</div></div><span class="status">در انتظار اتصال VPS</span></div><div class="record-actions"><button data-action="copy">کپی کلید آزمایشی</button><button data-action="edit">ویرایش</button><button class="danger" data-action="delete">حذف</button></div>`;card.querySelector('.record-name').textContent=item.name;card.querySelector('[data-action=copy]').addEventListener('click',()=>copy(item.clientSecret));card.querySelector('[data-action=edit]').addEventListener('click',()=>edit(item));card.querySelector('[data-action=delete]').addEventListener('click',()=>remove(item));list.append(card)}}
function escapeHtml(v){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
async function copy(value){try{await navigator.clipboard.writeText(value);alert('کلید آزمایشی کپی شد.')}catch{alert('کپی خودکار در این مرورگر در دسترس نیست.')}}
function edit(item){$('edit-id').value=item.id;$('edit-name').value=item.name;$('edit-dialog').showModal()}
$('edit-form').addEventListener('submit',e=>{if(e.submitter?.id!=='save-edit')return;e.preventDefault();const item=items.find(x=>x.id===$('edit-id').value);if(!item)return;const name=$('edit-name').value.trim();if(!name||name.length>80){alert('نام باید بین ۱ تا ۸۰ نویسه باشد');return}item.name=name;save();$('edit-dialog').close();render()});
function remove(item){if(!confirm(`ارتباط «${item.name}» حذف شود؟`))return;items=items.filter(x=>x.id!==item.id);save();render()}
show('home');
