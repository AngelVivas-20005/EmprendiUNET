import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import StartUp from '../models/startUp.js';
import Follow from '../models/follow.js';
import Rating from '../models/rating.js';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const router = express.Router();

// Configuración de multer (se define aquí porque las rutas de stratUps la usan)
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

// Rutas de Emprendimientos
// Ruta para obtener un emprendimiento por ID

router.get('/:startupId', protect, async (req, res) => {
    try {
        const startupId = req.params.startupId;
        const currentUserId = req.user.id;

        const allRatings = await Rating.find({ startup: startupId });
        
        let averageRating = 0;
        let totalRatings = allRatings.length;

        if (totalRatings > 0) {
            const sumOfRatings = allRatings.reduce((sum, rating) => sum + rating.value, 0);
            const rawAverage = sumOfRatings / totalRatings;
            averageRating = (rawAverage / 10) * 100;
        }

        // Obtener la calificación del usuario actual
        const userRating = allRatings.find(r => r.user.toString() === currentUserId.toString());
        const userRatingValue = userRating ? userRating.value : null;

        const startup = await StartUp.findById(startupId).populate('owner', 'name profilePicture');
        if (!startup) {
            return res.status(404).json({ message: 'Emprendimiento no encontrado.' });
        }
        
        let isFollowing = false;
        if (startup.owner.toString() !== currentUserId) {
            const follow = await Follow.findOne({ follower: currentUserId, following: startupId });
            isFollowing = !!follow;
        }

        console.log(userRating + " 2  " + totalRatings + "  3 " + averageRating);
        console.log(isFollowing);

        res.status(200).json({
            ...startup.toObject(),
            isFollowing: isFollowing,
            averageRating: parseFloat(averageRating.toFixed(1)), // Promedio general (0-100%)
            userRating: userRatingValue,                       // Calificación del usuario actual (1-10)
            totalRatings: totalRatings
        });
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Error en el servidor al obtener el emprendimiento.' });
    }
});


// Ruta para obtener todos los posts de un emprendimiento
router.get('/posts/:startupId', protect, async (req, res) => {
    try {
        const { startupId } = req.params;
        res.status(501).json({ message: 'Ruta no implementada directamente en startupRoutes. Usar postRoutes.' });
    } catch (err) {
        console.error('Error al obtener posts:', err.message);
        res.status(500).json({ message: 'Error en el servidor al obtener los posts.' });
    }
});

router.patch('/:startupId', protect, upload.single('profilePicture'), async (req, res) => {
    try {
        const { startupId } = req.params;
        const { name, group, about, location, whatsapp, status } = req.body;
        const userId = req.user.id;
        const startup = await StartUp.findById(startupId);

        if (!startup) {
            if (req.file) { fs.unlinkSync(req.file.path); }
            return res.status(404).json({ message: 'Emprendimiento no encontrado.' });
        }
        if (startup.owner.toString() !== userId) {
            // Si multer subió un archivo, lo borramos ya que el usuario no tiene permiso
            if (req.file) { fs.unlinkSync(req.file.path); }
            return res.status(403).json({ message: 'No tienes permiso para editar este emprendimiento.' });
        }
        startup.name = name || startup.name;
        startup.whatsapp = whatsapp || startup.whatsapp;
        startup.status = status || startup.status;
        if (group) { startup.group = group; }
        startup.about = about || startup.about;
        startup.location = location || startup.location;

        // 2. Manejo de la imagen de perfil (si se subió una nueva)
        if (req.file) {
            const newProfilePicturePath = `/uploads/${req.file.filename}`;
            
            // Eliminar la imagen anterior si existe y no es la por defecto
            if (startup.profilePicture && startup.profilePicture !== '/uploads/default-startup.png') {
                try {
                    const oldImagePath = path.join(__dirname, '..', startup.profilePicture);
                    if (fs.existsSync(oldImagePath)) {
                        fs.unlinkSync(oldImagePath);
                        console.log(`Imagen antigua eliminada: ${oldImagePath}`);
                    }
                } catch (error) {
                    console.error('Error al intentar eliminar la imagen de perfil antigua:', error);
                    // Continuar a pesar del error de eliminación del archivo
                }
            }
            
            // Actualizar la ruta de la imagen en el modelo
            startup.profilePicture = newProfilePicturePath;
        }

        const updatedStartup = await startup.save();
        const populatedStartup = await StartUp.findById(updatedStartup._id).populate('owner', 'name profilePicture');
        res.status(200).json(populatedStartup);

    } catch (err) {
        console.error('Error al actualizar emprendimiento:', err.message);
        if (req.file) { fs.unlinkSync(req.file.path); }
        res.status(500).json({ message: 'Error del servidor al actualizar el emprendimiento.' });
    }
});

