import mongoose from 'mongoose';

const commentSchema = new mongoose.Schema({
    author: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'User' // Asume que tienes un modelo 'User'
    },
    commentText: {
        type: String,
        required: false,
        trim: true // Elimina espacios en blanco al principio y al final
    },
    imageURL: { // ¡Nuevo campo para la imagen del comentario!
        type: String,
        required: false // La imagen es opcional para un comentario
    },
    createdAt: {
        type: Date,
        default: Date.now,
    }
});

const Comment = mongoose.model('Comment', commentSchema);
export default Comment;