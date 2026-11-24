import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {writeFileSync} from 'node:fs'
const storage=()=>{const m=new Map();return{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}}
globalThis.localStorage=storage();globalThis.sessionStorage=storage()
const events=new EventTarget();globalThis.window=events
let downloaded='';globalThis.document={createElement:()=>({set href(v){},set download(v){downloaded=v},click(){}})}
const realFetch=globalThis.fetch;globalThis.fetch=(url,options)=>realFetch(String(url).startsWith('/')?'http://127.0.0.1:5174'+url:url,options)
const checks=[];const server=await createServer({server:{host:'127.0.0.1',port:5174,strictPort:true}});await server.listen()
let api
try{
 ({httpApi:api}=await server.ssrLoadModule('/src/api.ts'))
 const {readGuestCart,addGuestItem}=await server.ssrLoadModule('/src/guestCart.ts')
 const listing=await api.request('/products?inStock=true');assert(listing.items.length)
 const detail=await api.request('/products/'+listing.items[0].productId)
 const variant=detail.variants.find(v=>(v.quantityOnHand??0)-(v.quantityReserved??0)>0)
 assert(variant);addGuestItem({variantId:variant.variantId,quantity:1,productId:detail.productId,productName:detail.name,size:variant.size,color:variant.color,price:variant.price??detail.basePrice,imageUrl:null})
 const phone='09'+Date.now().toString().slice(-8)
 await api.register({fullName:'QA adapter',phone,password:'Demo@12345',email:phone+'@example.test'})
 const cart=await api.cart();assert(cart.items.some(i=>i.variantId===variant.variantId));assert.equal(readGuestCart().length,0);checks.push('Đăng ký email tùy chọn và tự gộp giỏ khách qua Vite proxy')
 await api.changePassword(false,'Demo@12345','Changed@12345');assert((await api.request('/auth/me',{},true)).userId);checks.push('Đổi mật khẩu khách, thay token và phục hồi phiên')
 await api.removeCart(variant.variantId);api.logout()
 await api.login('0900000001','Demo@12345')
 const {downloadCsv}=await server.ssrLoadModule('/src/api.ts');await downloadCsv('/admin/reports/export?groupBy=month');assert(downloaded.includes('month'));checks.push('CSV Bearer token, Blob và tên file từ Content-Disposition')
 const dashboard=await api.request('/admin/dashboard',{},true);assert(dashboard.kpis);checks.push('Admin đăng nhập và lấy dashboard qua proxy')
 const net=globalThis.fetch
 globalThis.fetch=async()=>new Response(JSON.stringify({message:'rate limited'}),{status:429,headers:{'Content-Type':'application/json','Retry-After':'12'}})
 await assert.rejects(api.request('/products'),e=>e.message.includes('12'));checks.push('Thông báo 429 dùng Retry-After')
 globalThis.fetch=async()=>new Response(JSON.stringify({code:'STOCK_CONFLICT',availableQuantity:2}),{status:409,headers:{'Content-Type':'application/json'}})
 await assert.rejects(api.request('/cart/items/1',{method:'PATCH',body:'{}'},true),e=>e.code==='STOCK_CONFLICT'&&e.message.includes('2'));checks.push('Lỗi 409 giữ code và số lượng tồn')
 globalThis.fetch=net
 const result={date:'2026-11-24',passed:checks.length,checks};writeFileSync('scripts/adapter-smoke-results.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2))
}finally{api?.logout();await server.close()}

