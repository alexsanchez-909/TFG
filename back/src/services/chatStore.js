const ChatMessage = require('../models/ChatMessage')

function toPublicMessage(message) {
  if (!message) {
    return null
  }

  const raw = typeof message.toObject === 'function' ? message.toObject() : message

  return {
    id: raw.id,
    roomId: raw.roomId,
    user: raw.user,
    text: raw.text,
    status: raw.status,
    createdAt: raw.createdAt instanceof Date ? raw.createdAt.toISOString() : raw.createdAt,
    moderation: raw.moderation,
  }
}

async function seedChatMessages(seedMessages) {
  const existingIds = new Set(
    (await ChatMessage.find({ id: { $in: seedMessages.map((message) => message.id) } }).select('id'))
      .map((message) => message.id),
  )
  const pendingSeeds = seedMessages.filter((message) => !existingIds.has(message.id))

  if (!pendingSeeds.length) {
    return
  }

  await ChatMessage.insertMany(
    pendingSeeds.map((message) => ({
      ...message,
      createdAt: new Date(message.createdAt),
    })),
    { ordered: false },
  )
}

async function getRoomMessages(roomId) {
  const messages = await ChatMessage.find({
    roomId,
    status: 'approved',
  })
    .sort({ createdAt: 1 })
    .limit(200)
    .lean()

  return messages.map(toPublicMessage)
}

async function getModerationQueue() {
  const messages = await ChatMessage.find({ status: 'review' })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean()

  return messages.map(toPublicMessage)
}

async function createChatMessage(message) {
  const created = await ChatMessage.create({
    ...message,
    createdAt: new Date(message.createdAt),
  })

  return toPublicMessage(created)
}

async function approveMessage(id) {
  const message = await ChatMessage.findOneAndUpdate(
    { id, status: 'review' },
    { $set: { status: 'approved' } },
    { new: true },
  )

  return toPublicMessage(message)
}

async function rejectMessage(id) {
  const message = await ChatMessage.findOneAndUpdate(
    { id, status: 'review' },
    { $set: { status: 'rejected' } },
    { new: true },
  )

  return toPublicMessage(message)
}

module.exports = {
  approveMessage,
  createChatMessage,
  getModerationQueue,
  getRoomMessages,
  rejectMessage,
  seedChatMessages,
  toPublicMessage,
}
