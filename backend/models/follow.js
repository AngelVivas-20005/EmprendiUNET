// models/Follow.js - VERSION DEFINITIVA
import mongoose from 'mongoose';

const FollowSchema = new mongoose.Schema({
  follower: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User', // El seguidor siempre es un User
    required: true,
  },
  following: { 
    // CLAVE: Se elimina 'ref: 'User'' para aceptar polimorfismo
    type: mongoose.Schema.Types.ObjectId,
    required: true,
  },
  followingType: {
    type: String,
    required: true,
    enum: ['User', 'StartUp'] // Los modelos posibles
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// CLAVE: El índice ahora usa 'followingType' para permitir seguir a un User Y un StartUp
FollowSchema.index({ follower: 1, following: 1, followingType: 1 }, { unique: true });

const Follow = mongoose.model('Follow', FollowSchema);
export default Follow;