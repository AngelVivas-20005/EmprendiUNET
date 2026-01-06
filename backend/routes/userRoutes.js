// routes/userRoutes.js
import express from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import { protect } from '../middleware/authMiddleware.js';
import User from '../models/user.js';
import StartUp from '../models/startUp.js';
import Follow from '../models/follow.js';

const router = express.Router();

const validMajors = [
    'Ingeniería Industrial',
    'Ingenieria Mecánica',
    'Ingenieria Agronómica',
    'Ingeniería en Producción Animal',
    'Ingenieria Agroindustrial',
    'Ingenieria Electrónica',
    'Ingeniería en Informatica',
    'Ingenieria Ambiental',
    'Licenciatura en Arquitectura',
    'Ingenieria Civil',
    'Licenciatura en Música',
    'Licenciatura en Psicología',
    'TSU en Entrenamiento Deportivo',
    'Otro'
];

// Configuración de multer (se define aquí porque solo las rutas de usuario la usan directamente para profilePicture)
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/'); // La carpeta donde se guardarán las imágenes
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    },
});
const upload = multer({ storage: storage });

// Rutas de Usuario
router.get('/search', protect, async (req, res) => {
    try {
        const searchQuery = req.query.query;
        if (!searchQuery) {
            return res.status(400).json({ message: 'Se requiere un término de búsqueda.' });
        }
        const searchRegex = new RegExp(searchQuery, 'i');
        const foundUsers = await User.find({
            $or: [
                { name: { $regex: searchRegex } },
                { email: { $regex: searchRegex } },
                { majoringIn: { $regex: searchRegex } },
            ]
        }).select('name email majoringIn profilePicture');
        const foundStartups = await StartUp.find({
            $or: [
                { name: { $regex: searchRegex } },
                { group: { $regex: searchRegex } },
                { about: { $regex: searchRegex } },
                { location: { $regex: searchRegex } },
            ]
        }).select('name group about location profilePicture');
        const combinedResults = [
            ...foundUsers.map(user => ({ ...user.toObject(), type: 'User' })),
            ...foundStartups.map(startup => ({ ...startup.toObject(), type: 'Startup' }))
        ];
        res.status(200).json({ results: combinedResults });
    } catch (error) {
        console.error('Error en el backend al realizar la búsqueda:', error.message);
        res.status(500).json({ message: 'Error en el servidor al realizar la búsqueda.' });
    }
});

router.get('/profile/:userId', protect, async (req, res) => {
    try {
        const userId = req.params.userId;
        const currentUserId = req.user.id;
        const user = await User.findById(userId);
        const userStartUps = await StartUp.find({ owner: userId });
        const Post = (await import('../models/post.js')).default;
        const userPosts = await Post.find({ author: userId }).populate('bussiness', 'name').sort({ createdAt: -1 });
        const following = await Follow.find({ follower: currentUserId });
        const followersCount = await Follow.countDocuments({ following: userId });
        const followingCount = await Follow.countDocuments({ follower: userId });

        if (!user) {
            return res.status(404).json({ message: 'Usuario no encontrado.' });
        }
        let isFollowing = false;
        if (userId !== currentUserId) {
            const follow = await Follow.findOne({ follower: currentUserId, following: userId });
            isFollowing = !!follow;
        }
        res.status(200).json({
            user: user,
            startup: userStartUps,
            post: userPosts,
            isFollowing,
            followingList: following,
            followersCount: followersCount,
            followingCount: followingCount
        });
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Error en el servidor.' });
    }
});

