// middleware/authMiddleware.js
import jwt from 'jsonwebtoken';
import User from '../models/user.js';
import StartUp from '../models/startUp.js';
import fs from 'fs'; // Asegúrate de importar fs aquí también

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

const authorizeStartupOwner = async (req, res, next) => {
  try {
    const startupId = req.body.bussiness; // Aquí está el cambio: leer 'bussiness'

    if (!startupId) {
      // No es necesario eliminar el archivo aquí porque ya lo hace el catch de la ruta principal si es un error POST.
      // Pero es una buena práctica para errores específicos de este middleware.
      if (req.file) {
        fs.unlinkSync(req.file.path);
      }
      return res.status(400).json({ message: 'ID de emprendimiento no proporcionado para la autorización.' });
    }

    const startup = await StartUp.findById(startupId);

    if (!startup) {
      if (req.file) {
        fs.unlinkSync(req.file.path);
      }
      return res.status(404).json({ message: 'Emprendimiento no encontrado.' });
    }

    if (startup.owner.toString() !== req.user._id.toString()) {
      if (req.file) {
        fs.unlinkSync(req.file.path);
      }
      return res.status(403).json({ message: 'No autorizado. No eres el dueño de este emprendimiento.' });
    }

    next();
  } catch (error) {
    console.error('Error en authorizeStartupOwner:', error);
    if (req.file) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ message: 'Error del servidor al verificar la propiedad del emprendimiento.' });
  }
};

export { protect, authorizeStartupOwner };