import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useNavigate } from 'react-router-dom';
import './Register.css';

const RegisterForm = () => {

  {/*Lo usamos para limpiar o inicilizar los valores del form*/ }
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    about: '',
    profilePicture: '',
    majoringIn: ''
  });

  {/*Para mostrar y setear las posibles CARRERAS disponibles en la UNET*/ }
  const validMajors = [
    'Ingeniería en Informatica',
    'Ingeniería Industrial',
    'Ingeniería en Producción Animal',
    'Licenciatura en Arquitectura',
    'TSU en Entrenamiento Deportivo',
    'Licenciatura en Musica',
    'TSU en Dise;o Grafico'
  ];

  {/*Variables que ayudan con los estados y la informacion que se ingresa*/ }
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate(); {/*Ayuda a cambiar de ruta haciendo que nos podamos mover comodamente*/ }

  {/*Evento que por cada cambio en los inputs va guardando informacion*/ }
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

  {/*Evento que al darle al boton de registrar hace un nuevo usuario activando con el fecth procesos en el backend del programa 'index.js'*/ }
  const handleSubmit = async (e) => {
    e.preventDefault();
    setPasswordError('');
    setError(null);
    setSuccess(false);

    {/*Verifica que ambas contrase;as coincidan (buena practica en registro para WebApps)*/ }
    if (formData.password !== confirmPassword) {
      setPasswordError("Las contraseñas no coinciden.");
      return;
    }

    try {
      {/*Activa una peticion del tipo POST en el backend para guardar el usuario en la DB enviandolo como un JSON que es lo que lee el archivo js*/ }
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

      {/*Limpia el formulario de registro*/ }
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
      {/*Redirige al login automaticamente despues de guardar el usuario*/ }
      navigate('/login')

    } catch (error) {
      setError(error.message);
    }
  };

  {/*Retorna el HTML o la vista de Registro*/ }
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

          <div className="form-group">
            <label htmlFor="majoringIn">Especialidad:</label>
            <input list="majoring-options" type="text" id="majoringIn" name="majoringIn" value={formData.majoringIn} onChange={handleChange}
              onBlur={(e) => { // <-- Se activa cuando el usuario sale del campo
                if (!validMajors.includes(e.target.value)) {
                  setFormData({ ...formData, majoringIn: '' }); // Limpia el campo si no es válido
                }
              }} required />
            <datalist id="majoring-options"> {validMajors.map((major, index) => (<option key={index} value={major} />))} </datalist>
          </div>

          <button type="submit" className="submit-btn">Registrar</button>

        </form>

        <p className="form-link">¿Ya tienes una cuenta? ==&gt; <Link to="/login">Inicia sesión aquí</Link></p>

        {/*Mensajes de errores posibles en la creacion del usuario*/}
        {passwordError && <div className="error-message">{passwordError}</div>}
        {success && <div className="success-message">¡Registro exitoso!</div>}
        {error && <div className="error-message">Error: {error}</div>}

      </div>

    </div>
  );
};

export default RegisterForm;