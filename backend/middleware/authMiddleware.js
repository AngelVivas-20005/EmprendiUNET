import jwt from 'jsonwebtoken';
import User from '../models/user.js';
import StartUp from '../models/startUp.js';
import Post from '../models/post.js'; // Importa el modelo Post
import Comment from '../models/comment.js'; // Importa el modelo Comment
import fs from 'fs'; // Para eliminar archivos en caso de error

// --- Configuración de Multer DENTRO de este archivo ---
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        // Asegúrate de que esta carpeta 'uploads/' exista en la raíz de tu proyecto backend
        cb(null, 'uploads/'); 
    },
    filename: (req, file, cb) => {
        cb(null, `${file.fieldname}-${Date.now()}${path.extname(file.originalname)}`);
    }
});

const upload = multer({ 
    storage: storage,
    limits: { fileSize: 1024 * 1024 * 5 }, // Límite de 5MB
    fileFilter: (req, file, cb) => {
        const filetypes = /jpeg|jpg|png|gif/;
        const mimetype = filetypes.test(file.mimetype);
        const extname = filetypes.test(path.extname(file.originalname).toLowerCase());

        if (mimetype && extname) {
            return cb(null, true);
        }
        cb('Error: Solo se permiten imágenes de tipo ' + filetypes);
    }
});
// --- FIN Configuración de Multer ---

// Middleware de protección JWT
const protect = async (req, res, next) => {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        try {
            token = req.headers.authorization.split(' ')[1];
            const decoded = jwt.verify(token, process.env.JWT_SECRET || '30890743Av.');
            req.user = await User.findById(decoded.id).select('-password');
            next();
        } catch (error) {
            console.error('Error en el token:', error.message);
            res.status(401).json({ message: 'No autorizado, token fallido' });
        }
    }

    if (!token) {
        res.status(401).json({ message: 'No autorizado, no hay token' });
    }
};

// Middleware para autorizar al dueño de un emprendimiento
const authorizeStartupOwner = async (req, res, next) => {
    try {
        const startupId = req.body.bussiness; // ID del emprendimiento del body

        if (!startupId) {
            // Si hay un archivo subido, lo eliminamos antes de enviar el error
            if (req.file) {
                fs.unlinkSync(req.file.path);
            }
            return res.status(400).json({ message: 'ID de emprendimiento no proporcionado para la autorización.' });
        }

        const startup = await StartUp.findById(startupId);

        if (!startup) {
            // Si hay un archivo subido, lo eliminamos antes de enviar el error
            if (req.file) {
                fs.unlinkSync(req.file.path);
            }
            return res.status(404).json({ message: 'Emprendimiento no encontrado.' });
        }

        // Convertir a string para comparar IDs de Mongoose
        if (startup.owner.toString() !== req.user._id.toString()) {
            // Si hay un archivo subido, lo eliminamos antes de enviar el error
            if (req.file) {
                fs.unlinkSync(req.file.path);
            }
            return res.status(403).json({ message: 'No autorizado. No eres el dueño de este emprendimiento.' });
        }

        next(); // Si todo es correcto, pasa al siguiente middleware/controlador
    } catch (error) {
        console.error('Error en authorizeStartupOwner:', error);
        // En caso de cualquier otro error, eliminar el archivo si existe
        if (req.file) {
            fs.unlinkSync(req.file.path);
        }
        res.status(500).json({ message: 'Error del servidor al verificar la propiedad del emprendimiento.' });
    }
};

// --- Función para añadir un comentario (ahora en este mismo archivo) ---
const addCommentToPost = async (req, res) => {
    try {
        const { postId } = req.params;
        const { commentText } = req.body;
        const userId = req.user.id;

        // Validar si al menos el texto o la imagen existen
        if (!commentText && !req.file) {
            // Si no hay texto ni imagen, y hay un archivo (aunque no debería haberlo), lo eliminamos
            if (req.file) {
                fs.unlinkSync(req.file.path);
            }
            return res.status(400).json({ message: 'El comentario debe tener texto o una imagen.' });
        }

        const newComment = new Comment({
            author: userId,
            commentText: commentText,
            imageURL: req.file ? `/uploads/${req.file.filename}` : undefined // Ruta de la imagen si se subió
        });

        const createdComment = await newComment.save(); // Guarda el comentario en su colección

        // Actualiza el post para agregar la referencia al nuevo comentario
        const post = await Post.findByIdAndUpdate(
            postId,
            { $push: { comments: createdComment._id } },
            { new: true } // Devuelve el post actualizado
        )
        .populate('author', 'name profilePicture') // Popula el autor del post
        .populate('bussiness', 'name') // Popula el emprendimiento del post
        .populate({ // Popula los comentarios y, dentro de ellos, sus autores
            path: 'comments',
            populate: {
                path: 'author',
                select: 'name profilePicture' // Campos a seleccionar del autor del comentario
            }
        });

        if (!post) {
            // Si el post no se encuentra después de crear el comentario,
            // eliminamos el comentario y la imagen para evitar inconsistencias
            await Comment.findByIdAndDelete(createdComment._id);
            if (req.file) {
                fs.unlinkSync(req.file.path);
            }
            return res.status(404).json({ message: 'Publicación no encontrada.' });
        }

        res.status(201).json(post); // Devuelve el post actualizado con el nuevo comentario
    } catch (error) {
        console.error('Error al añadir comentario:', error);
        // En caso de cualquier error durante el proceso del comentario, si hay un archivo subido, elimínalo
        if (req.file) {
            fs.unlinkSync(req.file.path);
        }
        res.status(500).json({ message: 'Error interno del servidor.' });
    }
};

// --- Exporta todo lo necesario ---
export { 
    protect, 
    authorizeStartupOwner, 
    upload, // Exporta el middleware de Multer para usarlo en tus rutas
    addCommentToPost // Exporta la función del "controlador"
};