router.get('/:userId/followers', protect, async (req, res) => {
    try {
        const userId = req.params.userId;

        // Buscamos quienes siguen a este 'userId' y filtramos por 'User'
        const followRelations = await Follow.find({ following: userId, followingType: 'User' })
            .populate('follower', 'name email profilePicture majoringIn');

        // Modificación CLAVE: Mapear y añadir el campo 'type'
        const followers = followRelations
            .map(rel => {
                // Si el follower existe (no es nulo/eliminado)
                if (rel.follower) {
                    // Creamos una copia del objeto y le añadimos la propiedad 'type'
                    return { 
                        ...rel.follower.toObject(), 
                        type: 'User' // Asignamos 'User' ya que es un seguidor (follower)
                    };
                }
                return null;
            })
            .filter(user => user !== null); // Filtramos los nulos

        res.status(200).json(followers);
    } catch (error) {
        console.error('Error al obtener la lista de seguidores:', error);
        res.status(500).json({ message: 'Error del servidor al obtener seguidores.' });
    }
});


router.get('/:userId/following', protect, async (req, res) => {
    try {
        const userId = req.params.userId;

        // 1. Obtener todas las relaciones (Follows)
        const followRelations = await Follow.find({ follower: userId });

        // 2. Buscar datos de User o StartUp en paralelo
        const followingPromises = followRelations.map(async (rel) => {
            let followedItem = null;

            // Lógica Polimórfica: buscar según el tipo y usar el ID en 'rel.following'
            if (rel.followingType === 'User') {
                followedItem = await User.findById(rel.following, 'name email profilePicture majoringIn');
            } else if (rel.followingType === 'StartUp') {
                followedItem = await StartUp.findById(rel.following, 'name group location profilePicture');
            }

            // 3. Devolver el objeto formateado y filtrar nulos
            if (followedItem) {
                // Adjuntamos el 'type' para que el frontend sepa a dónde enlazar
                return { ...followedItem.toObject(), type: rel.followingType, _id: followedItem._id };
            }
            return null; // Elemento eliminado/roto
        });

        // 4. Esperar y filtrar los elementos nulos
        const following = (await Promise.all(followingPromises))
            .filter(item => item !== null);

        res.status(200).json(following);

    } catch (error) {
        console.error('Error al obtener la lista de seguidos:', error);
        res.status(500).json({ message: 'Error del servidor al obtener seguidos.' });
    }
});

router.patch('/profile/:userId', protect, upload.single('profilePicture'), async (req, res) => {

    try {
        const userId = req.params.userId;
        const { about } = req.body;
        if (req.user.id !== userId) {
            return res.status(403).json({ message: 'No tienes permiso para editar este perfil.' });
        }
        const updateData = {};
        if (about !== undefined) {
            updateData.about = about;
        }
        if (req.file) {
            updateData.profilePicture = `/uploads/${req.file.filename}`;
        }
        const updatedUser = await User.findByIdAndUpdate(userId, updateData, { new: true, runValidators: true });
        if (!updatedUser) {
            return res.status(404).json({ message: 'Usuario no encontrado.' });
        }
        res.status(200).json({ user: updatedUser });
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Error en el servidor.' });
    }
});

router.patch('/:userId', protect, upload.single('profilePicture'), async (req, res) => {
    const { userId } = req.params;
    const currentUserId = req.user.id;

    if (userId.toString() !== currentUserId.toString()) {
        return res.status(403).json({ message: 'No estás autorizado para editar este perfil.' });
    }

    try {
        const { name, majoringIn, about } = req.body;
        const updateFields = {};

        if (name !== undefined) {
            const trimmedName = name.trim();
            if (trimmedName.length < 2) {
                return res.status(400).json({ message: "El nombre debe tener al menos 2 caracteres." });
            }
            updateFields.name = trimmedName;
        }

        if (majoringIn !== undefined) {
            const trimmedMajoringIn = majoringIn.trim();
            if (trimmedMajoringIn && !validMajors.includes(trimmedMajoringIn)) {
                return res.status(400).json({ message: "La especialidad seleccionada no es válida." });
            }
            updateFields.majoringIn = trimmedMajoringIn;
        }

        if (about !== undefined) {
            if (about.length > 500) {
                return res.status(400).json({ message: "La biografía no puede exceder los 500 caracteres." });
            }
            updateFields.about = about;
        }

        if (req.file) {
            updateFields.profilePicture = `/uploads/${req.file.filename}`;
        }

        if (Object.keys(updateFields).length === 0) {
            return res.status(400).json({ message: 'No se detectaron cambios válidos para actualizar.' });
        }

        const updatedUser = await User.findByIdAndUpdate(userId, updateFields, { new: true, runValidators: true }).select('-password');

        if (!updatedUser) {
            return res.status(404).json({ message: 'Usuario no encontrado.' });
        }

        res.status(200).json({
            message: 'Perfil actualizado exitosamente',
            user: updatedUser
        });

    } catch (error) {
        console.error('Error al actualizar el perfil de usuario:', error);

        if (error.name === 'ValidationError') {
            const message = Object.values(error.errors).map(val => val.message).join(', ');
            return res.status(400).json({ message: message });
        }

        res.status(500).json({ message: 'Error del servidor al actualizar el perfil.' });
    }
});

