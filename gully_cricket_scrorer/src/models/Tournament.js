import mongoose from 'mongoose';

const TournamentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    organizerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    format: { type: String, default: 'T20' },
    startDate: { type: Date, default: Date.now },
    endDate: { type: Date, default: null },
    status: { type: String, enum: ['upcoming', 'ongoing', 'completed'], default: 'ongoing' },
    teams: { type: [String], default: [] },
    schedule: { type: [mongoose.Schema.Types.Mixed], default: [] },
  },
  { timestamps: true }
);

export default mongoose.models.Tournament || mongoose.model('Tournament', TournamentSchema);
