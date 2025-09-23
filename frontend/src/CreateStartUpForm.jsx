import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './User.css';

const CreateStartupForm = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    group: '',
    about: '',
    location: ''
  });
  const [startups, setStartups] = useState([]);
  const [loading, setLoading] = useState(true);

  // Obtener el ID del usuario desde el localStorage
  const userId = localStorage.getItem('userId');

  // Función para obtener los emprendimientos del usuario
  const fetchUserStartups = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:3000/api/users/profile/${userId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!response.ok) {
        throw new Error('Error al cargar los emprendimientos.');
      }
      const data = await response.json();
      setStartups(data.startup);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Usar useEffect para llamar a la función cuando el componente se monte
  useEffect(() => {
    if (userId) {
      fetchUserStartups();
    }
  }, [userId]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:3000/api/startups', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Error al crear el emprendimiento.');
      }

      const newStartup = await response.json();
      console.log('Emprendimiento creado:', newStartup);
      // Limpiar el formulario y recargar la lista
      setFormData({ name: '', group: '', about: '', location: '' });
      fetchUserStartups();
    } catch (err) {
      console.error(err);
      alert(err.message);
    }
  };

  // Función para manejar la eliminación (la misma que en el mensaje anterior)
  const handleDeleteStartup = async (startupId) => {
    const confirmDelete = window.confirm('¿Estás seguro de que quieres eliminar este emprendimiento?');
    if (!confirmDelete) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:3000/api/startups/${startupId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Error al eliminar el emprendimiento.');
      }

      fetchUserStartups();
      alert('Emprendimiento eliminado exitosamente.');
    } catch (err) {
      console.error(err);
      alert(err.message);
    }
  };

  const handleGoBack = () => {
    navigate(-1);
  };

  if (loading) {
    return <div className="profile-container">Cargando emprendimientos...</div>;
  }

  return (
    <div className="profile-container">
      <h2 className="section-title">Registrar Nuevo Emprendimiento</h2>
      {/* ... (Tu formulario de registro de emprendimiento aquí) ... */}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="name">Nombre del Emprendimiento</label>
          <input type="text" name="name" value={formData.name} onChange={handleChange} required />
        </div>
        <div className="form-group">
          <label htmlFor="group">Categoría</label>
          <input type="text" name="group" value={formData.group} onChange={handleChange} required />
        </div>
        <div className="form-group">
          <label htmlFor="about">Descripción</label>
          <textarea name="about" value={formData.about} onChange={handleChange} required />
        </div>
        <div className="form-group">
          <label htmlFor="location">Ubicación</label>
          <input type="text" name="location" value={formData.location} onChange={handleChange} required />
        </div>
        <button type="submit" className="confirm-btn">Crear Emprendimiento</button>
      </form>

      <div style={{ marginTop: '20px', textAlign: 'center' }}>
        <p>
          ¿No quieres crear un emprendimiento?{' '}
          <span
            onClick={handleGoBack}
            style={{ color: '#1a237e', cursor: 'pointer', textDecoration: 'underline' }}
          >
            Volver al perfil
          </span>
        </p>
      </div>

      {/* --- DIV para mostrar los emprendimientos del usuario --- */}
      <div className="profile-startups">
        <h2 className="section-title">Mis Emprendimientos Existentes</h2>
        {startups.length > 0 ? (
          <div className="startup-list">
            {startups.map(startup => (
              <div className="startup-item" key={startup._id}>
                <div className="startup-info">
                  <h3>{startup.name}</h3>
                  <p>Categoría: {startup.group}</p>
                </div>
                <button
                  className="delete-btn"
                  onClick={() => handleDeleteStartup(startup._id)}>
                  Eliminar
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p>Aún no has registrado ningún emprendimiento.</p>
        )}
      </div>
      {/* --- FIN del DIV para mostrar los emprendimientos --- */}
    </div>
  );
};

export default CreateStartupForm;