import mongoose from 'mongoose';

const MatchSchema = new mongoose.Schema(
  {
    tournamentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tournament', default: null },
    tournamentName: { type: String, default: '' },
    teamAId: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', default: null },
    teamBId: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', default: null },
    teamAName: { type: String, required: true },
    teamBName: { type: String, required: true },
    matchMode: { type: String, enum: ['normal', 'tournament'], default: 'normal' },
    playoffStage: { type: String, default: '' },
    format: { type: String, default: 'T20' },
    overs: { type: Number, default: 20 },
    venue: { type: String, default: 'Local Cricket Ground' },
    status: { type: String, enum: ['upcoming', 'live', 'innings_break', 'completed'], default: 'completed' },
    startTime: { type: Date, default: Date.now },
    result: { type: String, default: '' },
    manOfTheMatch: { type: String, default: '' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

export default mongoose.models.Match || mongoose.model('Match', MatchSchema);
