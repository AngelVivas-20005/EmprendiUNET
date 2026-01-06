import mongoose from 'mongoose';

const startUpSchema = new mongoose.Schema({
    owner: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'User'
    },
    name: {
        type: String,
        required: true,
        unique: true
    },
    profilePicture: {
        type: String,
        default: '/uploads/default-startup-profile.png'
    },
    group: [{
        type: String,
        required: true
    }],
    whatsapp: {
        type: String,
    },  
    status: {
        type: String,
    }, 
    about: {
        type: String,
        required: true
    },
    location: {
        type: String,
        required: true
    },
    createAt: {
        type: Date,
        default: Date.now,
    }
});

const StartUp = mongoose.model('StartUp', startUpSchema);
export default StartUp;