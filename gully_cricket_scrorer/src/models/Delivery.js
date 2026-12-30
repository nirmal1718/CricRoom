import mongoose from 'mongoose';

const DeliverySchema = new mongoose.Schema(
  {
    inningsId: { type: mongoose.Schema.Types.ObjectId, ref: 'Innings', required: true, index: true },
    overNumber: { type: Number, required: true },
    ballNumber: { type: Number, required: true },
    batsmanRuns: { type: Number, default: 0 },
    extraRuns: { type: Number, default: 0 },
    extraType: { type: String, default: '' },
    isWicket: { type: Boolean, default: false },
    wicketType: { type: String, default: '' },
    batsmanName: { type: String, default: '' },
    bowlerName: { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.models.Delivery || mongoose.model('Delivery', DeliverySchema);
