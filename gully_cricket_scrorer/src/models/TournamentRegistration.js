import mongoose from 'mongoose';

const TournamentRegistrationSchema = new mongoose.Schema(
  {
    tournamentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tournament', required: true },
    teamId: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', required: true },
    playerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', default: null },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'approved' },
    registeredAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export default mongoose.models.TournamentRegistration ||
  mongoose.model('TournamentRegistration', TournamentRegistrationSchema);
