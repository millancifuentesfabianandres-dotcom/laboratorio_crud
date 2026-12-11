const API = '/api';
const money = value => new Intl.NumberFormat('es-CO',{style:'currency',currency:'COP',maximumFractionDigits:0}).format(Number(value)||0);
const fallbackImage = 'https://images.unsplash.com/photo-1485965120184-e220f721d03e?auto=format&fit=crop&w=900&q=80';
let products = [], activeCategory = 'Todos', authMode = 'login';
let cart = JSON.parse(localStorage.getItem('bikeCart') || '[]');
let token = localStorage.getItem('bikeToken') || '';
let currentUser = JSON.parse(localStorage.getItem('bikeUser') || 'null');
const $ = selector => document.querySelector(selector);

async function api(url, options={}) {
  const headers = {'Content-Type':'application/json', ...(options.headers||{})};
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(API + url, {...options, headers});
  const data = await response.json().catch(()=>({message:'Respuesta no válida del servidor.'}));
  if (!response.ok) throw new Error(data.message || 'Ocurrió un error.');
  return data;
}
function toast(message){const el=$('#toast');el.textContent=message;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),2400)}
function saveCart(){localStorage.setItem('bikeCart',JSON.stringify(cart));renderCart()}
function updateCartCount(){$('#cartCount').textContent=cart.reduce((sum,item)=>sum+item.quantity,0)}
function renderProducts(){
  const grid=$('#productGrid'); grid.innerHTML='';
  if(!products.length){$('#catalogMessage').textContent='No encontramos productos para esta búsqueda.';return}
  $('#catalogMessage').textContent=`${products.length} producto(s) disponibles`;
  products.forEach(p=>{
    const card=document.createElement('article');card.className='product-card';
    const image=p.image_url && p.image_url.startsWith('http')?p.image_url:fallbackImage;
    card.innerHTML=`<div class="product-image"><img src="${image}" alt="${escapeHtml(p.name)}" onerror="this.src='${fallbackImage}'"><span class="product-category">${escapeHtml(p.category)}</span></div>
      <div class="product-info"><h3>${escapeHtml(p.name)}</h3><p>${escapeHtml(p.description||'Producto Bike Store.')}</p>
      <div class="product-bottom"><span class="price">${money(p.price)}</span><button class="add-button" data-add="${p.id}">+ Agregar</button></div></div>`;
    grid.appendChild(card);
  });
}
function escapeHtml(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
async function loadProducts(){
  const params=new URLSearchParams();if(activeCategory!=='Todos')params.set('category',activeCategory);
  const term=$('#searchInput').value.trim();if(term)params.set('search',term);
  try{products=await api('/products?'+params.toString());renderProducts()}
  catch(error){$('#catalogMessage').textContent=error.message+' Verifica que el backend y MySQL estén funcionando.'}
}
function addToCart(id){
  const product=products.find(p=>p.id===Number(id));if(!product)return;
  const existing=cart.find(item=>item.id===product.id);
  if(existing){if(existing.quantity>=product.stock)return toast('No hay más unidades disponibles.');existing.quantity++}
  else cart.push({id:product.id,name:product.name,price:Number(product.price),image_url:product.image_url,quantity:1,stock:product.stock});
  saveCart();toast('Producto agregado al carrito.');
}
function renderCart(){
  const container=$('#cartItems');container.innerHTML='';
  if(!cart.length)container.innerHTML='<div class="empty-cart">🛒<br><br>Tu carrito está vacío.<br>¡Explora nuestros productos!</div>';
  cart.forEach(item=>{
    const row=document.createElement('div');row.className='cart-row';
    row.innerHTML=`<img src="${item.image_url||fallbackImage}" onerror="this.src='${fallbackImage}'" alt=""><div><h4>${escapeHtml(item.name)}</h4><small>${money(item.price)}</small><div class="quantity"><button data-qty="${item.id}" data-change="-1">−</button><span>${item.quantity}</span><button data-qty="${item.id}" data-change="1">+</button></div></div><button class="remove-item" data-remove="${item.id}">Eliminar</button>`;
    container.appendChild(row);
  });
  const total=cart.reduce((sum,item)=>sum+item.price*item.quantity,0);
  $('#cartSubtotal').textContent=money(total);$('#checkoutTotal').textContent=money(total);updateCartCount();
}
function openPanel(id){$('#overlay').classList.add('show');$(id).classList.add(id==='#cartDrawer'?'open':'open');}
function closePanels(){$('#overlay').classList.remove('show');$('#cartDrawer').classList.remove('open');document.querySelectorAll('.modal').forEach(m=>m.classList.remove('open'))}
function openAuth(mode='login'){
  authMode=mode;$('#authModal').classList.add('open');$('#overlay').classList.add('show');renderAuth();
}
function renderAuth(){
  const logged=!!(token&&currentUser);
  $('#authForm').classList.toggle('hidden',logged);$('#loggedPanel').classList.toggle('hidden',!logged);
  $('#authTitle').textContent=logged?'Tu cuenta':authMode==='login'?'Bienvenido de nuevo':'Crea tu cuenta';
  $('#authDescription').textContent=logged?'Administra tu cuenta y revisa tus pedidos.':authMode==='login'?'Ingresa a tu cuenta de Bike Store.':'Regístrate para realizar tus compras.';
  $('#nameField').classList.toggle('hidden',authMode==='login');
  $('#nameField input').required=authMode==='register';
  $('#authSubmit').textContent=authMode==='login'?'Ingresar':'Crear cuenta';
  document.querySelectorAll('.auth-tab').forEach(b=>b.classList.toggle('active',b.dataset.auth===authMode));
  if(logged)$('#welcomeUser').textContent=`Hola, ${currentUser.name}. Has iniciado sesión.`;
}
function setSession(data){token=data.token;currentUser=data.user;localStorage.setItem('bikeToken',token);localStorage.setItem('bikeUser',JSON.stringify(currentUser));renderAuth()}
async function loadOrders(){
  try{const orders=await api('/orders/mine');$('#ordersList').innerHTML=orders.length?orders.map(o=>`Pedido #${o.id} · ${money(o.total)} · ${escapeHtml(o.status)}`).join('<br>'):'Todavía no tienes pedidos.'}
  catch(e){$('#ordersList').textContent=e.message}
}

$('#productGrid').addEventListener('click',e=>{const b=e.target.closest('[data-add]');if(b)addToCart(b.dataset.add)});
$('#filters').addEventListener('click',e=>{const b=e.target.closest('[data-filter]');if(!b)return;activeCategory=b.dataset.filter;document.querySelectorAll('.filter').forEach(x=>x.classList.toggle('active',x===b));loadProducts()});
document.querySelectorAll('.category-card').forEach(b=>b.addEventListener('click',()=>{activeCategory=b.dataset.category;document.querySelectorAll('.filter').forEach(x=>x.classList.toggle('active',x.dataset.filter===activeCategory));loadProducts();$('#catalogo').scrollIntoView({behavior:'smooth'})}));
$('#searchForm').addEventListener('submit',e=>{e.preventDefault();activeCategory='Todos';document.querySelectorAll('.filter').forEach(x=>x.classList.toggle('active',x.dataset.filter==='Todos'));loadProducts();$('#catalogo').scrollIntoView({behavior:'smooth'})});
$('#cartBtn').addEventListener('click',()=>openPanel('#cartDrawer'));
$('#accountBtn').addEventListener('click',()=>openAuth('login'));
$('#overlay').addEventListener('click',closePanels);
document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',closePanels));
$('#cartItems').addEventListener('click',e=>{
  const qty=e.target.closest('[data-qty]'),remove=e.target.closest('[data-remove]');
  if(qty){const item=cart.find(x=>x.id===Number(qty.dataset.qty));if(item){item.quantity+=Number(qty.dataset.change);if(item.quantity<=0)cart=cart.filter(x=>x.id!==item.id);if(item.quantity>item.stock)item.quantity=item.stock;saveCart()}}
  if(remove){cart=cart.filter(x=>x.id!==Number(remove.dataset.remove));saveCart()}
});
$('#checkoutBtn').addEventListener('click',()=>{
  if(!cart.length)return toast('Agrega productos antes de continuar.');
  if(!token){closePanels();openAuth('login');toast('Inicia sesión para finalizar tu compra.');return}
  closePanels();$('#checkoutModal').classList.add('open');$('#overlay').classList.add('show');$('#checkoutTotal').textContent=money(cart.reduce((s,i)=>s+i.price*i.quantity,0));
});
document.querySelectorAll('.auth-tab').forEach(b=>b.addEventListener('click',()=>{authMode=b.dataset.auth;renderAuth();$('#authMessage').textContent=''}));
$('#authForm').addEventListener('submit',async e=>{
  e.preventDefault();const form=new FormData(e.currentTarget);const payload=Object.fromEntries(form.entries());
  $('#authMessage').textContent='Procesando...';
  try{const data=await api(authMode==='login'?'/auth/login':'/auth/register',{method:'POST',body:JSON.stringify(payload)});setSession(data);$('#authMessage').textContent=data.message;toast(data.message);e.currentTarget.reset()}
  catch(error){$('#authMessage').textContent=error.message}
});
$('#logoutBtn').addEventListener('click',()=>{token='';currentUser=null;localStorage.removeItem('bikeToken');localStorage.removeItem('bikeUser');renderAuth();$('#ordersList').textContent='';toast('Sesión cerrada.')});
$('#myOrdersBtn').addEventListener('click',loadOrders);
$('#checkoutForm').addEventListener('submit',async e=>{
  e.preventDefault();if(!cart.length)return;
  const form=new FormData(e.currentTarget);const payload=Object.fromEntries(form.entries());
  payload.items=cart.map(i=>({id:i.id,quantity:i.quantity}));
  $('#checkoutMessage').textContent='Registrando tu pedido...';
  try{
    const result=await api('/orders',{method:'POST',body:JSON.stringify(payload)});
    cart=[];saveCart();e.currentTarget.reset();$('#checkoutMessage').textContent=`${result.message} Número de pedido: #${result.orderId}. Total: ${money(result.total)}.`;
    toast('¡Tu pedido fue registrado!');await loadProducts();
  }catch(error){$('#checkoutMessage').textContent=error.message}
});
$('#menuBtn').addEventListener('click',()=>document.querySelector('.nav-links').classList.toggle('menu-open'));
document.querySelectorAll('.nav-links a').forEach(a=>a.addEventListener('click',()=>document.querySelector('.nav-links').classList.remove('menu-open')));
renderCart();renderAuth();loadProducts();