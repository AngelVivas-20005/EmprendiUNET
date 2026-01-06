import React, { useEffect, useState, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import '../Styles/StartUp.css';

const type = ['Evento', 'Nuevo Producto', 'Oferta'];

const status = ['Activo', 'Por encargo', 'De vacaciones', 'Cerrado'];

const categories = ['Tecnología', 'Salud', 'Educación', 'Finanzas',
  'Alimentos y Bebidas', 'Moda', 'Arte y Diseño',
  'Sostenibilidad', 'Servicios Profesionales', 'Otros'];

const places = ['Hall del A', 'Cafeteria del A', 'Primer piso del A', 'Segundo piso del A',
  'Cochineras', 'Gimnasio', 'C.E.T.I', 'Canchas detras del A', 'Torre del Reloj',
  'Edificio Administrativo', 'Biblioteca', 'Hall del B', 'Cafeteria del B',
  'Segundo piso del B', 'Teatro principal', 'Pajareras', 'C.E.D.I.C',
  'Hall del C', 'Sotano del C', 'Cafeteria del C', 'Laboratorios'];

const StartupProfile = () => {

  const { startupId } = useParams();
  const loggedInUserId = localStorage.getItem('userId');
  const [startupData, setStartupData] = useState(null);
  const [posts, setPosts] = useState([]);
  const [isFollowing, setIsFollowing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [maxCategoriesError, setMaxCategoriesError] = useState(null);

  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({});
  const [showPostForm, setShowPostForm] = useState(false);
  const [postFormData, setPostFormData] = useState({ name: '', about: '', image: null, typeOf: '' }); // typeOf INCLUIDO
  const fileInputRef = useRef(null);

  const [userRating, setUserRating] = useState(0); // Calificación del usuario (1-10)
  const [generalRating, setGeneralRating] = useState(0); // Promedio general (0-100%)
  const [totalRatings, setTotalRatings] = useState(0);

  useEffect(() => {
    const fetchStartupData = async () => {

      try {
        const token = localStorage.getItem('token');
        if (!token) { setLoading(false); return; }

        const response = await fetch(`http://localhost:3000/api/startups/${startupId}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });

        if (!response.ok) {
          throw new Error('Error al cargar el emprendimiento.');
        }

        const data = await response.json();
        setStartupData(data);
        setFormData(data);
        setIsFollowing(data.isFollowing);
        setGeneralRating(data.averageRating || 0);
        setUserRating(data.userRating || 0);
        setTotalRatings(data.totalRatings || 0);

        const postsResponse = await fetch(`http://localhost:3000/api/posts/startup/${startupId}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });

        if (!postsResponse.ok) { throw new Error('Error al cargar los posts.'); }
        const postsData = await postsResponse.json();
        setPosts(postsData);

      } catch (error) {
        console.error('Error:', error);

      } finally { setLoading(false); }

    };

    fetchStartupData();
  }, [startupId]);


  if (loading) {
    return <div className="loading-message">Cargando perfil...</div>;
  }

  if (!startupData) {
    return <div className="error-message">No se encontró el emprendimiento.</div>;
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleRatingChange = (event) => {
    // Convierte el valor a número y se asegura de que esté en el rango 1-10
    const value = Math.max(1, Math.min(10, Number(event.target.value)));
    setUserRating(value);
  };

  // --- FUNCIÓN PARA ENVIAR LA CALIFICACIÓN AL BACKEND (NUEVO) ---
  const submitRating = async () => {
    if (userRating === 0) return alert('Por favor, selecciona una calificación del 1 al 10.');

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:3000/api/startups/${startupId}/rate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ ratingValue: userRating })
      });

      if (!response.ok) {
        throw new Error('Error al enviar la calificación.');
      }

      alert('¡Calificación registrada con éxito!');

      // Recargar los datos del perfil para obtener el nuevo promedio
      await fetchStartupData();

    } catch (err) {
      console.error('Error al enviar calificación:', err);
      setError('No se pudo registrar la calificación. Intenta de nuevo.');
    }
  };


  const handleCategoryChange = (e) => {
    const { value, checked } = e.target;

    setFormData(prevFormData => {
      // Aseguramos que 'group' sea un array. 
      let currentGroups = Array.isArray(prevFormData.group) ? prevFormData.group :
        prevFormData.group ? String(prevFormData.group).split(',').map(s => s.trim()) : [];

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
          // Devolvemos el estado anterior, ¡no se añade la opción!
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

    setFormData(prevFormData => {

      const currentPlace = prevFormData.location;

      if (!checked) {
        // Si el checkbox se desmarca, limpiamos la ubicación.
        setMaxCategoriesError(null);
        return {
          ...prevFormData,
          location: ''
        };
      }

      if (checked) {

        if (currentPlace !== "") {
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

        if (currentStatus !== "") {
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

  const handlePostChange = (e) => {
    const { name, value, files } = e.target;
    setPostFormData(prev => ({
      ...prev,
      [name]: name === 'image' ? files[0] : value
    }));
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();

    try {

      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:3000/api/startups/${startupId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) { throw new Error('Error al actualizar el emprendimiento.'); }

      const updatedData = await response.json();
      setStartupData(updatedData);
      setIsEditing(false);

    } catch (error) { console.error('Error:', error); alert('Hubo un error al guardar los cambios.'); }

  };

  const handleFollow = async () => {
    try {

      const token = localStorage.getItem('token');
      const payload = {
        following: startupId,
        followingType: 'StartUp'
      };

      const response = await fetch(`http://localhost:3000/api/startups/${startupId}/follow`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!response.ok) { const errorData = await response.json(); throw new Error(errorData.message || 'Error al seguir emprendimiento.'); }

      setIsFollowing(true);
      alert('¡Emprendimiento seguido exitosamente!');

    } catch (err) { console.error('Error al seguir:', err); alert(err.message); }

  };

  const handleUnfollow = async () => {
    try {
      const token = localStorage.getItem('token');
      const payload = {
        following: startupId,
        followingType: 'StartUp'
      };
      const response = await fetch(`http://localhost:3000/api/startups/${startupId}/follow`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Error al dejar de seguir emprendimiento.');
      }

      setIsFollowing(false);
      alert('¡Has dejado de seguir a este emprendimiento!');

    } catch (err) {
      console.error('Error al dejar de seguir:', err);
      alert(err.message);
    }
  };

  const handlePostTypeChange = (e) => {
    const { value, checked } = e.target;

    setPostFormData(prevPostFormData => {

      const currentType = prevPostFormData.typeOf;

      if (!checked) {

        if (currentType === value) {
          return {
            ...prevPostFormData,
            typeOf: ''
          };
        }
        return prevPostFormData;
      }

      if (checked) {

        if (currentType !== "" && currentType !== value) {
          return prevPostFormData;
        }

        return {
          ...prevPostFormData,
          typeOf: value
        };
      }


      return prevPostFormData;
    });
  };


  const handlePostSubmit = async (e) => {
    e.preventDefault();

    if (!postFormData.typeOf) {
      alert("Por favor, selecciona un tipo de publicación (Evento, Nuevo Producto u Oferta).");
      return;
    }

    const token = localStorage.getItem('token');
    const data = new FormData();
    data.append('bussiness', startupId);
    data.append('name', postFormData.name);
    data.append('about', postFormData.about);
    data.append('image', postFormData.image);
    data.append('type', postFormData.typeOf);

    try {

      const response = await fetch('http://localhost:3000/api/posts', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: data,
      });
      if (!response.ok) { const errorData = await response.json(); throw new Error(errorData.message || 'Error al crear el post.'); }

      const newPost = await response.json();
      setPosts([newPost, ...posts]);
      setPostFormData({ name: '', about: '', image: null, typeOf: '' }); // Reseteamos el estado
      setShowPostForm(false);

    } catch (error) { console.error('Error:', error); alert(error.message); }

  };
  const isOwner = startupData.owner && startupData.owner._id === loggedInUserId;

  return (
    <div className="startup-profile-container">

      {!isEditing && !showPostForm && (

        <div className='info-card'>

          <div className="startup-profile-header">

            <div className="startup-profile-info">

              <div className="header-title-group">
                <h1>{startupData.name}</h1>
                <img src={`http://localhost:3000${startupData.profilePicture}`} alt="" className="startup-profile" />
              </div>

              <div className='category-tags-container'>
                <p><strong>Estado del emprendimiento:</strong></p>
                <p className='tag'>{startupData.status}</p>
              </div>

              <div className="category-tags-container">
                <p><strong>Categorias:</strong></p>

                {startupData.group && Array.isArray(startupData.group) && startupData.group.map((tag, index) => (

                  <div key={index} className="category-tag-item">
                    {/* Reutiliza la clase 'tag' en el <p> como solicitaste */}
                    <p className="tag">{tag}</p>
                  </div>

                ))}

              </div>

              <p className='profile-about-text'><strong>Acerca de:</strong> {startupData.about}</p>

              <div className='category-tags-container'>
                <p><strong>Ubicación:</strong></p>
                <p className='tag'>{startupData.location}</p>
              </div>

              <p><strong>Numero de contacto:</strong> {startupData.whatsapp}</p>

              {startupData.owner && (

                <div className="founder-info-line">

                  <p style={{ margin: 0 }}>
                    <strong>Fundador:</strong>{' '}
                    <Link to={`/users/profile/${startupData.owner._id}`}>
                      {startupData.owner.name}
                    </Link>
                  </p>

                  {startupData.owner.profilePicture && (
                    <Link to={`/users/profile/${startupData.owner._id}`} className="owner-profile-pic-link">
                      <img
                        src={`http://localhost:3000${startupData.owner.profilePicture}`}
                        alt={startupData.owner.name}
                        className="owner-profile-pic-small"
                      />
                    </Link>
                  )}
                </div>
              )}

            </div>
            <div className="startup-profile-controls">
              {isOwner && (
                <>
                  <button onClick={() => setIsEditing(!isEditing)} className="edit-button">
                    {'Editar Perfil'}
                  </button>

                  <button onClick={() => setShowPostForm(!showPostForm)} className="edit-button">
                    {'Crear Post'}
                  </button>
                </>
              )}

              {loggedInUserId && !isOwner && (

                isFollowing ? (
                  <button onClick={handleUnfollow} className="unfollow-button">
                    Dejar de Seguir
                  </button>
                ) : (
                  <button onClick={handleFollow} className="follow-button">
                    Seguir
                  </button>
                )

              )}
            </div>

          </div>

        </div>
      )}


      {isEditing && (

        <div className='info-card'>

          <form className="form-container" onSubmit={handleEditSubmit}>

            <h3>Editar {startupData.name}</h3>
            <div className="form-group">
              <label>Nombre:</label>
              <input type="text" name="name" value={formData.name} onChange={handleChange} required />
            </div>

            <div className="form-group">
              <label>Estado del emprendimiento (Selecciona una)</label>

              <div className="category-tags-selection-container">

                {status.map(cat => (

                  <label key={cat} className="category-tag-label">

                    <input
                      type="checkbox"
                      value={cat}
                      checked={formData.status.includes(cat)}
                      onChange={handleStatusChange}
                      style={{ display: 'none' }} // Oculta el input real
                    />

                    <span className={`tag-button ${formData.status.includes(cat) ? 'selected-tag' : ''}`}> {cat} </span>

                  </label>
                ))}
              </div>

            </div>


            <div className="form-group">
              <label>Categorías (Selecciona al menos una)</label>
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
            </div>

            <div className="form-group">
              <label>Acerca de:</label>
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
                      checked={formData.location.includes(cat)}
                      onChange={handlePlaceChange}
                      style={{ display: 'none' }} // Oculta el input real
                    />

                    <span className={`tag-button ${formData.location.includes(cat) ? 'selected-tag' : ''}`}> {cat} </span>

                  </label>
                ))}
              </div>

            </div>

            <div className="form-group">
              <label>Numero de contacto:</label>
              <input type="text" name="whatsapp" value={formData.whatsapp} onChange={handleChange} required />
            </div>

            <button type="submit" className="confirm-btn">Guardar Cambios</button>

            <button onClick={() => setIsEditing(!isEditing)} className="edit-button">
              {'Cancelar Edicion'}
            </button>
          </form>

        </div>
      )}

      {isOwner && showPostForm && (

        <div className='info-card'>

          <form className="form-container" onSubmit={handlePostSubmit}>

            <h3>Crear Nuevo Post</h3>
            <div className="form-group">
              <label>Título:</label>
              <input type="text" name="name" value={postFormData.name} onChange={handlePostChange} required />
            </div>

            <div className="form-group">
              <label>Etiquetas (Selecciona una)</label>

              <div className="category-tags-selection-container">

                {type.map(cat => (

                  <label key={cat} className="category-tag-label">

                    <input
                      type="checkbox"
                      value={cat}
                      checked={postFormData.typeOf === cat}
                      onChange={handlePostTypeChange}
                      style={{ display: 'none' }}
                    />

                    <span className={`tag-button ${postFormData.typeOf === cat ? 'selected-tag' : ''}`}> {cat} </span>

                  </label>

                ))}

              </div>

            </div>

            <div className="form-group">
              <label>Descripción:</label>
              <textarea name="about" value={postFormData.about} onChange={handlePostChange} required />
            </div>

            <div className="form-group">
              <label>Imagen:</label>
              <input type="file" name="image" onChange={handlePostChange} required />
            </div>

            <button type="submit" className="confirm-btn">Publicar Post</button>

            <button onClick={() => setShowPostForm(!showPostForm)} className="edit-button">
              {'Cancelar Post'}
            </button>
          </form>
        </div>
      )}

      <div className="info-card">

          <h2 className="section-title">Calificación del Emprendimiento</h2>

          <div className="general-rating-display">
            <h3>Satisfacción General:</h3>
            <div className="percentage-bar-container">
              <div
                className="percentage-bar-fill"
                style={{ width: `${generalRating}%` }}
              ></div>
              <span className="percentage-text">{generalRating.toFixed(1)}%</span>
            </div>
            <p className="total-votes-text">
              Basado en {totalRatings} {totalRatings === 1 ? 'voto' : 'votos'}
            </p>
          </div>

          <div className="user-rating-input">
            <h3>Tu Reseña ({userRating > 0 ? userRating : 'N/A'}/10):</h3>
            <input
              type="range"
              min="1"
              max="10"
              step="1"
              value={userRating}
              onChange={handleRatingChange}
              className="rating-slider"
              disabled={startupData.owner._id === loggedInUserId}
            />
            <button
              onClick={submitRating}
              className="edit-button"
              disabled={startupData.owner._id === loggedInUserId || userRating === 0}
            >
              {userRating > 0 ? `Actualizar a ${userRating}/10` : 'Enviar Calificación'}
            </button>
            {startupData.owner._id === loggedInUserId && (
              <p className="owner-message">No puedes calificar tu propio emprendimiento.</p>
            )}
          </div>

      

</div>



        <div className='info-card'>

          <div className="posts-container">

            <h3>Posts de {startupData.name}</h3>

            {posts.length > 0 ? (

              posts.map(post => (

                <div key={post._id} className="post-card">
                  <Link to={`/posts/${post._id}`} className="post-content-link">
                    <h4>{post.name}</h4>

                    {post.typeOf && (

                      <div className='category-tags-container'>
                        <p className='tag'>{post.typeOf}</p>
                      </div>

                    )}

                    <img
                      src={`http://localhost:3000${post.imageURL}`}
                      alt={post.name}
                      className="post-image"
                    />
                  </Link>

                  <div className="post-footer-line">

                    <p className="post-description">{post.about}</p>

                    <div className="post-metrics-stacked">

                      {post.likes && post.likes.length > 0 && (

                        <span className="post-likes-preview">
                          <span className="like-icon">♥</span>
                          {post.likes.length} Me gusta
                        </span>

                      )}

                      <span className="post-date-stacked">Publicado el: {new Date(post.createdAt).toLocaleDateString()}</span>

                    </div>

                  </div>

                </div>
              ))
            ) : (
              <p>Este emprendimiento aún no ha realizado publicaciones.</p>
            )}

          </div>

        </div >

      </div>
      );
};

      export default StartupProfile;