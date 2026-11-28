import mongoose  from 'mongoose';

const orderSchema = new mongoose.Schema({
    userId : {type : String, required : true},
    items : {type : Array, required : true},
    amount : {type : Number, required : true},
    address : {type : Object, required : true},
    status : {type : String, required : true, default :'Order Placed'}, 
    paymentMethod : {type : String, required : true},
    payment : {type : Boolean, required : true, default : false},
    date : {type : Number, required : true},
    hasCustom : {type : Boolean, default : false},
    designStatus : {type : String, default : ''},
    // Group orders: 50% advance now, balance before dispatch
    deliveryFee : {type : Number, default : 0},
    codFee : {type : Number, default : 0},
    noReturnAccepted : {type : Boolean, default : false},
    stripeSessionId : {type : String, default : ''},
    isGroup : {type : Boolean, default : false},
    groupId : {type : String, default : ''},
    advanceAmount : {type : Number, default : 0},
    balanceAmount : {type : Number, default : 0},
    advancePaid : {type : Boolean, default : false},
    balancePaid : {type : Boolean, default : false},
    advancePaidAt : {type : Number},
    balancePaidAt : {type : Number},
    manufacturingStatus : {type : String, enum : ['pending', 'sending', 'sent', 'failed'], default : 'pending'},
    manufacturingSentAt : {type : Number},

})

const orderModel = mongoose.models.orders || mongoose.model('orders',orderSchema)

export default orderModel
