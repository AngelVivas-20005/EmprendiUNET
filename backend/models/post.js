import mongoose from 'mongoose';

const postSchema = new mongoose.Schema({
    author: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'User'
    },
    bussiness: {
        type: mongoose.Schema.Types.ObjectId,
        required: false,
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
    },
    typeOf: {
        type: String,
        required: true
    },
    createdAt: {
        type: Date,
        default: Date.now,
    },
    likes: [{ // Array de IDs de usuario que han dado "like"
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    comments: [{ 
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Comment' 
    }]
});

const Post = mongoose.model('Post', postSchema);
export default Post;