import mongoose from 'mongoose';

const InningsSchema = new mongoose.Schema(
  {
    matchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Match', required: true, index: true },
    inningsNumber: { type: Number, required: true },
    battingTeamId: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', default: null },
    bowlingTeamId: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', default: null },
    battingTeamName: { type: String, required: true },
    bowlingTeamName: { type: String, required: true },
    totalRuns: { type: Number, default: 0 },
    totalWickets: { type: Number, default: 0 },
    totalBalls: { type: Number, default: 0 },
    extras: { type: mongoose.Schema.Types.Mixed, default: {} },
    battingCard: { type: [mongoose.Schema.Types.Mixed], default: [] },
    bowlingCard: { type: [mongoose.Schema.Types.Mixed], default: [] },
  },
  { timestamps: true }
);

export default mongoose.models.Innings || mongoose.model('Innings', InningsSchema);
