// index.js (Definitivo)
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import path from 'path';
import { fileURLToPath } from 'url';

import userRoutes from './routes/userRoutes.js';
import startupRoutes from './routes/startupRoutes.js';
import postRoutes from './routes/postRoutes.js';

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

// Usa las rutas sectorizadas
// La base URL de cada router será '/api/users', '/api/startups', '/api/posts'
app.use('/api/users', userRoutes);
app.use('/api/startups', startupRoutes);
app.use('/api/posts', postRoutes);

app.listen(PORT, () => {
    console.log(`Servidor escuchando en http://localhost:${PORT}`);
});