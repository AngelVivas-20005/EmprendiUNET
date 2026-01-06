// routes/postRoutes.js
import express from 'express';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import { protect } from '../middleware/authMiddleware.js';
import Post from '../models/post.js';
import StartUp from '../models/startUp.js';
import Follow from '../models/follow.js';
import Comment from '../models/comment.js';

const router = express.Router();

// Configuración de multer (se define aquí porque las rutas de posts la usan)
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/');
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    },
});

const upload = multer({ storage: storage });

// Rutas de Posts
router.get('/startup/:startupId', async (req, res) => {
    try {
        const posts = await Post.find({ bussiness: req.params.startupId })
            .populate('author', 'name profilePicture')
            .sort({ createdAt: -1 });
        res.status(200).json(posts);
    } catch (err) {
        console.error('Error al obtener posts:', err.message);
        res.status(500).json({ message: 'Error en el servidor.' });
    }
});

// userRoutes.js
router.get('/feed', protect, async (req, res) => {
    try {
        const currentUserId = req.user.id;
        
        // 1. Obtener TODOS los IDs de perfiles seguidos (Usuarios y Emprendimientos)
        const followedEntities = await Follow.find({ follower: currentUserId }).select('following');
        const followedIds = followedEntities.map(follow => follow.following);
        const followedUserIds = followedIds; 
        const followedStartUpIds = followedIds; 

        const feedPosts = await Post.find({
            $or: [
                // **[Lógica Original]** Posts publicados por los usuarios seguidos (author)
                { author: { $in: followedUserIds } },
                
                // **[Lógica MODIFICADA]** Posts asociados a los emprendimientos seguidos (bussiness)
                // Usamos directamente 'followedStartUpIds' (que es 'followedIds')
                // De esta forma, si el ID es de un emprendimiento, el post aparecerá.
                { bussiness: { $in: followedStartUpIds } }
            ]
        })
            .populate('author', 'name profilePicture')
            .populate('bussiness', 'name')
            .sort({ createdAt: -1 });

        res.status(200).json(feedPosts);
    } catch (error) {
        console.error('Error al obtener los posts del feed:', error);
        res.status(500).json({ message: 'Error del servidor al obtener el feed.' });
    }
});

router.get('/:postId', protect, async (req, res) => {
    try {
        const { postId } = req.params;
        const post = await Post.findById(postId)
            .populate('author', 'name profilePicture')
            .populate('bussiness', 'name')
            .populate({
                path: 'comments',
                populate: {
                    path: 'author',
                    select: 'name profilePicture'
                }
            });
        if (!post) {
            return res.status(404).json({ message: 'Publicación no encontrada.' });
        }
        res.status(200).json(post);
    } catch (error) {
        console.error('Error al obtener el post por ID:', error);
        res.status(500).json({ message: 'Error interno del servidor al obtener la publicación.' });
    }
});

router.post('/', protect, upload.single('image'), async (req, res) => {
    const { bussiness, name, about, type } = req.body;
    const author = req.user.id;
    if (!name || !about) {
        return res.status(400).json({ message: 'El título y la descripción del post son obligatorios.' });
    }
    try {
        if (bussiness) {
            const startup = await StartUp.findById(bussiness);
            if (!startup || startup.owner.toString() !== author.toString()) {
                if (req.file) {
                    fs.unlinkSync(req.file.path);
                }
                return res.status(403).json({ message: 'No tienes permiso para crear posts para este emprendimiento.' });
            }
        }
        const newPost = await Post.create({
            author,
            bussiness: bussiness || null,
            name,
            about,
            imageURL: req.file ? `/uploads/${req.file.filename}` : undefined,
            typeOf: type
        });
        res.status(201).json({ message: 'Post creado exitosamente', post: newPost });
    } catch (err) {
        console.error('Error al crear el post:', err.message);
        if (req.file) {
            fs.unlinkSync(req.file.path);
        }
        res.status(500).json({ message: 'Error en el servidor.' });
    }
});


router.post('/:postId/comment', protect, upload.single('image'), async (req, res) => {
    try {
        const { postId } = req.params;
        const { commentText } = req.body;
        const userId = req.user.id;
        if (!commentText && !req.file) {
            if (req.file) { fs.unlinkSync(req.file.path); }
            return res.status(400).json({ message: 'El comentario debe tener texto o una imagen.' });
        }
        const newComment = new Comment({
            author: userId,
            commentText: commentText,
            imageURL: req.file ? `/uploads/${req.file.filename}` : undefined
        });
        const createdComment = await newComment.save();
        const post = await Post.findByIdAndUpdate(
            postId,
            { $push: { comments: createdComment._id } },
            { new: true }
        )
            .populate('author', 'name profilePicture')
            .populate('bussiness', 'name')
            .populate({
                path: 'comments',
                populate: {
                    path: 'author',
                    select: 'name profilePicture'
                }
            });
        if (!post) {
            await Comment.findByIdAndDelete(createdComment._id);
            if (req.file) { fs.unlinkSync(req.file.path); }
            return res.status(404).json({ message: 'Publicación no encontrada.' });
        }
        res.status(201).json(post);
    } catch (error) {
        console.error('Error al añadir comentario:', error);
        if (req.file) { fs.unlinkSync(req.file.path); }
        res.status(500).json({ message: 'Error interno del servidor.' });
    }
});

// Rutas para "Me gusta"
router.post('/:postId/like', protect, async (req, res) => {
    try {
        const { postId } = req.params;
        const userId = req.user.id;

        const post = await Post.findById(postId);
        if (!post) {
            return res.status(404).json({ message: 'Publicación no encontrada.' });
        }

        const userLiked = post.likes.includes(userId);
        if (userLiked) {
            // El usuario ya le dio like, lo remueve (unlike)
            post.likes.pull(userId);
        } else {
            // El usuario no le ha dado like, lo añade
            post.likes.push(userId);
        }

        await post.save();
        res.status(200).json({ likes: post.likes.length, userLiked: !userLiked });
    } catch (error) {
        console.error('Error al gestionar el like:', error);
        res.status(500).json({ message: 'Error del servidor al gestionar el like.' });
    }
});


export default router;
