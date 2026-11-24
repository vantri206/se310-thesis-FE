import {writeFileSync} from 'node:fs'
const base=process.env.API_BASE_URL??'http://localhost:8082/api'
let token
async function call(path,method='GET',body){const r=await fetch(base+path,{method,headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});if(!r.ok)throw new Error(method+' '+path+' '+r.status+' '+await r.text());return r.status===204?undefined:r.json()}
token=(await call('/auth/login','POST',{phone:'0900000001',password:'Demo@12345'})).accessToken
const products=await call('/admin/products?q=QA+Browser&pageSize=100'),suffixes=new Set(),actions=[]
for(const row of products.items){const match=/^QA Browser (\d{8})$/.exec(row.name);if(!match)continue;const detail=await call('/admin/products/'+row.productId);if(!detail.variants.length||!detail.variants.every(v=>new RegExp('^QA-BROWSER-'+match[1]+'-[ABC]$').test(v.sku)))continue;suffixes.add(match[1]);if(row.status!=='hidden'){await call('/admin/products/'+row.productId+'/status','PATCH',{status:'hidden'});actions.push('Hidden QA product '+row.productId)}}
const suppliers=await call('/admin/suppliers?q=QA+Browser+Supplier&pageSize=100')
for(const supplier of suppliers.items){const match=/^QA Browser Supplier (\d{8})$/.exec(supplier.name);if(match&&suffixes.has(match[1])&&supplier.status!=='hidden'){await call('/admin/suppliers/'+supplier.supplierId,'PATCH',{name:supplier.name,status:'hidden'});actions.push('Hidden QA supplier '+supplier.supplierId)}}
const campaigns=await call('/admin/campaigns?q=QA+Browser+Coupon&pageSize=100')
for(const c of campaigns.items){const match=/^QA Browser Coupon (\d{8})$/.exec(c.name);if(match&&suffixes.has(match[1])&&c.status!=='ended'){await call('/admin/campaigns/'+c.campaignId+'/end','POST');actions.push('Ended QA campaign '+c.campaignId)}}
const orders=await call('/admin/orders?pageSize=100')
for(const row of orders.items){const match=/^QA Browser (\d{8})$/.exec(row.customer?.fullName??'');if(!match||!suffixes.has(match[1])||!['pending','confirmed'].includes(row.status))continue;await call('/admin/orders/'+row.orderCode+'/transitions','POST',{toStatus:'cancelled',reason:'Kết thúc kiểm thử trình duyệt, hủy đơn QA riêng'});const detail=await call('/admin/orders/'+row.orderCode);if(detail.canConfirmRefunded)await call('/admin/orders/'+row.orderCode+'/payment','POST',{action:'confirm_refunded',reference:'QA-CLEANUP'});actions.push('Cancelled QA order '+row.orderCode)}
const result={date:'2026-11-24',actions,scope:'Only QA Browser fixtures verified by product SKU prefix; historical receipts/orders retained.'};writeFileSync('scripts/e2e-cleanup-results.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2))

