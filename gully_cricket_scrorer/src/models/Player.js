import mongoose from 'mongoose';

const PlayerSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    ownerEmail: { type: String, default: '', lowercase: true, trim: true, index: true },
    playerCode: { type: String, required: true, unique: true, uppercase: true, trim: true },
    fullName: { type: String, required: true, trim: true },
    battingStyle: { type: String, default: 'Right-hand bat' },
    bowlingStyle: { type: String, default: 'Right-arm medium' },
    profileImage: { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.models.Player || mongoose.model('Player', PlayerSchema);
