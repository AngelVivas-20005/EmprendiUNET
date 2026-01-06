import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import '../Styles/User.css';

const status = ['Activo', 'Por encargo', 'De vacaciones', 'Cerrado'];

const categories = ['Tecnología', 'Salud', 'Educación', 'Finanzas',
  'Alimentos y Bebidas', 'Moda', 'Arte y Diseño',
  'Sostenibilidad', 'Servicios Profesionales', 'Otros'];

const places = ['Hall del A', 'Cafeteria del A', 'Primer piso del A', 'Segundo piso del A',
  'Cochineras', 'Gimnasio', 'C.E.T.I', 'Canchas detras del A', 'Torre del Reloj',
  'Edificio Administrativo', 'Biblioteca', 'Hall del B', 'Cafeteria del B',
  'Segundo piso del B', 'Teatro principal', 'Pajareras', 'C.E.D.I.C',
  'Hall del C', 'Sotano del C', 'Cafeteria del C', 'Laboratorios'];

const CreateStartupForm = () => {

  const navigate = useNavigate();
  const userId = localStorage.getItem('userId');
  const [startups, setStartups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null); // Añadido para manejar el error de categoría/envío
  const [maxCategoriesError, setMaxCategoriesError] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    group: [],
    about: '',
    location: '',
    profilePicture: null,
    whatsapp: '',
    status: ''
  });

  // Usar useEffect para llamar a la función cuando el componente se monte
  useEffect(() => {
    if (userId) {
      fetchUserStartups();
    }
  }, [userId]);

  // Función para obtener los emprendimientos del usuario
  const fetchUserStartups = async () => {
    try {

      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:3000/api/users/profile/${userId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!response.ok) { throw new Error('Error al cargar los emprendimientos.'); }

      const data = await response.json();
      setStartups(data.startup);

    } catch (err) {
      console.error(err);

    } finally { setLoading(false); }
  };

  if (loading) {
    return <div className="profile-container">Cargando emprendimientos...</div>;
  }

  const handleFileChange = (e) => {
    // Solo permitimos un archivo, tomamos el primero
    setFormData(prevData => ({
      ...prevData,
      profilePicture: e.target.files[0] || null // Guarda el objeto File o null si se cancela
    }));
    setError(null); // Limpiar errores al cambiar archivo
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    setError(null);
  };

  const handleCategoryChange = (e) => {
    const { value, checked } = e.target;
    setError(null);

    setFormData(prevFormData => {
      // Aseguramos que 'group' sea un array. 
      // Si no lo es (ej. viene del API como string), lo forzamos a ser un array temporalmente.
      let currentGroups = Array.isArray(prevFormData.group) ? prevFormData.group :
        prevFormData.group ? String(prevFormData.group).split(',').map(s => s.trim()) : [];

      // 1. Lógica de DESMARCADO (Checked = false / Siempre permitido)
      if (!checked) {
        setMaxCategoriesError(null);
        return {
          ...prevFormData,
          group: currentGroups.filter(cat => cat !== value)
        };

      }

      if (checked) {
        if (currentGroups.length >= 3) {

          setMaxCategoriesError("Solo puedes seleccionar un máximo de 3 categorías.");
          return prevFormData;

        }

        setMaxCategoriesError(null);

        if (!currentGroups.includes(value)) {

          return {
            ...prevFormData,
            group: [...currentGroups, value]
          };

        }

      }

      return prevFormData;

    });
  };


  const handlePlaceChange = (e) => {
    const { value, checked } = e.target;
    setError(null);

    setFormData(prevFormData => {

      const currentPlace = prevFormData.location;

      if (!checked) {
        setMaxCategoriesError(null);
        return {
          ...prevFormData,
          location: ''
        };
      }

      if (checked) {

        if (currentPlace !== "" && currentPlace !== value) {
          setMaxCategoriesError("Solo puedes seleccionar un máximo de 1 ubicación.");
          return prevFormData;
        }

        setMaxCategoriesError(null);

        return {
          ...prevFormData,
          location: value
        };
      }

      return prevFormData;
    });

  };

  const handleStatusChange = (e) => {
    const { value, checked } = e.target;
    setError(null);

    setFormData(prevFormData => {

      const currentStatus = prevFormData.status;

      if (!checked) {
        setMaxCategoriesError(null);
        return {
          ...prevFormData,
          status: ''
        };
      }

      if (checked) {

        if (currentStatus !== "" && currentStatus !== value) {
          setMaxCategoriesError("Solo puedes seleccionar un máximo de 1 ubicación.");
          return prevFormData;
        }

        setMaxCategoriesError(null);

        return {
          ...prevFormData,
          status: value
        };
      }

      return prevFormData;
    });
  };



  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setMaxCategoriesError(null);

    if (formData.group.length === 0) {
      setError("Debes seleccionar al menos una categoría.");
      return;
    }
    if (!formData.location) {
      setError("Debes seleccionar una ubicación.");
      return;
    }
    if (!formData.profilePicture) {
      setError("Debes subir una imagen de perfil.");
      return;
    }

    const dataToSend = new FormData();
    dataToSend.append('name', formData.name);
    formData.group.forEach(g => dataToSend.append('group[]', g));// Para arrays, se usa el mismo nombre del campo por cada elemento
    dataToSend.append('about', formData.about);
    dataToSend.append('location', formData.location);
    dataToSend.append('profilePicture', formData.profilePicture);
    dataToSend.append('whatsapp', formData.whatsapp);
    dataToSend.append('status', formData.status);
    console.log(dataToSend);

    try {

      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:3000/api/startups', {
        method: 'POST',
        // IMPORTANTE: NO se usa 'Content-Type': 'application/json' con FormData ya que formData envia de cierta forma los valores
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: dataToSend // Enviamos el objeto FormData (Ya tiene una estructura que definimos arriba)
      });

      if (!response.ok) { const errorData = await response.json(); throw new Error(errorData.message || 'Error al crear el emprendimiento.'); }

      const newStartup = await response.json();
      console.log('Emprendimiento creado:', newStartup);
      setFormData({ name: '', group: [], about: '', location: '', profilePicture: null, whatsapp: '', status: '' });
      fetchUserStartups();

    } catch (err) { console.error(err); }

  };

  const handleDeleteStartup = async (startupId) => {

    const confirmDelete = window.confirm('¿Estás seguro de que quieres eliminar este emprendimiento?');
    if (!confirmDelete) { return; }

    try {

      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:3000/api/startups/${startupId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!response.ok) { const errorData = await response.json(); throw new Error(errorData.message || 'Error al eliminar el emprendimiento.'); }

      fetchUserStartups();
      alert('Emprendimiento eliminado exitosamente.');

    } catch (err) { console.error(err); alert(err.message); }

  };

  const handleGoBack = () => { navigate(-1); };

  return (
    <div className="profile-container">

      <div className='info-card'>

        <h2 className="section-title">Registrar Nuevo Emprendimiento</h2>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="name">Nombre del Emprendimiento</label>
            <input type="text" name="name" value={formData.name} onChange={handleChange} required />
          </div>

          <div className="form-group">
            <label htmlFor="whatsapp">Numero de contacto</label>
            <input type="text" name="whatsapp" value={formData.whatsapp} onChange={handleChange} required />
          </div>

          <div className="form-group">
            <label>Categorías (Selecciona de 1 a 3)</label>
            <div className="category-tags-selection-container">

              {categories.map(cat => (
                <label key={cat} className="category-tag-label">

                  <input
                    type="checkbox"
                    value={cat}
                    checked={formData.group.includes(cat)}
                    onChange={handleCategoryChange}
                    style={{ display: 'none' }} // Oculta el input real
                  />

                  <span className={`tag-button ${formData.group.includes(cat) ? 'selected-tag' : ''}`}> {cat} </span>

                </label>
              ))}

            </div>
            {maxCategoriesError && <p className="error-message" style={{ color: 'red', marginTop: '10px' }}>{maxCategoriesError}</p>}
          </div>

          <div className="form-group">
            <label htmlFor="about">Descripción</label>
            <textarea name="about" value={formData.about} onChange={handleChange} required />
          </div>

          <div className="form-group">
            <label>Ubicaciones (Selecciona una)</label>
            <div className="category-tags-selection-container">

              {places.map(cat => (
                <label key={cat} className="category-tag-label">

                  <input
                    type="checkbox"
                    value={cat}
                    checked={formData.location === cat} // Comparación estricta, solo 1
                    onChange={handlePlaceChange}
                    style={{ display: 'none' }} // Oculta el input real
                  />

                  <span className={`tag-button ${formData.location === cat ? 'selected-tag' : ''}`}> {cat} </span>

                </label>
              ))}

            </div>
            {maxCategoriesError && <p className="error-message" style={{ color: 'red', marginTop: '10px' }}>{maxCategoriesError}</p>}
          </div>

          <div className="form-group">
            <label>Estado del emprendimiento (Selecciona uno)</label>
            <div className="category-tags-selection-container">

              {status.map(cat => (
                <label key={cat} className="category-tag-label">

                  <input
                    type="checkbox"
                    value={cat}
                    checked={formData.status === cat}
                    onChange={handleStatusChange}
                    style={{ display: 'none' }} // Oculta el input real
                  />

                  <span className={`tag-button ${formData.status === cat ? 'selected-tag' : ''}`}> {cat} </span>

                </label>
              ))}

            </div>
            {maxCategoriesError && <p className="error-message" style={{ color: 'red', marginTop: '10px' }}>{maxCategoriesError}</p>}
          </div>

          <div className="form-group">

            <label htmlFor="profilePicture">Imagen de Perfil del Emprendimiento</label>
            <input
              type="file"
              name="profilePicture"
              accept="image/*"
              onChange={handleFileChange}
              required
            />

          </div>

          {error && <p className="error-message" style={{ color: 'red', textAlign: 'center' }}>{error}</p>}

          <div className="button-center">
            <button type="submit" className="confirm-btn">Crear Emprendimiento</button>
          </div>
        </form>

        <div style={{ marginTop: '20px', textAlign: 'center' }}>

          <p>
            ¿No quieres crear un emprendimiento?{' '}
            <span
              onClick={handleGoBack}
              className='to-profile-link'
            >
              Volver al perfil
            </span>
          </p>

        </div>

      </div>



      <div className='info-card'>

        <h2 className="section-title">Mis Emprendimientos Existentes</h2>
        
        <div className="profile-startups">

          {startups.length > 0 ? (

            <div className="startup-list">

              {startups.map(startup => (

                <div className="startup-item" key={startup._id}>

                  <Link to={`/startups/${startup._id}`} className="post-content-link">
                    <img src={`http://localhost:3000${startup.profilePicture}`} alt="" className="startup-profile" />
                    <h3>{startup.name}</h3>
                  </Link>

                  <div className="startup-info">

                    {startup.group.map((tag, index) => (

                      <div key={index} className="category-tag-item">
                        <p className="tag">{tag.trim()}</p>
                      </div>

                    ))}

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

      </div>

    </div>
  );
};

export default CreateStartupForm;