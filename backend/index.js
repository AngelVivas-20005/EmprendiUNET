//Imports que ayudan a tener todos los funcionamientos del programa
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

//Modelos a usar en la DataBase
import User from './models/user.js';
import StartUp from './models/startUp.js';
import Post from './models/post.js';
import Follow from './models/follow.js';

//Middleware para el manejo correcto de la informacion
import { protect, authorizeStartupOwner } from './middleware/authMiddleware.js';

//Conexion a la base de datos
mongoose.connect('mongodb://127.0.0.1:27017/EmprendiUNET')
  .then(() => console.log('Conectado a la base de datos de MongoDB'))
  .catch(err => console.error('Error de conexión a la base de datos:', err));

//Configuracion necesaria
const app = express();
const PORT = 3000;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

//Configuracion inicial
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use(cors());

//Para el manejo y guardado de imagenes
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/'); // La carpeta donde se guardarán las imágenes
  },
  filename: (req, file, cb) => {
    // Renombrar el archivo para evitar conflictos
    cb(null, Date.now() + path.extname(file.originalname));
  },
});

//la variable que se encarga de guardar la imagen como tal
const upload = multer({ storage: storage });


//de aqui para abajo es el backend real del programa (req es lo que llega y res es lo que manda ademas de los try..catch ser para los manejos de errores)

//Cuando se llame este metodo (POST) con esa direccion guarda a la persona en la base de datos
app.post('/api/users/register', async (req, res) => {

  try {

    //Guarda las variables que envia el front
    const { name, email, password, about, profilePicture, majoringIn } = req.body;

    //Generador de basura o sal para la contraseña
    const salt = await bcrypt.genSalt(10);

    //Combina la contraseña con la basura (o la sal) para que este encriptada
    const hashedPassword = await bcrypt.hash(password, salt);

    //Crea una variable de tipo User para guardarla en la bdd
    const newUser = new User({
      name,
      email,
      password: hashedPassword, //Guarda la contraseña encriptada
      about,
      profilePicture,
      majoringIn
    });

    //Guarda el usuario en la database
    await newUser.save();

    //Eniva un Json con el nuevo usuario (Para verificar en debug si lo esta creando DEBUG FUNCTION)
    res.status(201).json(newUser);

  } catch (err) {
    //Si no puede registrarlo (Mala contraseña, ya una cuenta ocupa ese correo o algun otro error)
    console.error(err.message);
    res.status(400).json({ message: err.message });
  }
});

//Cuando se llame este metodo (POST) con esa direccion verifica si existe un usuario para iniciar y guardar la sesion
app.post('/api/users/login', async (req, res) => {

  try {

    //Guarda las variables que envia el front
    const { email, password } = req.body;

    //LLamado a ver si existe un usuario con ese email en la base de datos
    const user = await User.findOne({ email });

    //Si no existe envia un mensaje y se mantiene en la pagina
    if (!user) {
      return res.status(400).json({ message: 'Credenciales inválidas.' });
    }

    //Si si existe compara la contrase;a ingresada con la contrase;a del usuario que consiguio (desencriptada con la misma biblioteca que la encripto)
    const isMatch = await bcrypt.compare(password, user.password);

    //Si las contrase;as no coinciden pues es invalido y se mantiene en la pagina
    if (!isMatch) {
      return res.status(400).json({ message: 'Credenciales inválidas.' });
    }

    //Si todo esta correcto inicializa un token (sesion activa) con la ID y el email del usuario actual
    const token = jwt.sign(
      { id: user._id, email: user.email },
      process.env.JWT_SECRET || '30890743Av.'
      //la sesion dura activa una hora (DEBUG FUNCTION)
    );

    //Devuelve un JSON con el token, y el user ID necesario para acciones (Ingresar a su perfil, modificar informacion de sus emprendimientos, etc)
    res.status(200).json({ message: 'Login exitoso', token, userId: user._id });

  } catch (err) {

    //Envia un mensaje de error del servidor
    console.error(err.message);
    res.status(500).json({ message: 'Error en el servidor.' });
  }
});

