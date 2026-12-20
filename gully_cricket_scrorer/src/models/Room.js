import mongoose from 'mongoose';

const RoomSchema = new mongoose.Schema(
  {
    roomCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    hostId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    hostEmail: {
      type: String,
      required: true,
    },
    hostName: {
      type: String,
      default: 'Host',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    matchState: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.models.Room || mongoose.model('Room', RoomSchema);
