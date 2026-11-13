import mongoose from "mongoose";

const productSchema = new mongoose.Schema({
    name:{type:String, required:true},
    description:{type:String, required:true},
    price:{type:Number, required:true},
    image:{type:Array, required:true},
    category:{type:String, required:true},
    subCategory:{type:String, required:true},
    sizes:{type:Array, required:true},
    bestseller:{type:Boolean},
    date:{type:Number, required:true},
    externalUrl:{type:String, default:""},
    externalStore:{type:String, default:""},
    externalVariantId:{type:String, default:""},
    handle:{type:String, default:""},
    available:{type:Boolean, default:true},
    variants:{type:Array, default:[]},
    customizable:{type:Boolean, default:true},
    customPrice:{type:Number, default:null},
    colors:{type:Array, default:[]},
    sizeChart:{type:String, default:""},
    setType:{type:String, default:""},
    garment:{type:String, default:""}
})

const productModel =mongoose.models.product || mongoose.model("product",productSchema)

export default productModel