router.post('/register', async (req, res) => {
    console.log("QUEEEEEEEEE")
    try {
        const { name, email, password, about, profilePicture, majoringIn } = req.body;
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);
        const newUser = new User({ name, email, password: hashedPassword, about, profilePicture, majoringIn });
        await newUser.save();
        res.status(201).json(newUser);
    } catch (err) {
        console.error(err.message);
        res.status(400).json({ message: err.message });
    }
});

router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(400).json({ message: 'Credenciales inválidas.' });
        }
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: 'Credenciales inválidas.' });
        }
        const token = jwt.sign(
            { id: user._id, email: user.email },
            process.env.JWT_SECRET || '30890743Av.'
        );
        res.status(200).json({ message: 'Login exitoso', token, userId: user._id, imgProfile: user.profilePicture });
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Error en el servidor.' });
    }
});

router.post('/follow', protect, async (req, res) => {
    try {

        const { following, followingType } = req.body;
        const followerId = req.user._id;

        if (!following || !followingType) {
            return res.status(400).json({ message: 'Faltan campos (following o followingType).' });
        }
        const allowedTypes = ['User', 'StartUp'];
        if (!allowedTypes.includes(followingType)) {
            return res.status(400).json({ message: `Tipo de seguimiento no válido: ${followingType}` });
        }

        if (followingType === 'User' && followerId.toString() === following) {
            return res.status(400).json({ message: 'No puedes seguirte a ti mismo.' });
        }

        const existingFollow = await Follow.findOne({
            follower: followerId,
            following: following,
            followingType: followingType,
        });

        if (existingFollow) {
            return res.status(409).json({ message: `${followingType} ya seguido.` });
        }

        let followedExists;
        if (followingType === 'User') {
            followedExists = await User.findById(following);
        } else {
            followedExists = await StartUp.findById(following);
        }

        if (!followedExists) {
            return res.status(404).json({ message: `${followingType} no encontrado.` });
        }

        const newFollow = new Follow({
            follower: followerId,
            following: following,
            followingType: followingType,
        });

        await newFollow.save();

        res.status(201).json({ message: `${followingType} seguido exitosamente.`, follow: newFollow });

    } catch (error) {
        console.error('Error al registrar seguimiento:', error);
        res.status(500).json({ message: 'Error del servidor al registrar seguimiento.' });
    }
});

router.post('/unfollow', protect, async (req, res) => {
    try {

        const { following, followingType } = req.body;
        const followerId = req.user._id;

        const result = await Follow.deleteOne({
            follower: followerId,
            following: following, // Criterio de borrado
            followingType: followingType,
        });

        if (result.deletedCount === 0) {
            return res.status(404).json({ message: 'Relación de seguimiento no encontrada.' });
        }

        res.status(200).json({ message: 'Elemento dejado de seguir exitosamente.' });
    } catch (error) {
        console.error('Error al dejar de seguir:', error);
        res.status(500).json({ message: 'Error del servidor al dejar de seguir.' });
    }
});

export default router;