router.post('/', protect, upload.single('profilePicture'), async (req, res) => {
    try {
        const { name, group, about, location, whatsapp, status } = req.body;
        const ownerId = req.user.id;
        let profilePicturePath = '/uploads/default-startup.png';
        if (req.file) { profilePicturePath = `/uploads/${req.file.filename}`; }

        const newStartup = new StartUp({
            name,
            group,
            about,
            location,
            whatsapp,
            status,
            owner: ownerId,
            profilePicture: profilePicturePath,
        });

        const createdStartup = await newStartup.save();
        res.status(201).json(createdStartup);

    } catch (err) {
        console.error('Error al crear emprendimiento:', err.message);
        // Si hay un error y se subió un archivo, eliminarlo para limpiar
        if (req.file) {
            fs.unlinkSync(req.file.path);
        }
        // Manejo de errores específicos
        if (err.code === 11000) { // Error de duplicidad (ej. nombre único)
            return res.status(400).json({ message: 'Ya existe un emprendimiento con este nombre.' });
        }
        res.status(500).json({ message: 'Error del servidor al crear el emprendimiento.' });
    }
});


router.post('/:startupId/follow', protect, async (req, res) => {
    try {
        const startupIdToFollow = req.params.startupId;
        const currentUserId = req.user.id;

        const startup = await StartUp.findById(startupIdToFollow);
        if (!startup) {
            return res.status(404).json({ message: 'Emprendimiento no encontrado.' });
        }
        
        const existingFollow = await Follow.findOne({
            follower: currentUserId,
            following: startupIdToFollow,
            followingType: 'StartUp',
        });

        if (existingFollow) {
            return res.status(400).json({ message: 'Ya sigues a este emprendimiento.' });
        }

        const newFollow = new Follow({ 
            follower: currentUserId, 
            following: startupIdToFollow, 
            followingType: 'StartUp',
        });
        await newFollow.save();
        
        res.status(201).json({ message: 'Emprendimiento seguido exitosamente.' });
    } catch (error) {
        console.error('Error al seguir emprendimiento:', error);
        res.status(500).json({ message: 'Error del servidor al seguir emprendimiento.' });
    }
});

// Ruta para eliminar un emprendimiento
router.delete('/:startupId', protect, async (req, res) => {
    try {
        const { startupId } = req.params;
        const userId = req.user.id;
        const startup = await StartUp.findById(startupId);

        if (!startup) {
            return res.status(404).json({ message: 'Emprendimiento no encontrado.' });
        }
        if (startup.owner.toString() !== userId) {
            return res.status(403).json({ message: 'No tienes permiso para eliminar este emprendimiento.' });
        }

        if (startup.profilePicture && startup.profilePicture !== '/uploads/default-startup.png') {
            try {
                const imagePath = path.join(__dirname, '..', startup.profilePicture);
                if (fs.existsSync(imagePath)) {
                    fs.unlinkSync(imagePath);
                }
            } catch (error) {
                console.error('Error al intentar eliminar la imagen del emprendimiento:', error);
            }
        }
        await StartUp.findByIdAndDelete(startupId);

        res.status(200).json({ message: 'Emprendimiento eliminado exitosamente.' });
    } catch (err) {
        console.error('Error al eliminar emprendimiento:', err.message);
        res.status(500).json({ message: 'Error del servidor al eliminar el emprendimiento.' });
    }
});

router.delete('/:startupId/follow', protect, async (req, res) => {
    try {
        const startupIdToUnfollow = req.params.startupId;
        const currentUserId = req.user.id;

        // 1. Eliminar la relación de seguimiento
        const result = await Follow.deleteOne({
            follower: currentUserId,
            following: startupIdToUnfollow,
            followingType: 'StartUp', // <-- CLAVE: Asegura que borramos la relación correcta
        });

        if (result.deletedCount === 0) {
            return res.status(404).json({ message: 'Relación de seguimiento no encontrada.' });
        }

        res.status(200).json({ message: 'Has dejado de seguir a este emprendimiento.' });
    } catch (error) {
        console.error('Error al dejar de seguir emprendimiento:', error);
        res.status(500).json({ message: 'Error del servidor al dejar de seguir emprendimiento.' });
    }
});


// **[NUEVA RUTA]** - Dejar de Seguir un Emprendimiento
router.delete('/:startupId/follow', protect, async (req, res) => {
    try {
        const startupIdToUnfollow = req.params.startupId;
        const currentUserId = req.user.id;

        const result = await Follow.findOneAndDelete({
            follower: currentUserId,
            following: startupIdToUnfollow,
        });

        if (!result) {
            return res.status(404).json({ message: 'No sigues a este emprendimiento.' });
        }

        res.status(200).json({ message: 'Emprendimiento dejado de seguir exitosamente.' });
    } catch (error) {
        console.error('Error al dejar de seguir emprendimiento:', error);
        res.status(500).json({ message: 'Error del servidor al dejar de seguir emprendimiento.' });
    }
});

router.post('/:startupId/rate', protect, async (req, res) => {
    try {
        const startupId = req.params.startupId;
        const userId = req.user.id; 
        const { ratingValue } = req.body; 

        if (!ratingValue || ratingValue < 1 || ratingValue > 10) {
            return res.status(400).json({ message: 'La calificación debe ser un número entre 1 y 10.' });
        }

        // Usa findOneAndUpdate con upsert: true para crearla o actualizarla
        const rating = await Rating.findOneAndUpdate(
            { startup: startupId, user: userId }, 
            { value: ratingValue },              
            { upsert: true, new: true, setDefaultsOnInsert: true }
        );

        res.status(200).json({ message: 'Calificación registrada con éxito.', rating });

    } catch (error) {
        console.error('Error al registrar calificación:', error);
        res.status(500).json({ message: 'Error del servidor al registrar la calificación.' });
    }
});

export default router;