import mongoose from 'mongoose';

const MatchPlayerSchema = new mongoose.Schema(
  {
    matchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Match', required: true },
    playerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', required: true },
    teamId: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', default: null },
    isCaptain: { type: Boolean, default: false },
    isPlaying: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.models.MatchPlayer || mongoose.model('MatchPlayer', MatchPlayerSchema);
