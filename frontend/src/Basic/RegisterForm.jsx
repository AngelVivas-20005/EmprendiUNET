import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useNavigate } from 'react-router-dom';
import '../Styles/Register.css';

const validMajors = ['Ingeniería Industrial', 'Ingenieria Mecánica', 'Ingenieria Agronómica',
  'Ingeniería en Producción Animal', 'Ingenieria Agroindustrial', 'Ingenieria Electrónica',
  'Ingeniería en Informatica', 'Ingenieria Ambiental', 'Licenciatura en Arquitectura',
  'Ingenieria Civil', 'Licenciatura en Música', 'Licenciatura en Psicología',
  'TSU en Entrenamiento Deportivo', 'Otro'];

const RegisterForm = () => {

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    about: '',
    profilePicture: '',
    majoringIn: ''
  });

  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [editMajoringIn, setEditMajoringIn] = useState('');
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === "password") {
      setFormData({ ...formData, [name]: value });
    } else if (name === "verify-password") {
      setConfirmPassword(value);
    } else {
      setFormData({ ...formData, [name]: value });
    }
  };

  const handleMajorChange = (e) => {
    const { value, checked } = e.target;

    setEditMajoringIn(prevMajoringIn => {

      if (checked) { return value; }

      if (!checked && prevMajoringIn === value) { return ''; }

      return prevMajoringIn;
    });

  };

  const handleSubmit = async (e) => {
    formData.majoringIn = editMajoringIn; 
    e.preventDefault();
    setPasswordError('');
    setError(null);
    setSuccess(false);

    if (formData.password !== confirmPassword) {
      setPasswordError("Las contraseñas no coinciden.");
      return;
    }

    try {

      const response = await fetch('http://localhost:3000/api/users/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Error al registrar el usuario');
      }

      setSuccess(true);
      setFormData({
        name: '',
        email: '',
        about: '',
        profilePicture: '',
        password: '',
        majoringIn: ''
      });
      setConfirmPassword('');
      navigate('/login')

    } catch (error) {
      setError(error.message);
    }
  };

  return (
    <div className="page-center">

      <div className="form-container">

        <div className="form-header">
          <h2>Registrate a EmprendiUNET</h2>
        </div>

        <form onSubmit={handleSubmit} className="register-form">

          <div className="form-group">
            <label htmlFor="name">Nombre:</label>
            <input type="text" id="name" name="name" value={formData.name} onChange={handleChange} required />
          </div>

          <div className="form-group form-group-full">
            <label htmlFor="email">Correo:</label>
            <input type="email" id="email" name="email" value={formData.email} onChange={handleChange} required />
          </div>

          <div className="form-group">
            <label htmlFor="password">Contraseña:</label>
            <input type="password" id="password" name="password" value={formData.password} onChange={handleChange} required />
          </div>

          <div className="form-group">
            <label htmlFor="verify-password">Confirmar contraseña:</label>
            <input type="password" id="verify-password" name="verify-password" value={confirmPassword} onChange={handleChange} required />
          </div>

          <div className='form-group'>
            <label htmlFor="password">Elige una carrera:</label>
            <div className="category-tags-selection-container">

              {validMajors.map(major => (

                <label key={major} className="category-tag-label">

                  <input
                    type="checkbox"
                    value={major}
                    checked={editMajoringIn === major}
                    onChange={handleMajorChange}
                    style={{ display: 'none' }}
                  />

                  <span className={`tag-button ${editMajoringIn === major ? 'selected-tag' : ''}`}> {major} </span>

                </label>
              ))}

            </div>

          </div>

          <button type="submit" className="submit-btn">Registrar</button>

        </form>

        <p className="form-link">¿Ya tienes una cuenta? ==&gt; <Link to="/login">Inicia sesión aquí</Link></p>
        {passwordError && <div className="error-message">{passwordError}</div>}
        {success && <div className="success-message">¡Registro exitoso!</div>}
        {error && <div className="error-message">Error: {error}</div>}

      </div>

    </div>
  );
};

export default RegisterForm;