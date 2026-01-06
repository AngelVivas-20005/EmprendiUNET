import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useNavigate } from 'react-router-dom';
import '../Styles//Register.css';

const LoginForm = () => {

  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });

  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  }

  const handleSubmit = async (e) => {
    console.log(formData);
    e.preventDefault();
    setError(null);
    setSuccess(false);


    try {
      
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

      setSuccess(true);
      setFormData({
        email: '',
        password: '',
      });
      localStorage.setItem('token', data.token);
      localStorage.setItem('userId', data.userId);
      localStorage.setItem('imgUrl', data.imgProfile);
      navigate(`/users/home`);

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