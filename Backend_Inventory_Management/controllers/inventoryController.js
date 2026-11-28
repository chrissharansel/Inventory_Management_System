const Product = require("../models/ProductSchema");
const Movement = require("../models/StockMovement");
const mongoose = require("mongoose");
const clean = (v) => String(v ?? "").trim();
const validId = (id) => mongoose.isValidObjectId(id);

exports.listProducts = async (req,res) => {
 try {
  const { search="", category="", stock="all", page=1, limit=100 } = req.query;
  const q = { isActive: true };
  if (search) q.$or = ["name","productId","sku","category","supplier"].map(k=>({[k]:{$regex:clean(search),$options:"i"}}));
  if (category && category !== "All") q.category = category;
  if (stock === "low") q.$expr = {$and:[{$gt:["$quantity",0]},{$lte:["$quantity","$reorderLevel"]}]};
  if (stock === "out") q.quantity = 0;
  const p = Math.max(1, Number(page)||1), l = Math.min(200,Math.max(1,Number(limit)||100));
  const [items,total] = await Promise.all([Product.find(q).sort({updatedAt:-1}).skip((p-1)*l).limit(l).lean(),Product.countDocuments(q)]);
  res.json({items,total,page:p,pages:Math.ceil(total/l)});
 } catch(e){res.status(500).json({message:"Unable to load products",error:e.message});}
};
exports.createProduct = async (req,res) => {
 try {
  const body = req.body;
  const product = await Product.create({name:clean(body.name),productId:clean(body.productId),sku:clean(body.sku)||undefined,price:Number(body.price),costPrice:Number(body.costPrice||0),category:clean(body.category),quantity:Number(body.quantity),reorderLevel:Number(body.reorderLevel??5),description:clean(body.description),supplier:clean(body.supplier),location:clean(body.location)||"Main warehouse"});
  if(product.quantity>0) await Movement.create({product:product._id,productId:product.productId,productName:product.name,type:"IN",quantity:product.quantity,previousStock:0,newStock:product.quantity,reason:"Opening stock",performedBy:req.user.name||req.user.email});
  res.status(201).json(product);
 } catch(e){res.status(e.code===11000?409:400).json({message:e.code===11000?"Product ID or SKU already exists":e.message});}
};
exports.updateProduct = async (req,res) => {
 try { if(!validId(req.params.id)) return res.status(400).json({message:"Invalid product ID"});
  const allowed=["name","productId","sku","price","costPrice","category","reorderLevel","description","supplier","location"];
  const update={}; allowed.forEach(k=>{if(req.body[k]!==undefined){if(k==="sku"&&!clean(req.body[k])) return;update[k]=["price","costPrice","reorderLevel"].includes(k)?Number(req.body[k]):clean(req.body[k]);}});
  const item=await Product.findByIdAndUpdate(req.params.id,{$set:update},{new:true,runValidators:true});
  if(!item)return res.status(404).json({message:"Product not found"}); res.json(item);
 }catch(e){res.status(e.code===11000?409:400).json({message:e.message});}
};
exports.deleteProduct = async(req,res)=>{try{if(!validId(req.params.id))return res.status(400).json({message:"Invalid product ID"});const item=await Product.findByIdAndUpdate(req.params.id,{isActive:false},{new:true});if(!item)return res.status(404).json({message:"Product not found"});res.json({message:"Product archived"});}catch(e){res.status(500).json({message:e.message});}};
exports.adjustStock = async(req,res)=>{
 const {type,quantity,reason="",reference=""}=req.body; const qty=Number(quantity);
 if(!["IN","OUT","ADJUSTMENT"].includes(type)||!Number.isInteger(qty)||qty<1)return res.status(400).json({message:"Choose a valid movement and a positive whole-number quantity"});
 try{
  if(!validId(req.params.id))return res.status(400).json({message:"Invalid product ID"});
  const product=await Product.findById(req.params.id);if(!product||!product.isActive)return res.status(404).json({message:"Product not found"});
  const query={_id:product._id,isActive:true};
  if(type==="OUT") query.quantity={$gte:qty};
  const update=type==="IN"?{$inc:{quantity:qty}}:type==="OUT"?{$inc:{quantity:-qty}}:{$set:{quantity:qty}};
  // A single atomic write prevents simultaneous requests from overwriting one another.
  const beforeDoc=await Product.findOneAndUpdate(query,update,{new:false,runValidators:true});
  if(!beforeDoc){const latest=await Product.findById(product._id).select("quantity");return res.status(latest?409:404).json({message:latest?`Insufficient stock. Available: ${latest.quantity}`:"Product not found"});}
  const before=beforeDoc.quantity, after=type==="IN"?before+qty:type==="OUT"?before-qty:qty;
  const updated=await Product.findById(product._id);
  const movement=await Movement.create({product:product._id,productId:product.productId,productName:product.name,type,quantity:qty,previousStock:before,newStock:after,reason:clean(reason),reference:clean(reference),performedBy:req.user.name||req.user.email});
  res.json({product:updated,movement});
 }catch(e){res.status(400).json({message:e.message});}
};
exports.movements=async(req,res)=>{try{const items=await Movement.find().sort({createdAt:-1}).limit(150).lean();res.json(items);}catch(e){res.status(500).json({message:e.message});}};
exports.categories=async(req,res)=>{try{res.json(await Product.distinct("category",{isActive:true}));}catch(e){res.status(500).json({message:e.message});}};
exports.dashboard=async(req,res)=>{try{
 const [totalProducts,stockAgg,lowStock,outOfStock,recentMovements,categoryAgg]=await Promise.all([
  Product.countDocuments({isActive:true}),Product.aggregate([{$match:{isActive:true}},{$group:{_id:null,units:{$sum:"$quantity"},retailValue:{$sum:{$multiply:["$quantity","$price"]}},costValue:{$sum:{$multiply:["$quantity","$costPrice"]}}}}]),
  Product.countDocuments({isActive:true,$expr:{$and:[{$gt:["$quantity",0]},{$lte:["$quantity","$reorderLevel"]}]}}),Product.countDocuments({isActive:true,quantity:0}),Movement.find().sort({createdAt:-1}).limit(6).lean(),Product.aggregate([{$match:{isActive:true}},{$group:{_id:"$category",count:{$sum:1},units:{$sum:"$quantity"}}},{$sort:{count:-1}},{$limit:6}])
 ]);
 const v=stockAgg[0]||{units:0,retailValue:0,costValue:0};res.json({totalProducts,totalUnits:v.units,retailValue:v.retailValue,costValue:v.costValue,lowStock,outOfStock,categoryBreakdown:categoryAgg,recentMovements});
 }catch(e){res.status(500).json({message:"Unable to load dashboard",error:e.message});}};
exports.exportProducts=async(req,res)=>{try{const items=await Product.find({isActive:true}).sort({name:1}).lean();const esc=v=>'"'+String(v??'').replace(/"/g,'""')+'"';const cols=["productId","name","category","quantity","reorderLevel","price","costPrice","supplier","location"];const csv=[cols.join(","),...items.map(x=>cols.map(k=>esc(x[k])).join(","))].join("\n");res.setHeader("Content-Type","text/csv");res.setHeader("Content-Disposition","attachment; filename=inventory-export.csv");res.send(csv);}catch(e){res.status(500).json({message:e.message});}};
