import mongoose from 'mongoose';

const PlayerStatisticSchema = new mongoose.Schema(
  {
    playerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', default: null },
    ownerEmail: { type: String, default: '', lowercase: true, trim: true, index: true },
    playerName: { type: String, required: true, index: true },
    format: { type: String, default: 'T20' },
    matches: { type: Number, default: 0 },
    runs: { type: Number, default: 0 },
    ballsFaced: { type: Number, default: 0 },
    fours: { type: Number, default: 0 },
    sixes: { type: Number, default: 0 },
    wickets: { type: Number, default: 0 },
    ballsBowled: { type: Number, default: 0 },
    runsConceded: { type: Number, default: 0 },
    average: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.models.PlayerStatistic || mongoose.model('PlayerStatistic', PlayerStatisticSchema);
