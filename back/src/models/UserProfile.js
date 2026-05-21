const mongoose = require('mongoose')

const USERS_COLLECTION = process.env.MONGODB_USERS_COLLECTION || 'Users'

const savedParkingSchema = new mongoose.Schema(
  {
    id: String,
    name: String,
    address: String,
    lat: Number,
    lng: Number,
    savedAt: String,
  },
  { _id: false },
)

const carSchema = new mongoose.Schema(
  {
    brand: {
      type: String,
      trim: true,
      maxlength: 40,
    },
    model: {
      type: String,
      trim: true,
      maxlength: 60,
    },
    licensePlate: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: 16,
    },
  },
  { _id: false },
)

const userProfileSchema = new mongoose.Schema(
  {
    clientId: {
      type: String,
      unique: true,
      sparse: true,
      index: true,
    },
    username: {
      type: String,
      trim: true,
      maxlength: 40,
      unique: true,
      sparse: true,
    },
    usernameKey: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
      select: false,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      unique: true,
      sparse: true,
      index: true,
    },
    passwordHash: {
      type: String,
      select: false,
    },
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
      index: true,
    },
    driverName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 40,
      default: 'Conductor anonimo',
    },
    userSettings: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    favoriteParkingIds: {
      type: [String],
      default: [],
    },
    savedParking: {
      type: savedParkingSchema,
      default: null,
    },
    car: {
      type: carSchema,
      default: null,
    },
  },
  {
    versionKey: false,
    timestamps: true,
  },
)

module.exports = mongoose.model('UserProfile', userProfileSchema, USERS_COLLECTION)
