const mongoose = require('mongoose');

const invoiceSchema = new mongoose.Schema(
  {
    roomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true },
    contractId: { type: mongoose.Schema.Types.ObjectId, ref: 'Contract', required: true },
    month: { type: Number, required: true, min: 1, max: 12 },
    year: { type: Number, required: true },
    oldElectric: { type: Number, required: true, min: 0 },
    newElectric: { type: Number, required: true, min: 0 },
    oldWater: { type: Number, required: true, min: 0 },
    newWater: { type: Number, required: true, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    isPaid: { type: Boolean, default: false },
  },
  { timestamps: true }
);

invoiceSchema.index({ roomId: 1, month: 1, year: 1 }, { unique: true });

module.exports = mongoose.model('Invoice', invoiceSchema);