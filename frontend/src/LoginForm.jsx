import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useNavigate } from 'react-router-dom';
import './Register.css';

const LoginForm = () => {

  {/*Lo usamos para limpiar o inicilizar los valores del form*/ }
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });

  {/*Variables que ayudan con los estados y la informacion que se ingresa*/ }
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate();

  {/*Evento que por cada cambio en los inputs va guardando informacion*/ }
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  }

  {/*Evento que al darle al boton de iniciar sesion activa una sesion con el fecth procesos en el backend del programa 'index.js'*/ }
  const handleSubmit = async (e) => {
    console.log(formData);
    e.preventDefault();
    setError(null);
    setSuccess(false);


    try {
      {/*Activa una peticion del tipo POST en el backend para ver si el usuario existe en la DB y asi iniciar sesion con el id enviandolo como un JSON que es lo que lee el archivo js*/ }
      const response = await fetch('http://localhost:3000/api/users/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Error al logear el usuario');
      }

      {/*Limpia el formulario de inicio de sesion, guarda un token que es el que vamos a usar para mantener activa la sesion con el ususario y poder pedir informacion sobre el cuando sea necesario*/ }
      setSuccess(true);
      setFormData({
        email: '',
        password: '',
      });
      localStorage.setItem('token', data.token);
      localStorage.setItem('userId', data.userId);
      navigate(`/users/profile/${data.userId}`); {/*Redirige al userProfile (its on the works)*/ }

    } catch (error) {
      setError(error.message);
    }
  };

  return (
    <div className="page-center">

      <div className="form-container">

        <div className="form-header">
          <h2>Iniciar Sesión</h2>
        </div>

        <form onSubmit={handleSubmit} className="register-form">

          <div className="form-group form-group-full">
            <label htmlFor="email">Correo:</label>
            <input type="email" id="email" name="email" onChange={handleChange} required />
          </div>

          <div className="form-group form-group-full">
            <label htmlFor="password">Contraseña:</label>
            <input type="password" id="password" name="password" onChange={handleChange} required />
          </div>

          <button type="submit" className="submit-btn">Ingresar</button>

        </form>

        <p className="form-link">¿No tienes una cuenta? ==&gt; <Link to="/register">Regístrate aquí</Link></p>

      </div>

    </div>
  );
};

export default LoginForm;