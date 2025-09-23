import mongoose from 'mongoose';

const postSchema = new mongoose.Schema({
    author: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'User'
    },
    bussiness: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'StartUp'
    },
    name: {
        type: String,
        required: true
    },
    about: {
        type: String,
        required: true
    },
    imageURL: {
        type: String,
        required: true
    },
    createdAt: {
        type: Date,
        default: Date.now,
    }
});

const Post = mongoose.model('Post', postSchema);
export default Post;