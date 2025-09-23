import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import './User.css';

const StartupProfile = () => {
  const { startupId } = useParams();
  const [startupData, setStartupData] = useState(null);
  const [posts, setPosts] = useState([]); // Nuevo estado para los posts
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({});
  const [showPostForm, setShowPostForm] = useState(false); // Nuevo estado para el formulario de posts
  const [postFormData, setPostFormData] = useState({ name: '', about: '', image: null }); // Nuevo estado para los datos del post

  const loggedInUserId = localStorage.getItem('userId');

  useEffect(() => {
    const fetchStartupData = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          setLoading(false);
          return;
        }
        const response = await fetch(`http://localhost:3000/api/startups/${startupId}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (!response.ok) {
          throw new Error('Error al cargar el emprendimiento.');
        }
        const data = await response.json();
        setStartupData(data);
        setFormData(data);

        // Obtener los posts del emprendimiento
        const postsResponse = await fetch(`http://localhost:3000/api/posts/startup/${startupId}`);
        const postsData = await postsResponse.json();
        setPosts(postsData);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    if (startupId) {
      fetchStartupData();
    }
  }, [startupId]);

  if (loading) {
    return <div className="profile-container">Cargando emprendimiento...</div>;
  }

  if (!startupData) {
    return <div className="profile-container">Emprendimiento no encontrado.</div>;
  }

  const handleEditClick = () => {
    setIsEditing(true);
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleSaveClick = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:3000/api/startups/${startupId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Error al actualizar el emprendimiento.');
      }

      const updatedStartup = await response.json();
      setStartupData(updatedStartup);
      setIsEditing(false);
      alert('Emprendimiento actualizado exitosamente.');
    } catch (err) {
      console.error(err);
      alert(err.message);
    }
  };

  const handlePostChange = (e) => {
    const { name, value, files } = e.target;
    setPostFormData({
      ...postFormData,
      [name]: files ? files[0] : value
    });
  };

  const handlePostSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const formData = new FormData();
      formData.append('bussiness', startupId);
      formData.append('name', postFormData.name);
      formData.append('about', postFormData.about);
      formData.append('image', postFormData.image);

      const response = await fetch('http://localhost:3000/api/posts', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Error al crear el post.');
      }
      const newPost = await response.json();
      setPosts([newPost.post, ...posts]); // Agrega el nuevo post al principio de la lista
      setPostFormData({ name: '', about: '', image: null }); // Limpiar formulario
      setShowPostForm(false); // Ocultar formulario
      alert('Post creado exitosamente.');
    } catch (err) {
      console.error(err);
      alert(err.message);
    }
  };

  const isOwner = loggedInUserId && startupData.owner && loggedInUserId === startupData.owner._id;

  return (
    <div className="profile-container">
      <h2 className="section-title">{startupData.name}</h2>

      {isOwner && isEditing ? (
        <div className="startup-edit-form">
          <div className="form-group">
            <label>Nombre:</label>
            <input type="text" name="name" value={formData.name || ''} onChange={handleChange} />
          </div>
          <div className="form-group">
            <label>Categoría:</label>
            <input type="text" name="group" value={formData.group || ''} onChange={handleChange} />
          </div>
          <div className="form-group">
            <label>Ubicación:</label>
            <input type="text" name="location" value={formData.location || ''} onChange={handleChange} />
          </div>
          <div className="form-group">
            <label>Descripción:</label>
            <textarea name="about" value={formData.about || ''} onChange={handleChange} />
          </div>
          <button className="confirm-btn" onClick={handleSaveClick}>Guardar Cambios</button>
          <button className="cancel-btn" onClick={() => setIsEditing(false)}>Cancelar</button>
        </div>
      ) : (
        <div className="startup-detail-card">
          <p><strong>Categoría:</strong> {startupData.group}</p>
          <p><strong>Ubicación:</strong> {startupData.location}</p>
          <p><strong>Descripción:</strong> {startupData.about}</p>

          {startupData.owner && (
            <div className="startup-owner-info">
              <h4>Dueño del emprendimiento</h4>
              {startupData.owner.profilePicture && (
                <img
                  src={`http://localhost:3000${startupData.owner.profilePicture}`}
                  alt="Foto de perfil del dueño"
                  className="owner-picture"
                />
              )}
              <Link to={`/users/profile/${startupData.owner._id}`}>
                <p className="owner-name-link">{startupData.owner.name}</p>
              </Link>
            </div>
          )}
        </div>
      )}

      <div className="profile-actions" style={{ justifyContent: 'center' }}>
        {isOwner && !isEditing && (
          <>
            <button className="edit-profile-btn" onClick={handleEditClick}>
              Editar Emprendimiento
            </button>
            <button className="edit-profile-btn" onClick={() => setShowPostForm(!showPostForm)}>
              {showPostForm ? 'Cancelar' : 'Crear Nuevo Post'}
            </button>
          </>
        )}
        <Link to={`/users/profile/${localStorage.getItem('userId')}`} className="back-btn">
          Volver al perfil
        </Link>
      </div>

      {/* Formulario para crear un nuevo Post */}
      {isOwner && showPostForm && (
        <form className="post-form-container" onSubmit={handlePostSubmit}>
          <h3>Crear Nuevo Post</h3>
          <div className="form-group">
            <label>Título:</label>
            <input type="text" name="name" value={postFormData.name} onChange={handlePostChange} required />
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
        </form>
      )}

      {/* Sección para mostrar los posts */}
      <div className="posts-container">
        <h3>Posts de {startupData.name}</h3>
        {posts.length > 0 ? (
          posts.map(post => (
            <div key={post._id} className="post-card">
              <h4>{post.name}</h4>
              <img src={`http://localhost:3000${post.imageURL}`} alt={post.name} className="post-image" />
              <p>{post.about}</p>
              <p className="post-date">Publicado el: {new Date(post.createdAt).toLocaleDateString()}</p>
            </div>
          ))
        ) : (
          <p>Este emprendimiento aún no tiene posts.</p>
        )}
      </div>
    </div>
  );
};

export default StartupProfile;