app.get('/api/search', protect, async (req, res) => {
    try {
        // En una petición GET, los parámetros de consulta están en req.query
        const searchQuery = req.query.query; // <-- ¡Aquí obtienes el valor del input!
        
        if (!searchQuery) {
            return res.status(400).json({ message: 'Se requiere un término de búsqueda.' });
        }

        console.log('Término de búsqueda recibido:', searchQuery); // Para depuración

        // Crear una expresión regular para búsqueda insensible a mayúsculas/minúsculas y aproximación
        const searchRegex = new RegExp(searchQuery, 'i'); // 'i' para insensible a mayúsculas/minúsculas

        // 1. Buscar en el modelo User
        const foundUsers = await User.find({
            $or: [
                { name: { $regex: searchRegex } }, // Buscar por nombre de usuario
                { email: { $regex: searchRegex } }, // Buscar por email
                { majoringIn: { $regex: searchRegex } }, // Buscar por especialidad
            ]
        }).select('name email majoringIn profilePicture'); // Campos a devolver para usuarios

        // 2. Buscar en el modelo StartUp
        const foundStartups = await StartUp.find({
            $or: [
                { name: { $regex: searchRegex } }, // Buscar por nombre del emprendimiento
                { group: { $regex: searchRegex } }, // Buscar por categoría/grupo
                { about: { $regex: searchRegex } }, // Buscar en la descripción
                { location: { $regex: searchRegex } }, // Buscar por ubicación
            ]
        }).select('name group about location'); // Campos a devolver para emprendimientos

        // Combinar y formatear los resultados para el frontend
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


//Cuando se llame este metodo (get) con esa direccion pide la informacion del usuario para mostrar en su perfil
//El protect es un middleware que sirve para ver si la que esta entrando en su perfil es la persona y si no no deja
app.get('/api/users/profile/:userId', protect, async (req, res) => {

  try {

    const userId = req.params.userId;
    const currentUserId = req.user.id;
    const user = await User.findById(userId);
    const userStartUps = await StartUp.find({ owner: userId });
    const userPosts = await Post.find({ author: userId })
                                .populate('bussiness', 'name') // Todavía es útil para mostrar el nombre del emprendimiento
                                .sort({ createdAt: -1 });
    const following = await Follow.find({ follower: currentUserId });
    const followersCount = await Follow.countDocuments({ following: userId }); // ¿Cuántas personas siguen a este perfil?
    const followingCount = await Follow.countDocuments({ follower: userId });

    console.log(following);

    if (!user) {
      return res.status(404).json({ message: 'Usuario no encontrado.' });
    }

    let isFollowing = false;
    // Solo verificar si no es el perfil propio
    if (userId !== currentUserId) { 
        const follow = await Follow.findOne({ follower: currentUserId, following: userId });
        isFollowing = !!follow; // Convierte el resultado (null o documento) a boolean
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

//Cuando se llame este metodo (patch) con esa direccion pide la informacion ingresada (se puede cambiar el about y la imagen)
app.patch('/api/users/profile/:userId', protect, upload.single('profilePicture'), async (req, res) => {

  try {

    //Pide el id para poder manejarnos en la bdd y el body es el about nuevo o el que se tenia segun el usuario
    const userId = req.params.userId;
    const { about } = req.body;

    //Si no concuerdan el id del usuario activo y del usuario en el perfil no deja editar
    if (req.user.id !== userId) {
      return res.status(403).json({ message: 'No tienes permiso para editar este perfil.' });
    }

    //Si el front envia un about lo guarda en una variable
    const updateData = {};
    if (about !== undefined) {
      updateData.about = about;
    }

    // Si se subió un archivo o foto de perfil, guarda su ruta
    if (req.file) {
      updateData.profilePicture = `/uploads/${req.file.filename}`;
    }

    //Busca un usuario con ese ID, si lo consigue lo actualiza
    const updatedUser = await User.findByIdAndUpdate(
      userId,
      updateData,
      { new: true, runValidators: true }
    );

    //Si el usuario es vacio avisa al front
    if (!updatedUser) {
      return res.status(404).json({ message: 'Usuario no encontrado.' });
    }

    //Caso contrario envia el usuario actualizado para que se pueda mostrar la nueva informacion
    res.status(200).json({ user: updatedUser });

  } catch (err) {
    console.error(err.message);
    res.status(500).json({ message: 'Error en el servidor.' });
  }
});

//Cuando se llame este metodo (post) con esa direccion y si es el usuario quien esta activo en su perfil permite administrar los emprendimientos
app.post('/api/newstartup', protect, async (req, res) => {

  try {

    //Guarda la informacion sobre el nuevo emprendimiento y pide el id del due;o
    const { name, group, about, location } = req.body;
    const ownerId = req.user.id;

    // Validar que todos los campos requeridos estén presentes
    if (!name || !group || !about || !location) {
      return res.status(400).json({ message: 'Todos los campos son obligatorios.' });
    }

    //Crea un objeto del tipo StartUp (nombre de los emprendimientos en la bdd)
    const newStartUp = new StartUp({
      owner: ownerId,
      name,
      group,
      about,
      location
    });

    //Guarda en la coleccion el documento del nuevo usuario
    const savedStartUp = await newStartUp.save();
    res.status(201).json(savedStartUp);

  } catch (err) {

    // En caso de error de validación de Mongoose, el código de estado es 400
    if (err.name === 'ValidationError') {

      return res.status(400).json({ message: err.message });
    }

    console.error(err.message);
    res.status(500).json({ message: 'Error en el servidor al crear el emprendimiento.' });
  }
});

//Cuando se llame este metodo (delete) con esa direccion y si es el usuario quien esta activo en su perfil permite borrar un emprendimiento
app.delete('/api/startups/:startupId', protect, async (req, res) => {

  try {

    //Pide los datos necesarios para ubicar el emprendimiento y borrarlo
    const { startupId } = req.params;
    const userId = req.user.id; // ID del usuario activo

    // Encuentra el emprendimiento y ve si pertenece al usuario
    const startup = await StartUp.findOne({ _id: startupId, owner: userId });

    //Si no coincide la informacion
    if (!startup) {
      return res.status(404).json({ message: 'Emprendimiento no encontrado o no tienes permiso para eliminarlo.' });
    }

    //Elimina el emprendimiento seleccionado
    await StartUp.findByIdAndDelete(startupId);

    res.status(200).json({ message: 'Emprendimiento eliminado exitosamente.' });

  } catch (err) {

    console.error(err.message);
    res.status(500).json({ message: 'Error en el servidor al eliminar el emprendimiento.' });
  }
});

//Cuando se llame este metodo (get) con esa direccion pide la informacion del emprendimiento a la base de datos a traves del ID
app.get('/api/startups/:startupId', protect, async (req, res) => {

  try {

    //Busca el emprendimiento por el ID
    const startup = await StartUp.findById(req.params.startupId).populate('owner', 'name profilePicture');

    //Si no existe devuelve un mensaje
    if (!startup) {
      return res.status(404).json({ message: 'Emprendimiento no encontrado.' });
    }


    res.status(200).json(startup);

  } catch (err) {
    console.error(err.message);
    res.status(500).json({ message: 'Error en el servidor al obtener el emprendimiento.' });
  }
});

//Cuando se llame este metodo (PATCH) se envia la informacion actualizada del emprendimiento a la bdd para actualizarlo
app.patch('/api/startups/:startupId', protect, async (req, res) => {

  try {

    //Guarda las variables necesarias en este proceso
    const { startupId } = req.params;
    const { name, group, about, location } = req.body;
    const userId = req.user.id;

    //Busca el emprendimiento
    const startup = await StartUp.findById(startupId);

    if (!startup) {
      return res.status(404).json({ message: 'Emprendimiento no encontrado.' });
    }

    // Verifica que el dueño del emprendimiento sea el usuario autenticado o con la sesion iniciada
    if (startup.owner.toString() !== userId) {
      return res.status(403).json({ message: 'No tienes permiso para editar este emprendimiento.' });
    }

    //Guarda los datos verificando que no sean nulos o indefinidos
    startup.name = name || startup.name;
    startup.group = group || startup.group;
    startup.about = about || startup.about;
    startup.location = location || startup.location;

    //Guarda el emprendimiento en la base de datos y devuelve actualizados los valores ademas de los extras necesarios
    const updatedStartup = await startup.save();
    const populatedStartup = await StartUp.findById(updatedStartup._id).populate('owner', 'name profilePicture');
    res.status(200).json(populatedStartup);

  } catch (err) {
    console.error(err.message);
    res.status(500).json({ message: 'Error en el servidor al actualizar el emprendimiento.' });
  }
});

//Cuando se llame este metodo (POST) se envia la informacion para crear un nuevo post
app.post('/api/posts', protect, upload.single('image'), authorizeStartupOwner /* Middleware que verifica si eres due;o del emprendimiento */, async (req, res) => {

  //Guarda la informacion necesaria para trabajar en este proceso
  const { bussiness, name, about } = req.body;
  const author = req.user.id;

  if (!req.file) {
    return res.status(400).json({ message: 'Se requiere una imagen para el post.' });
  }

  try {
    // Verificación de autorización: el usuario debe ser el dueño del emprendimiento
    const startup = await StartUp.findById(bussiness);
    if (!startup || startup.owner.toString() !== author.toString()) {
      fs.unlinkSync(req.file.path); // Elimina la imagen si no está autorizado
      return res.status(403).json({ message: 'No tienes permiso para crear posts para este emprendimiento.' });
    }

    //Crea el post con la informacion necesaria
    const newPost = await Post.create({
      author,
      bussiness,
      name,
      about,
      imageURL: `/uploads/${req.file.filename}`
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

//Cuando se llame este metodo (GET) se pide la informacion a mostar en el perfil del emprendimiento
app.get('/api/posts/startup/:startupId', async (req, res) => {

  try {
    //Busca el post gracuas al id (tambien se rellena con la informacion del dueño necesaria)
    const posts = await Post.find({ bussiness: req.params.startupId })
      .populate('author', 'name profilePicture')
      .sort({ createdAt: -1 }); // Los más nuevos primero
    res.status(200).json(posts);

  } catch (err) {

    console.error('Error al obtener posts:', err.message);
    res.status(500).json({ message: 'Error en el servidor.' });
  }
});

//Cuando se llame este metodo (POST) se envia la informacion necesaria para agregar el follow al usuario
app.post('/api/users/:id/follow', protect, async (req, res) => {

  try {

    const userIdToFollow = req.params.id; // El ID del usuario que se quiere seguir (de la URL)
    const currentUserId = req.user.id; // El ID del usuario logueado (del token JWT, gracias al middleware `protect`)

    // No permitir que un usuario se siga a sí mismo
    if (userIdToFollow === currentUserId) {
      return res.status(400).json({ message: 'No puedes seguirte a ti mismo.' });
    }

    // Verificar si ya lo sigue
    const existingFollow = await Follow.findOne({
      follower: currentUserId,
      following: userIdToFollow,
    });

    if (existingFollow) {
      return res.status(400).json({ message: 'Ya sigues a este usuario.' });
    }

    // Crear la nueva relación de seguimiento
    const newFollow = new Follow({
      follower: currentUserId,
      following: userIdToFollow,
    });

    await newFollow.save();

    res.status(200).json({ message: 'Usuario seguido exitosamente.' });

  } catch (error) {

    console.error('Error al seguir usuario:', error);
    if (error.code === 11000) { // Código de error de duplicado de MongoDB
        return res.status(400).json({ message: 'Ya sigues a este usuario.' });
    }
    res.status(500).json({ message: 'Error del servidor al seguir usuario.' });
  }
});

// Ruta para dejar de seguir a un usuario
app.delete('/api/users/:id/follow', protect, async (req, res) => {

  try {

    const userIdToUnfollow = req.params.id; // El ID del usuario que se quiere dejar de seguir
    const currentUserId = req.user.id; // El ID del usuario logueado

    // No permitir dejar de seguirse a sí mismo (aunque la lógica de `findOneAndDelete` lo impediría igual)
    if (userIdToUnfollow === currentUserId) {
      return res.status(400).json({ message: 'No puedes dejar de seguirte a ti mismo.' });
    }

    // Encontrar y eliminar la relación de seguimiento
    const result = await Follow.findOneAndDelete({
      follower: currentUserId,
      following: userIdToUnfollow,
    });

    if (!result) {
      return res.status(404).json({ message: 'No sigues a este usuario.' });
    }

    res.status(200).json({ message: 'Usuario dejado de seguir exitosamente.' });

  } catch (error) {

    console.error('Error al dejar de seguir usuario:', error);
    res.status(500).json({ message: 'Error del servidor al dejar de seguir usuario.' });
  }
});

app.get('/api/users/:userId/followers', protect, async (req, res) => {
    try {
        const userId = req.params.userId;

        // Encontrar todos los documentos donde 'following' sea el userId del perfil
        // y popular la información del 'follower'
        const followRelations = await Follow.find({ following: userId })
                                            .populate('follower', 'name email profilePicture majoringIn'); // Popula los datos del usuario que SIGUE

        // Extraer solo los objetos de usuario de los resultados
        const followers = followRelations.map(rel => rel.follower);

        res.status(200).json(followers);

    } catch (error) {
        console.error('Error al obtener la lista de seguidores:', error);
        res.status(500).json({ message: 'Error del servidor al obtener seguidores.' });
    }
});

// Ruta para obtener la lista de SEGUIDOS por un usuario
app.get('/api/users/:userId/following', protect, async (req, res) => {
    try {
        const userId = req.params.userId;

        // Encontrar todos los documentos donde 'follower' sea el userId del perfil
        // y popular la información del 'following'
        const followRelations = await Follow.find({ follower: userId })
                                            .populate('following', 'name email profilePicture majoringIn'); // Popula los datos del usuario SEGUIDO

        // Extraer solo los objetos de usuario de los resultados
        const following = followRelations.map(rel => rel.following);

        res.status(200).json(following);

    } catch (error) {
        console.error('Error al obtener la lista de seguidos:', error);
        res.status(500).json({ message: 'Error del servidor al obtener seguidos.' });
    }
});





app.listen(PORT, () => {
  console.log(`Servidor escuchando en http://localhost:${PORT}`);
});