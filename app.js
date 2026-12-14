(() => {
  "use strict";
  const STORAGE_KEY = "recolia.demo.v1";
  const seedProducts = [
    {id:"p1",name:"Tomates de saison",category:"Légumes",description:"Juteuses, mûries au soleil.",price:12,unit:"kg",stock:35,emoji:"🍅",tag:"De saison",active:true,bg:"#f8ece1"},
    {id:"p2",name:"Carottes fraîches",category:"Légumes",description:"Croquantes et pleines de goût.",price:8,unit:"kg",stock:28,emoji:"🥕",tag:"Récolte récente",active:true,bg:"#f7efe2"},
    {id:"p3",name:"Oranges marocaines",category:"Fruits",description:"Douces, parfumées et vitaminées.",price:10,unit:"kg",stock:42,emoji:"🍊",tag:"Populaire",active:true,bg:"#f8eee0"},
    {id:"p4",name:"Pommes de saison",category:"Fruits",description:"Un fruit frais pour chaque jour.",price:14,unit:"kg",stock:24,emoji:"🍎",tag:"Sélection",active:true,bg:"#f2eee3"},
    {id:"p5",name:"Courgettes",category:"Légumes",description:"Tendres, idéales à cuisiner.",price:9,unit:"kg",stock:6,emoji:"🥒",tag:"Petit stock",active:true,bg:"#e9efe2"},
    {id:"p6",name:"Pommes de terre",category:"Légumes",description:"Le grand classique de la cuisine.",price:7,unit:"kg",stock:50,emoji:"🥔",tag:"Essentiel",active:true,bg:"#f0eddf"},
    {id:"p7",name:"Fraises",category:"Fruits",description:"Une touche sucrée et délicate.",price:24,unit:"barquette",stock:12,emoji:"🍓",tag:"Selon arrivage",active:true,bg:"#f8e9e6"},
    {id:"p8",name:"Salade verte",category:"Légumes",description:"Fraîche et prête à préparer.",price:6,unit:"pièce",stock:18,emoji:"🥬",tag:"Fraîcheur",active:true,bg:"#eaf0e3"}
  ];
  const defaults = {products:seedProducts,orders:[],settings:{deliveryFee:15,storeName:"Récolia",phone:"",serviceArea:"Meknès et environs"},cart:[]};
  function loadState(){
    try{
      const raw=localStorage.getItem(STORAGE_KEY);
      if(!raw)return structuredClone(defaults);
      const data=JSON.parse(raw);
      return {products:Array.isArray(data.products)?data.products:structuredClone(seedProducts),orders:Array.isArray(data.orders)?data.orders:[],settings:{...defaults.settings,...(data.settings||{})},cart:Array.isArray(data.cart)?data.cart:[]};
    }catch(e){console.warn("Récolia: stockage local indisponible",e);return structuredClone(defaults)}
  }
  let state=loadState(), activeCategory="Tous", activePanel="overview", toastTimer=null, selectedOrderId=null, editingProductId=null;
  const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
  const money=n=>new Intl.NumberFormat("fr-MA",{minimumFractionDigits:2,maximumFractionDigits:2}).format(Number(n)||0)+" MAD";
  const dateFmt=v=>new Intl.DateTimeFormat("fr-FR",{dateStyle:"medium",timeStyle:"short"}).format(new Date(v));
  const escapeHTML=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const activeProducts=()=>state.products.filter(p=>p.active!==false);
  const getProduct=id=>state.products.find(p=>p.id===id);
  const cartLines=()=>state.cart.map(line=>({product:getProduct(line.productId),qty:line.qty})).filter(x=>x.product&&x.qty>0);
  const cartCount=()=>cartLines().reduce((n,x)=>n+x.qty,0);
  const subtotal=()=>cartLines().reduce((n,x)=>n+x.product.price*x.qty,0);
  const delivery=()=>cartCount()?Number(state.settings.deliveryFee)||0:0;
  const total=()=>subtotal()+delivery();
  function save(){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(state))}catch(e){showToast("Stockage local indisponible sur ce navigateur.")}}
  function showToast(msg){const el=$("#toast");el.textContent=msg;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),2600)}
  function statusClass(s){return ({ "Nouvelle":"status-nouvelle","En préparation":"status-preparation","Expédiée":"status-expediee","Livrée":"status-livree","Annulée":"status-annulee"})[s]||""}
  function statusBadge(s){return '<span class="status-badge '+statusClass(s)+'">'+escapeHTML(s)+'</span>'}
  function renderProducts(){
    const q=$("#productSearch").value.trim().toLocaleLowerCase("fr");
    const list=activeProducts().filter(p=>(activeCategory==="Tous"||p.category===activeCategory)&&[p.name,p.category,p.description].join(" ").toLocaleLowerCase("fr").includes(q));
    $("#productGrid").innerHTML=list.length?list.map(p=>'<article class="product-card"><div class="product-visual" style="--product-bg:'+escapeHTML(p.bg||"#eff1e7")+'"><span class="product-tag">'+escapeHTML(p.tag||p.category)+'</span><span class="product-stock '+(p.stock<=8?"low":"")+'">'+(p.stock>0?("Dispo. : "+p.stock):"Épuisé")+'</span><span class="product-emoji">'+escapeHTML(p.emoji||"🌿")+'</span></div><div class="product-info"><div class="product-meta">'+escapeHTML(p.category)+" · "+escapeHTML(p.unit)+'</div><h3>'+escapeHTML(p.name)+'</h3><div class="product-desc">'+escapeHTML(p.description||"Un produit frais sélectionné par Récolia.")+'</div><div class="product-bottom"><span class="product-price">'+money(p.price)+' <small>/ '+escapeHTML(p.unit)+'</small></span><button class="add-button" data-add="'+escapeHTML(p.id)+'" type="button" aria-label="Ajouter '+escapeHTML(p.name)+' au panier" '+(p.stock<=0?"disabled":"")+'>+</button></div><button class="buy-link" data-buy="'+escapeHTML(p.id)+'" type="button" '+(p.stock<=0?"disabled":"")+'>Acheter maintenant ↗</button></div></article>').join(""):'<div class="empty-products">Aucun produit ne correspond à votre recherche.</div>';
  }
  function renderCart(){
    $("#cartCount").textContent=cartCount();$("#drawerCount").textContent="("+cartCount()+")";
    const lines=cartLines();
    $("#cartItems").innerHTML=lines.map(({product:p,qty})=>'<div class="cart-line"><div class="cart-thumb">'+escapeHTML(p.emoji||"🌿")+'</div><div><h4>'+escapeHTML(p.name)+'</h4><small>'+money(p.price)+' / '+escapeHTML(p.unit)+'</small><div class="qty-control"><button data-qty="-1" data-id="'+escapeHTML(p.id)+'" type="button" aria-label="Diminuer">−</button><span>'+qty+'</span><button data-qty="1" data-id="'+escapeHTML(p.id)+'" type="button" aria-label="Augmenter" '+(qty>=p.stock?"disabled":"")+'>+</button></div></div><span class="cart-line-total">'+money(p.price*qty)+'</span></div>').join("");
    $("#cartEmpty").classList.toggle("hidden",lines.length>0);$("#cartItems").classList.toggle("hidden",lines.length===0);$("#cartSummary").classList.toggle("hidden",lines.length===0);
    $("#cartSubtotal").textContent=money(subtotal());$("#cartDelivery").textContent=money(delivery());$("#cartTotal").textContent=money(total());
    $("#checkoutRecap").innerHTML='<span>'+cartCount()+' article(s) · Livraison estimée incluse</span><strong>'+money(total())+'</strong>';
  }
  function openCart(){$("#cartDrawer").classList.add("open");$("#drawerBackdrop").classList.add("open");$("#cartDrawer").setAttribute("aria-hidden","false")}
  function closeCart(){$("#cartDrawer").classList.remove("open");$("#drawerBackdrop").classList.remove("open");$("#cartDrawer").setAttribute("aria-hidden","true")}
  function addToCart(id,qty=1,open=true){
    const p=getProduct(id);if(!p||p.active===false)return;
    const line=state.cart.find(x=>x.productId===id),current=line?.qty||0;
    if(current+qty>p.stock){showToast("Stock insuffisant pour "+p.name+".");return}
    if(line)line.qty+=qty;else state.cart.push({productId:id,qty});
    save();renderCart();if(open)openCart();showToast(p.name+" ajouté au panier.");
  }
  function changeQty(id,delta){
    const line=state.cart.find(x=>x.productId===id),p=getProduct(id);if(!line||!p)return;
    const n=line.qty+delta;if(n<=0)state.cart=state.cart.filter(x=>x.productId!==id);else if(n>p.stock){showToast("Stock disponible : "+p.stock);return}else line.qty=n;
    save();renderCart();renderProducts();
  }
  function showModal(id){$(id).classList.add("open");document.body.style.overflow="hidden"}
  function hideModal(id){$(id).classList.remove("open");if(!$(".modal-backdrop.open")&&!$("#cartDrawer").classList.contains("open"))document.body.style.overflow=""}
  function openCheckout(){
    if(!cartLines().length)return;
    for(const line of cartLines()){if(line.qty>line.product.stock){showToast("Vérifiez le stock de "+line.product.name+".");return}}
    closeCart();renderCart();showModal("#checkoutBackdrop");
  }
  function submitOrder(form){
    const data=Object.fromEntries(new FormData(form).entries()),lines=cartLines();
    if(!lines.length)return;
    for(const line of lines){if(line.qty>line.product.stock){showToast("Stock insuffisant : "+line.product.name);return}}
    const order={id:"RC-"+new Date().getFullYear()+"-"+String(Date.now()).slice(-6),createdAt:new Date().toISOString(),customer:{name:data.name.trim(),phone:data.phone.trim(),city:data.city.trim(),address:data.address.trim(),note:data.note.trim()},items:lines.map(x=>({productId:x.product.id,name:x.product.name,unit:x.product.unit,price:x.product.price,qty:x.qty,emoji:x.product.emoji})),subtotal:subtotal(),deliveryFee:delivery(),total:total(),status:"Nouvelle",payment:"Paiement à la livraison"};
    lines.forEach(x=>x.product.stock-=x.qty);
    state.orders.unshift(order);state.cart=[];save();renderCart();renderProducts();renderAdmin();
    hideModal("#checkoutBackdrop");$("#successOrderId").textContent=order.id;showModal("#successBackdrop");form.reset();
  }
  function setView(view){
    const admin=view==="admin";$("#storefront").classList.toggle("hidden",admin);$("#admin").classList.toggle("hidden",!admin);
    $("#storefrontNav").classList.toggle("active",!admin);$("#adminNav").classList.toggle("active",admin);
    $("#cartTrigger").classList.toggle("hidden",admin);
    if(admin)renderAdmin();window.scrollTo({top:0,behavior:"smooth"});
  }
  function switchPanel(panel){activePanel=panel;$$(".admin-tab").forEach(b=>b.classList.toggle("active",b.dataset.panel===panel));renderAdminPanel()}
  const header=(title,desc,actions="")=>'<div class="admin-panel-head"><div><h2>'+title+'</h2><p>'+desc+'</p></div><div class="admin-actions">'+actions+'</div></div>';
  function renderOverview(){
    const orders=state.orders,open=orders.filter(o=>!["Livrée","Annulée"].includes(o.status)),revenue=orders.filter(o=>o.status!=="Annulée").reduce((n,o)=>n+o.total,0),low=activeProducts().filter(p=>p.stock<=8);
    const recent=orders.slice(0,5);
    return header("Vue d'ensemble","Voici ce qui se passe sur votre boutique.")+
      '<div class="metric-grid"><div class="metric-card"><div class="metric-label">Commandes reçues</div><div class="metric-value">'+orders.length+'</div><div class="metric-foot">Depuis le lancement de cette démo</div></div><div class="metric-card"><div class="metric-label">À traiter</div><div class="metric-value">'+open.length+'</div><div class="metric-foot">Commandes non terminées</div></div><div class="metric-card"><div class="metric-label">Ventes enregistrées</div><div class="metric-value">'+money(revenue)+'</div><div class="metric-foot">Hors commandes annulées</div></div><div class="metric-card"><div class="metric-label">Produits actifs</div><div class="metric-value">'+activeProducts().length+'</div><div class="metric-foot">'+low.length+' référence(s) à surveiller</div></div></div>'+
      '<div class="admin-columns"><div class="admin-card"><div class="admin-card-head"><h3>Commandes récentes</h3><button class="text-button" data-goto="orders" type="button">Tout voir ↗</button></div>'+ (recent.length?'<div class="orders-table-wrap"><table class="data-table"><thead><tr><th>Référence</th><th>Client</th><th>Total</th><th>Statut</th></tr></thead><tbody>'+recent.map(o=>'<tr><td><strong>'+escapeHTML(o.id)+'</strong><small>'+dateFmt(o.createdAt)+'</small></td><td>'+escapeHTML(o.customer.name)+'</td><td>'+money(o.total)+'</td><td>'+statusBadge(o.status)+'</td></tr>').join("")+'</tbody></table></div>':'<div class="empty-state"><b>Aucune commande pour le moment</b>Les commandes confirmées par les clients apparaîtront ici.</div>')+'</div>'+
      '<div><div class="admin-card"><div class="admin-card-head"><h3>Stock à surveiller</h3><span class="muted">'+low.length+' référence(s)</span></div>'+(low.length?'<div class="quick-list">'+low.map(p=>'<div class="quick-item"><span class="quick-item-icon">'+escapeHTML(p.emoji)+'</span><div><b>'+escapeHTML(p.name)+'</b><small>Stock faible · '+escapeHTML(p.unit)+'</small></div><strong>'+p.stock+'</strong></div>').join("")+'</div>':'<div class="empty-state">Tout est sous contrôle. Aucun stock faible.</div>')+'</div><div class="admin-card"><div class="admin-card-head"><h3>Raccourcis</h3></div><div class="quick-list"><button class="small-button" data-goto="products" type="button">+ Ajouter un produit</button><button class="small-button" data-export="csv" type="button">↓ Exporter les commandes (CSV)</button><button class="small-button" data-goto="settings" type="button">⚙ Paramètres de livraison</button></div></div></div></div>';
  }
  function renderOrders(){
    return header("Vos commandes","Consultez les coordonnées, les articles et l'avancement de chaque commande.",'<button class="small-button" data-export="csv" type="button">↓ Exporter CSV</button>')+
      '<div class="admin-toolbar"><input class="admin-input admin-search" id="orderSearch" placeholder="Référence, nom, téléphone..." aria-label="Rechercher une commande"><select id="orderStatusFilter" aria-label="Filtrer par statut"><option value="">Tous les statuts</option>'+["Nouvelle","En préparation","Expédiée","Livrée","Annulée"].map(s=>'<option>'+s+'</option>').join("")+'</select><span class="muted">'+state.orders.length+' commande(s)</span></div><div class="admin-card"><div class="orders-table-wrap"><table class="data-table"><thead><tr><th>Commande</th><th>Client</th><th>Articles</th><th>Total</th><th>Statut</th><th>Détails</th></tr></thead><tbody id="ordersRows">'+orderRows(state.orders)+'</tbody></table></div><div class="empty-state '+(state.orders.length?"hidden":"")+'" id="ordersEmpty"><b>Votre première commande apparaîtra ici.</b>La prochaine commande client sera enregistrée dans cet espace.</div></div>';
  }
  function orderRows(orders){return orders.map(o=>'<tr><td><strong>'+escapeHTML(o.id)+'</strong><small>'+dateFmt(o.createdAt)+'</small></td><td><strong>'+escapeHTML(o.customer.name)+'</strong><small>'+escapeHTML(o.customer.phone)+' · '+escapeHTML(o.customer.city)+'</small></td><td>'+o.items.reduce((n,x)=>n+x.qty,0)+' article(s)</td><td><strong>'+money(o.total)+'</strong></td><td><select class="status-select" data-order-status="'+escapeHTML(o.id)+'">'+["Nouvelle","En préparation","Expédiée","Livrée","Annulée"].map(s=>'<option '+(o.status===s?"selected":"")+'>'+s+'</option>').join("")+'</select></td><td><button class="small-button" data-order-detail="'+escapeHTML(o.id)+'" type="button">Ouvrir ↗</button></td></tr>').join("")}
  function renderProductsAdmin(){
    return header("Catalogue & stock","Mettez à jour les produits visibles dans la boutique.")+
      '<div class="admin-card"><div class="admin-card-head"><h3 id="productFormTitle">'+(editingProductId?"Modifier le produit":"Ajouter un produit")+'</h3><span class="muted">Les changements sont visibles dans la boutique de cette démo.</span></div><form class="admin-form" id="productForm"><div class="admin-field"><label for="productName">Nom du produit</label><input class="admin-input" id="productName" name="name" required placeholder="Ex. : Avocats"></div><div class="admin-field"><label for="productCategory">Catégorie</label><select class="admin-input" id="productCategory" name="category"><option>Légumes</option><option>Fruits</option><option>Autres</option></select></div><div class="admin-field"><label for="productPrice">Prix (MAD)</label><input class="admin-input" id="productPrice" name="price" type="number" min="0" step=".5" required placeholder="12"></div><div class="admin-field"><label for="productUnit">Unité</label><select class="admin-input" id="productUnit" name="unit"><option>kg</option><option>pièce</option><option>botte</option><option>barquette</option><option>sac</option></select></div><div class="admin-field"><label for="productStock">Stock disponible</label><input class="admin-input" id="productStock" name="stock" type="number" min="0" step="1" required placeholder="20"></div><div class="admin-field"><label for="productEmoji">Icône / emoji</label><input class="admin-input" id="productEmoji" name="emoji" maxlength="8" placeholder="🥑" value="🌿"></div><div class="admin-field wide"><label for="productDescription">Description courte</label><input class="admin-input" id="productDescription" name="description" placeholder="Une description pour les clients"></div><div class="admin-field"><label for="productTag">Étiquette</label><input class="admin-input" id="productTag" name="tag" placeholder="De saison"></div><div class="admin-form-actions">'+(editingProductId?'<button class="small-button" id="cancelProductEdit" type="button">Annuler</button>':'')+'<button class="small-button primary" type="submit">'+(editingProductId?"Enregistrer les changements":"Ajouter au catalogue")+'</button></div></form></div>'+
      '<div class="admin-panel-head"><div><h2>Produits en catalogue</h2><p>'+state.products.length+' référence(s) · Le stock est décrémenté à la confirmation d'une commande.</p></div></div><div class="products-admin-grid">'+state.products.map(p=>'<article class="product-admin-card"><span class="product-admin-emoji">'+escapeHTML(p.emoji||"🌿")+'</span><div><h4>'+escapeHTML(p.name)+'</h4><p>'+money(p.price)+' / '+escapeHTML(p.unit)+' · '+escapeHTML(p.category)+'</p></div><strong class="stock-value '+(p.stock<=8?"low":"")+'">'+p.stock+'</strong><div class="product-admin-actions"><button class="small-button" data-edit-product="'+escapeHTML(p.id)+'" type="button">Modifier</button><button class="small-button" data-stock-product="'+escapeHTML(p.id)+'" type="button">+ Stock</button><button class="small-button '+(p.active===false?"primary":"")+'" data-toggle-product="'+escapeHTML(p.id)+'" type="button">'+(p.active===false?"Réactiver":"Masquer")+'</button></div></article>').join("")+'</div>';
  }
  function renderSettings(){
    return header("Paramètres de la boutique","Ajustez les informations opérationnelles utilisées par le prototype.")+
      '<div class="settings-grid"><div class="admin-card"><div class="admin-card-head"><h3>Livraison & zone</h3></div><form id="settingsForm" class="admin-form" style="grid-template-columns:1fr"><div class="admin-field"><label for="deliveryFee">Frais de livraison estimés (MAD)</label><input class="admin-input" id="deliveryFee" name="deliveryFee" type="number" min="0" step="1" required value="'+Number(state.settings.deliveryFee)+'"></div><div class="admin-field"><label for="serviceArea">Zone desservie</label><input class="admin-input" id="serviceArea" name="serviceArea" value="'+escapeHTML(state.settings.serviceArea)+'" placeholder="Meknès et environs"></div><div class="admin-field"><label for="contactPhone">Téléphone de contact Récolia</label><input class="admin-input" id="contactPhone" name="phone" type="tel" value="'+escapeHTML(state.settings.phone)+'" placeholder="+212 ..."></div><div class="admin-form-actions"><button class="small-button primary" type="submit">Enregistrer les paramètres</button></div></form></div><div class="admin-card"><div class="admin-card-head"><h3>Données & fonctionnement</h3></div><p class="settings-note">Cette version utilise le stockage local du navigateur. Les commandes, le catalogue et les paramètres ne sont pas synchronisés entre plusieurs appareils et ne constituent pas une base de données partagée.</p><div class="quick-list" style="margin-top:15px"><button class="small-button" data-export="json" type="button">↓ Sauvegarder toutes les données (JSON)</button><button class="small-button" data-export="csv" type="button">↓ Exporter les commandes (CSV)</button><button class="small-button danger" id="resetDemo" type="button">Réinitialiser les données de démonstration</button></div></div></div>';
  }
  function renderAdminPanel(){
    const target=$("#adminPanel");if(!target)return;
    target.innerHTML=activePanel==="overview"?renderOverview():activePanel==="orders"?renderOrders():activePanel==="products"?renderProductsAdmin():renderSettings();
    $("#orderTabCount").textContent=state.orders.length;
    if(activePanel==="products"&&editingProductId)fillProductForm(editingProductId);
  }
  function renderAdmin(){renderAdminPanel();$("#orderTabCount").textContent=state.orders.length}
  function fillProductForm(id){
    const p=getProduct(id);if(!p)return;const form=$("#productForm");if(!form)return;
    for(const key of ["name","category","price","unit","stock","emoji","description","tag"]){const el=form.elements[key];if(el)el.value=p[key]??""}
  }
  function saveProduct(form){
    const d=Object.fromEntries(new FormData(form).entries()),price=Number(d.price),stock=Number(d.stock);
    if(!d.name.trim()||!Number.isFinite(price)||price<0||!Number.isInteger(stock)||stock<0){showToast("Vérifiez le nom, le prix et le stock.");return}
    if(editingProductId){const p=getProduct(editingProductId);Object.assign(p,{...d,price,stock,active:p.active!==false});showToast("Produit mis à jour.");editingProductId=null}
    else{state.products.push({id:"p"+Date.now(),...d,price,stock,active:true,bg:"#edf0e5"});showToast("Produit ajouté au catalogue.")}
    save();renderProducts();renderAdminPanel();
  }
  function editProduct(id){editingProductId=id;switchPanel("products");}
  function changeOrderStatus(id,newStatus){
    const o=state.orders.find(x=>x.id===id);if(!o||o.status===newStatus)return;
    if(newStatus==="Annulée"&&o.status!=="Annulée"){o.items.forEach(item=>{const p=getProduct(item.productId);if(p)p.stock+=item.qty})}
    if(o.status==="Annulée"&&newStatus!=="Annulée"){for(const item of o.items){const p=getProduct(item.productId);if(p&&p.stock<item.qty){showToast("Stock insuffisant pour réactiver cette commande.");return}}o.items.forEach(item=>{const p=getProduct(item.productId);if(p)p.stock-=item.qty})}
    o.status=newStatus;o.updatedAt=new Date().toISOString();save();renderProducts();renderAdminPanel();
    if(selectedOrderId===id)openOrderDetail(id);showToast("Statut de la commande mis à jour.");
  }
  function openOrderDetail(id){
    const o=state.orders.find(x=>x.id===id);if(!o)return;selectedOrderId=id;
    $("#orderModalTitle").textContent=o.id;
    $("#orderDetailContent").innerHTML='<div class="detail-grid"><div class="detail-block"><small>CLIENT</small><b>'+escapeHTML(o.customer.name)+'</b><span>'+escapeHTML(o.customer.phone)+'</span></div><div class="detail-block"><small>COMMANDE</small><b>'+dateFmt(o.createdAt)+'</b><span>'+statusBadge(o.status)+'</span></div><div class="detail-block"><small>VILLE / ZONE</small><b>'+escapeHTML(o.customer.city)+'</b><span>'+escapeHTML(o.customer.address)+'</span></div><div class="detail-block"><small>PAIEMENT</small><b>'+escapeHTML(o.payment)+'</b><span>'+(o.customer.note?"Note : "+escapeHTML(o.customer.note):"Aucune note")+'</span></div></div><h3 style="font-size:11px;color:var(--forest)">Articles commandés</h3><table class="detail-items">'+o.items.map(i=>'<tr><td>'+escapeHTML(i.emoji||"🌿")+' '+escapeHTML(i.name)+' × '+i.qty+'</td><td>'+money(i.price*i.qty)+'</td></tr>').join("")+'</table><div class="detail-block" style="margin-bottom:8px"><small>ADRESSE DE LIVRAISON</small><b>'+escapeHTML(o.customer.address)+'</b></div><div class="detail-total"><span>Sous-total</span><span>'+money(o.subtotal)+'</span></div><div class="detail-total" style="border:0;padding-top:0"><span>Livraison</span><span>'+money(o.deliveryFee)+'</span></div><div class="detail-total"><span>Total</span><span>'+money(o.total)+'</span></div><div class="order-actions"><label for="detailStatus" class="muted">Statut</label><select id="detailStatus">'+["Nouvelle","En préparation","Expédiée","Livrée","Annulée"].map(s=>'<option '+(o.status===s?"selected":"")+'>'+s+'</option>').join("")+'</select><button class="small-button" id="copyOrder" type="button">Copier le récapitulatif</button></div>';
    showModal("#orderBackdrop");
  }
  function exportCSV(){
    const rows=[["Référence","Date","Client","Téléphone","Ville","Adresse","Articles","Sous-total MAD","Livraison MAD","Total MAD","Statut","Paiement","Note"]];
    state.orders.forEach(o=>rows.push([o.id,dateFmt(o.createdAt),o.customer.name,o.customer.phone,o.customer.city,o.customer.address,o.items.map(i=>i.name+" x"+i.qty).join(" | "),o.subtotal,o.deliveryFee,o.total,o.status,o.payment,o.customer.note]));
    const csv=rows.map(row=>row.map(v=>{let s=String(v??"");if(/^[=+@\-\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'}).join(";")).join("\r\n");
    downloadFile("\ufeff"+csv,"recolia-commandes-"+new Date().toISOString().slice(0,10)+".csv","text/csv;charset=utf-8");
  }
  function downloadFile(data,name,type){const blob=new Blob([data],{type}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url)}
  function orderText(o){return "Récolia — "+o.id+"\nClient : "+o.customer.name+"\nTéléphone : "+o.customer.phone+"\nVille : "+o.customer.city+"\nAdresse : "+o.customer.address+"\n"+o.items.map(i=>i.name+" × "+i.qty+" = "+money(i.price*i.qty)).join("\n")+"\nSous-total : "+money(o.subtotal)+"\nLivraison : "+money(o.deliveryFee)+"\nTOTAL : "+money(o.total)+"\nStatut : "+o.status}
  function copyText(text){if(navigator.clipboard?.writeText)navigator.clipboard.writeText(text).then(()=>showToast("Récapitulatif copié.")).catch(()=>showToast("Copie impossible dans ce navigateur."));else showToast("Copie non prise en charge par ce navigateur.")}
  $("#productGrid").addEventListener("click",e=>{const add=e.target.closest("[data-add]"),buy=e.target.closest("[data-buy]");if(add)addToCart(add.dataset.add);if(buy){addToCart(buy.dataset.buy,1,false);renderCart();if(cartCount())openCheckout()}});
  $("#cartItems").addEventListener("click",e=>{const b=e.target.closest("[data-qty]");if(b)changeQty(b.dataset.id,Number(b.dataset.qty))});
  $("#categoryFilters").addEventListener("click",e=>{const b=e.target.closest("[data-category]");if(!b)return;activeCategory=b.dataset.category;$$(".filter-chip").forEach(x=>x.classList.toggle("selected",x===b));renderProducts()});
  $("#productSearch").addEventListener("input",renderProducts);
  $("#cartTrigger").addEventListener("click",openCart);$("#closeCart").addEventListener("click",closeCart);$("#drawerBackdrop").addEventListener("click",closeCart);$("#continueShopping").addEventListener("click",closeCart);$("#checkoutButton").addEventListener("click",openCheckout);
  $("#closeCheckout").addEventListener("click",()=>hideModal("#checkoutBackdrop"));$("#checkoutBackdrop").addEventListener("click",e=>{if(e.target===$("#checkoutBackdrop"))hideModal("#checkoutBackdrop")});
  $("#checkoutForm").addEventListener("submit",e=>{e.preventDefault();if(e.currentTarget.reportValidity())submitOrder(e.currentTarget)});
  $("#finishOrder").addEventListener("click",()=>{hideModal("#successBackdrop");setView("storefront")});
  $("#closeOrder").addEventListener("click",()=>hideModal("#orderBackdrop"));$("#orderBackdrop").addEventListener("click",e=>{if(e.target===$("#orderBackdrop"))hideModal("#orderBackdrop")});
  $("#orderDetailContent").addEventListener("change",e=>{if(e.target.id==="detailStatus")changeOrderStatus(selectedOrderId,e.target.value)});
  $("#orderDetailContent").addEventListener("click",e=>{if(e.target.id==="copyOrder"){const o=state.orders.find(x=>x.id===selectedOrderId);if(o)copyText(orderText(o))}});
  $("#storefrontNav").addEventListener("click",()=>setView("storefront"));$("#adminNav").addEventListener("click",()=>setView("admin"));$("#brandHome").addEventListener("click",e=>{e.preventDefault();setView("storefront")});$("#footerHome").addEventListener("click",e=>{e.preventDefault();setView("storefront")});
  $("#shopNow").addEventListener("click",()=>$(" #catalog".trim()).scrollIntoView({behavior:"smooth"}));$("#backToProducts").addEventListener("click",()=>{$("#catalog").scrollIntoView({behavior:"smooth"})});
  $("#admin").addEventListener("click",e=>{
    const tab=e.target.closest("[data-panel]");if(tab){switchPanel(tab.dataset.panel);return}
    const goto=e.target.closest("[data-goto]");if(goto){switchPanel(goto.dataset.goto);return}
    const detail=e.target.closest("[data-order-detail]");if(detail){openOrderDetail(detail.dataset.orderDetail);return}
    const exp=e.target.closest("[data-export]");if(exp){if(exp.dataset.export==="csv")exportCSV();else downloadFile(JSON.stringify(state,null,2),"recolia-sauvegarde-"+new Date().toISOString().slice(0,10)+".json","application/json");return}
    const edit=e.target.closest("[data-edit-product]");if(edit){editProduct(edit.dataset.editProduct);return}
    const stock=e.target.closest("[data-stock-product]");if(stock){const p=getProduct(stock.dataset.stockProduct),v=prompt("Ajouter combien d'unités au stock de "+p.name+" ?", "10");if(v===null)return;const n=Number(v);if(!Number.isInteger(n)||n<0){showToast("Saisissez une quantité entière positive.");return}p.stock+=n;save();renderProducts();renderAdminPanel();showToast("Stock mis à jour.");return}
    const toggle=e.target.closest("[data-toggle-product]");if(toggle){const p=getProduct(toggle.dataset.toggleProduct);p.active=p.active===false;save();renderProducts();renderAdminPanel();showToast(p.active?"Produit visible dans la boutique.":"Produit masqué.");return}
  });
  $("#admin").addEventListener("change",e=>{if(e.target.matches("[data-order-status]"))changeOrderStatus(e.target.dataset.orderStatus,e.target.value)});
  $("#admin").addEventListener("input",e=>{
    if(e.target.id==="orderSearch"||e.target.id==="orderStatusFilter"){const q=($("#orderSearch")?.value||"").toLocaleLowerCase("fr"),s=$("#orderStatusFilter")?.value||"",filtered=state.orders.filter(o=>(!s||o.status===s)&&[o.id,o.customer.name,o.customer.phone,o.customer.city].join(" ").toLocaleLowerCase("fr").includes(q));$("#ordersRows").innerHTML=orderRows(filtered);$("#ordersEmpty").classList.toggle("hidden",filtered.length>0);if(!filtered.length)$("#ordersEmpty").classList.remove("hidden")}
  });
  $("#admin").addEventListener("submit",e=>{if(e.target.id==="productForm"){e.preventDefault();saveProduct(e.target)}if(e.target.id==="settingsForm"){e.preventDefault();const d=Object.fromEntries(new FormData(e.target).entries());state.settings={...state.settings,deliveryFee:Math.max(0,Number(d.deliveryFee)||0),serviceArea:d.serviceArea.trim(),phone:d.phone.trim()};save();renderCart();showToast("Paramètres enregistrés.")}});
  $("#admin").addEventListener("click",e=>{
    if(e.target.id==="cancelProductEdit"){editingProductId=null;renderAdminPanel()}
    if(e.target.id==="resetDemo"){if(confirm("Réinitialiser les commandes, le catalogue et les paramètres de démonstration ? Cette action est définitive pour ce navigateur.")){state=structuredClone(defaults);editingProductId=null;save();renderProducts();renderCart();renderAdmin();showToast("Données de démonstration réinitialisées.")}}
  });
  $("#year").textContent=new Date().getFullYear();renderProducts();renderCart();renderAdmin();
})();