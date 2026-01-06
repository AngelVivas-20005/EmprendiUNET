import mongoose from 'mongoose';

const ratingSchema = new mongoose.Schema({
    // El ID del emprendimiento que está siendo calificado
    startup: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'StartUp', // Referencia al modelo StartUp (asumo que se llama así)
        required: true,
    },
    // El ID del usuario que emite la calificación
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User', // Referencia al modelo User (asumo que se llama así)
        required: true,
    },
    // El valor de la calificación (1 a 10)
    value: {
        type: Number,
        required: true,
        min: 1, // Mínimo de 1
        max: 10, // Máximo de 10
    },
}, {
    timestamps: true // Para tener registro de cuándo se creó o actualizó la calificación
});

// CLAVE: Asegura que la combinación de startup + user sea única.
// Esto evita que un usuario envíe múltiples calificaciones, forzando una actualización.
ratingSchema.index({ startup: 1, user: 1 }, { unique: true });

const Rating = mongoose.model('Rating', ratingSchema);

export default Rating;