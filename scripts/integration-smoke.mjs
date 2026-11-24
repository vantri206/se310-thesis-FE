import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
const base=process.env.API_BASE_URL??'http://localhost:8082/api'
const checks=[]
let admin,customer,product,category,supplier,receipt,order,originalCart
const suffix=Date.now().toString().slice(-8)
async function req(path,method='GET',body,token=admin,expected){
 const r=await fetch(base+path,{method,headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined})
 const text=await r.text();let data;try{data=JSON.parse(text)}catch{data=text}
 assert.equal(expected?r.status===expected:r.ok,true,`${method} ${path} ${r.status}: ${text.slice(0,1200)}`)
 checks.push(`${method} ${path} -> ${r.status}`);return data
}
try{
 admin=(await req('/auth/login','POST',{phone:'0900000001',password:'Demo@12345'},null)).accessToken
 customer=(await req('/auth/login','POST',{phone:'0900000011',password:'Demo@12345'},null)).accessToken
 await req('/auth/me','GET',undefined,customer)
 for(const path of ['/categories','/materials','/occasions','/storefront/policies','/products?category=3','/products?q=ao+thun&size=M&material=cotton&occasion=daily&inStock=true'])await req(path)
 for(const path of ['/admin/dashboard','/admin/products','/admin/categories','/admin/inventory','/admin/orders','/admin/returns','/admin/customers','/admin/reviews','/admin/campaigns','/admin/suppliers','/admin/goods-receipts'])await req(path)
 for(const groupBy of ['day','week','month','quarter','year']){const r=await req('/admin/reports?groupBy='+groupBy);assert(Array.isArray(r.series))}
 const csv=await req('/admin/reports/export?groupBy=month');assert(typeof csv==='string'&&csv.includes(','))
 for(const path of ['/customers/me','/customers/me/addresses','/customers/me/orders','/customers/me/orders/counts','/customers/me/orders/actionable?action=all','/customers/me/reviewable-items','/customers/me/reviews','/cart'])await req(path,'GET',undefined,customer)
 originalCart=await req('/cart','GET',undefined,customer)
 const materials=await req('/admin/materials'),occasions=await req('/admin/occasions'),sizes=await req('/admin/sizes'),colors=await req('/admin/colors')
 category=await req('/admin/categories','POST',{name:'QA '+suffix,slug:'qa-'+suffix,status:'active'})
 product=await req('/admin/products','POST',{name:'QA '+suffix,slug:'qa-product-'+suffix,categoryId:category.categoryId,description:'Sản phẩm kiểm thử tích hợp tự động.',basePrice:100000,materialId:materials[0].id,occasionIds:[occasions[0].id],images:[{url:'https://example.com/qa.jpg',altText:'QA',isPrimary:true}]})
 const variant=await req('/admin/products/'+product.productId+'/variants','POST',{sku:'QA-'+suffix,sizeId:sizes[0].sizeId,colorId:colors[0].colorId,price:100000,initialOnHand:0,status:'active'})
 const variantId=variant.variantId??variant.variants?.find(v=>v.sku==='QA-'+suffix)?.variantId
 assert(variantId)
 supplier=await req('/admin/suppliers','POST',{name:'QA supplier '+suffix,status:'active'})
 receipt=await req('/admin/goods-receipts','POST',{supplierId:supplier.supplierId,receivedAt:new Date().toISOString(),items:[{variantId,quantity:3,unitCost:50000}],note:'Automated integration QA'})
 await req('/admin/goods-receipts/'+receipt.receiptCode,'PUT',{supplierId:supplier.supplierId,receivedAt:new Date().toISOString(),items:[{variantId,quantity:4,unitCost:50000}]})
 const completed=await req('/admin/goods-receipts/'+receipt.receiptCode+'/complete','POST');assert.equal(completed.status,'completed')
 const print=await req('/admin/goods-receipts/'+receipt.receiptCode+'/print');assert(typeof print==='string'&&print.includes(receipt.receiptCode))
 await req('/admin/products/'+product.productId+'/status','PATCH',{status:'active'})
 const listing=await req('/products?q=QA+'+suffix);assert(listing.items.some(p=>p.productId===product.productId))
 await req('/cart/items','POST',{variantId,quantity:1},customer)
 let cart=await req('/cart/items/'+variantId,'PATCH',{quantity:2,selected:false},customer);assert.equal(cart.items.find(i=>i.variantId===variantId).selected,false)
 cart=await req('/cart/items/'+variantId,'PATCH',{quantity:1,selected:true},customer);assert.equal(cart.items.find(i=>i.variantId===variantId).quantity,1)
 const addresses=await req('/customers/me/addresses','GET',undefined,customer);assert(addresses.length,'Demo customer requires address')
 order=await req('/orders','POST',{addressId:addresses[0].addressId,items:[{variantId,quantity:1}],paymentMethod:'cod'},customer)
 const detail=await req('/customers/me/orders/'+order.orderCode,'GET',undefined,customer);assert.equal(detail.items[0].variantId,variantId)
 await req('/customers/me/orders/'+order.orderCode+'/cancel','POST',{reason:'Hủy đơn kiểm thử tích hợp tự động'},customer)
 await req('/admin/inventory/'+variantId+'/adjustments','POST',{type:'decrease',quantity:1,reasonCode:'stocktake',reason:'Giảm tồn sản phẩm kiểm thử tự động'})
 await req('/admin/inventory/'+variantId+'/movements')
 const report={date:'2026-11-24',passed:checks.length,checks};writeFileSync('scripts/integration-smoke-results.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2))
}catch(e){console.error(JSON.stringify({passed:checks.length,checks,error:e.message},null,2));process.exitCode=1}
finally{
 if(originalCart&&customer){
  for(const item of originalCart.items){try{const current=await req('/cart','GET',undefined,customer);if(!current.items.some(i=>i.variantId===item.variantId))await req('/cart/items','POST',{variantId:item.variantId,quantity:item.quantity},customer);await req('/cart/items/'+item.variantId,'PATCH',{quantity:item.quantity,selected:item.selected},customer)}catch(e){console.error('Cart restore:',e.message)}}
 }

 if(product)await req('/admin/products/'+product.productId+'/status','PATCH',{status:'hidden'}).catch(console.error)
 if(category)await req('/admin/categories/'+category.categoryId,'PATCH',{status:'hidden'}).catch(console.error)
 if(supplier)await req('/admin/suppliers/'+supplier.supplierId,'PATCH',{name:supplier.name,status:'hidden'}).catch(console.error)
}

