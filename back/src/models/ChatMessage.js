const mongoose = require('mongoose')

const CHAT_COLLECTION = process.env.MONGODB_CHAT_COLLECTION || 'ChatMessages'

const chatMessageSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    roomId: {
      type: String,
      required: true,
      index: true,
    },
    user: {
      type: String,
      required: true,
      trim: true,
      maxlength: 40,
    },
    text: {
      type: String,
      required: true,
      trim: true,
      maxlength: 420,
    },
    status: {
      type: String,
      enum: ['approved', 'review', 'rejected'],
      required: true,
      index: true,
    },
    createdAt: {
      type: Date,
      required: true,
      default: Date.now,
      index: true,
    },
    moderation: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
  },
  {
    versionKey: false,
    timestamps: { createdAt: false, updatedAt: true },
  },
)

chatMessageSchema.index({ roomId: 1, status: 1, createdAt: 1 })

module.exports = mongoose.model('ChatMessage', chatMessageSchema, CHAT_COLLECTION)
