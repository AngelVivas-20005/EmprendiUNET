import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import '../Styles/User.css';

const validMajors = ['Ingeniería Industrial', 'Ingenieria Mecánica', 'Ingenieria Agronómica',
                      'Ingeniería en Producción Animal', 'Ingenieria Agroindustrial', 'Ingenieria Electrónica',
                      'Ingeniería en Informatica', 'Ingenieria Ambiental', 'Licenciatura en Arquitectura',
                      'Ingenieria Civil', 'Licenciatura en Música', 'Licenciatura en Psicología',
                      'TSU en Entrenamiento Deportivo', 'Otro'];
//Para el usuario
const formatDate = (dateString) => {
  const monthNames = ["enero", "febrero", "marzo", "abril", "mayo",
    "junio", "julio", "agosto", "septiembre",
    "octubre", "noviembre", "diciembre"];
  const date = new Date(dateString);
  const day = date.getUTCDate();
  const year = date.getUTCFullYear();
  const month = monthNames[date.getUTCMonth()];

  return `Usuario desde ${day} de ${month} del ${year}`;
};

//Para el post
const formatPostDate = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('es-ES', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const UserProfile = () => {

  const navigate = useNavigate();
  const { userId } = useParams();
  const loggedInUserId = localStorage.getItem('userId');
  const isOwner = loggedInUserId === userId;
  const [profileData, setProfileData] = useState(null);
  const [profilePicture, setProfilePicture] = useState('');
  const [isFollowing, setIsFollowing] = useState(false);
  const [followersCount, setFollowersCount] = useState(0); // <-- Nuevo estado
  const [followingList, setFollowingList] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [startUps, setStartUps] = useState([]);
  const [userPosts, setUserPosts] = useState([]);
  const [currentStartupIndex, setCurrentStartupIndex] = useState(0);

  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editMajoringIn, setEditMajoringIn] = useState('');
  const [editAbout, setEditAbout] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedFile, setSelectedFile] = useState(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    fetchUserProfile();
  }, [userId, loggedInUserId]);

  const fetchUserProfile = async () => {

    if (!userId) {
      setLoading(false);
      return;
    }

    try {

      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:3000/api/users/profile/${userId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!response.ok) { throw new Error('Error al cargar el perfil.'); }

      const data = await response.json();
      setProfileData(data);
      setStartUps(data.startup);
      setUserPosts(data.post);
      setIsFollowing(data.isFollowing);
      setFollowingList(data.followingList);
      setFollowersCount(data.followersCount);
      setFollowingCount(data.followingCount);

      setEditName(data.user.name || '');
      setEditMajoringIn(data.user.majoringIn || validMajors[0]);
      setEditAbout(data.user.about || '');

      if (data.user.profilePicture) {
        const fullImageUrl = `http://localhost:3000${data.user.profilePicture}`;
        setProfilePicture(fullImageUrl);

      } else {
        setProfilePicture('');
      }

    } catch (err) {
      console.error(err); alert('Error al cargar el perfil.');

    } finally { setLoading(false); }

  };

  if (loading) {
    return <div>Cargando perfil...</div>;
  }

  if (!profileData) {
    return <div>No se pudo cargar el perfil del usuario.</div>;
  }

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      setProfilePicture(URL.createObjectURL(file)); // Muestra la vista previa
    }
  };

  const handlePictureClick = () => {
    if (isEditing) {
      fileInputRef.current.click();
    }
  };

  const handleSaveProfile = async () => {
    try {

      const token = localStorage.getItem('token');
      const formData = new FormData();
      let hasChanges = false;

      if (editName.trim() !== profileData.user.name) {
        formData.append('name', editName.trim());
        hasChanges = true;
      }

      if (editMajoringIn !== profileData.user.majoringIn) {
        formData.append('majoringIn', editMajoringIn || '');
        hasChanges = true;
      }

      if (editAbout !== profileData.user.about) {
        formData.append('about', editAbout);
        hasChanges = true;
      }

      if (selectedFile) {
        formData.append('profilePicture', selectedFile);
        hasChanges = true;
      }

      if (!hasChanges) {
        alert('No se detectaron cambios para guardar.');
        setIsEditing(false);
        return;
      }

      const response = await fetch(`http://localhost:3000/api/users/${userId}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      if (!response.ok) { const errorData = await response.json(); throw new Error(errorData.message || 'Error al actualizar el perfil.'); }

      await fetchUserProfile();
      setIsEditing(false);
      setSelectedFile(null);
      alert('Perfil actualizado exitosamente.');

    } catch (err) { console.error(err); alert(err.message || 'Hubo un error al guardar el perfil.'); }
  };

  const handleCancelEdit = () => {
    setEditName(profileData.user.name || '');
    setEditMajoringIn(profileData.user.majoringIn || validMajors[0]);
    setEditAbout(profileData.user.about || '');
    setSelectedFile(null);
    setIsEditing(false);

  };

  const handleMajorChange = (e) => {
    const { value, checked } = e.target;

    setEditMajoringIn(prevMajoringIn => {

      if (checked) { return value; }

      if (!checked && prevMajoringIn === value) { return ''; }

      return prevMajoringIn;
    });

  };

  const handlePrev = () => {
    if (currentStartupIndex > 0) {
      setCurrentStartupIndex(currentStartupIndex - 1);
    } else {
      setCurrentStartupIndex(startUps.length - 1); // Volver al final
    }

  };

  const handleNext = () => {
    if (currentStartupIndex < startUps.length - 1) {
      setCurrentStartupIndex(currentStartupIndex + 1);

    } else {
      setCurrentStartupIndex(0);
    }

  };

  const handleFollow = async () => {
    const payload = {
      following: userId,
      followingType: 'User'
    };

    const token = localStorage.getItem('token');

    try {

      const response = await fetch('http://localhost:3000/api/users/follow', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (response.ok) {

        setIsFollowing(true);
        setFollowersCount(prev => prev + 1);
        alert(`Ahora sigues a ${profileData.user.name}.`);

      } else {
        const errorData = await response.json();
        alert(`Error al seguir: ${errorData.message}`);

      }

    } catch (error) { console.error('Error de red al seguir:', error); alert('Hubo un error de conexión al intentar seguir.'); }
  };

  const handleUnfollow = async () => {
    const payload = {
      following: userId,          // <-- CLAVE: CORREGIDO a 'following' (nombre del campo en el modelo)
      followingType: 'User'       // <-- El tipo siempre es 'User' en este archivo
    };

    const token = localStorage.getItem('token');

    try {

      const response = await fetch('http://localhost:3000/api/users/unfollow', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        setIsFollowing(false);
        setFollowersCount(prev => prev - 1);
        alert(`Has dejado de seguir a ${profileData.user.name}.`);

      } else { const errorData = await response.json(); alert(`Error al dejar de seguir: ${errorData.message}`); }

    } catch (error) { console.error('Error de red al dejar de seguir:', error); alert('Hubo un error de conexión al intentar dejar de seguir.'); }

  };

  return (

    <div className="profile-container">

      {profileData && (
        <>
          <div className='info-card'>

            <div className="profile-header">

              <div className="profile-picture-container" onClick={handlePictureClick}>

                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  style={{ display: 'none' }}
                  accept="image/*"
                />

                {profilePicture ? (
                  <img src={profilePicture} alt="Foto de perfil" className="profile-picture" />
                ) : (
                  <div className="profile-picture-placeholder"></div>
                )}

              </div>

              <div className="user-info">

                {isEditing ? (

                  <div className='form-group'>
                    <label htmlFor="editName">Nombre:</label>
                    <input
                      type="text"
                      id="editName"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="edit-input"
                      maxLength={50}
                    />
                  </div>

                ) : (
                  <></>
                )}

                {!isOwner ? (
                  <div className='flex'>
                    <h1 className="user-name">{profileData.user.name}</h1>
                    <div className="follow-actions">
                      {isFollowing ? (
                        <button className="unfollow-btn" onClick={handleUnfollow}>Dejar de Seguir</button>
                      ) : (
                        <button className="follow-btn" onClick={handleFollow}>Seguir</button>
                      )}
                    </div>
                  </div>
                ) : (
                <></>)
                }

                <p className="user-field-label">Correo Electrónico:</p>
                <p className="tag user-field-value">{profileData.user.email}</p>

                <p className="user-field-label">Especialidad (Selecciona una):</p>

                {isEditing ? (

                  <div className='form-group'>
                    <div className="category-tags-selection-container">

                      {validMajors.map(major => (

                        <label key={major} className="category-tag-label">

                          <input
                            type="checkbox"
                            value={major}
                            // Comprobación de selección: el valor actual de editMajoringIn debe coincidir con el valor de la opción
                            checked={editMajoringIn === major}
                            // Usar la nueva función de manejo
                            onChange={handleMajorChange}
                            style={{ display: 'none' }}
                          />

                          <span className={`tag-button ${editMajoringIn === major ? 'selected-tag' : ''}`}> {major} </span>

                        </label>
                      ))}

                    </div>

                  </div>
                ) : (
                  <p className="tag user-field-value"> {profileData.user.majoringIn || 'No especificada'} </p>
                )}

                <p className="user-field-label">Acerca de mi:</p>

                {isEditing ? (

                  <div className='form-group'>
                    <textarea
                      className="about-textarea"
                      value={editAbout}
                      onChange={(e) => setEditAbout(e.target.value)}
                      maxLength={500}
                      placeholder='Escribe algo sobre ti...'
                    />
                  </div>

                ) : (
                  <p className="tag user-field-value about-text-display">
                    {profileData.user.about ? profileData.user.about : "Este usuario aún no ha escrito su biografía."}
                  </p>

                )}

                <p className="user-join-date">{formatDate(profileData.user.createdAt)}</p>

                <div className="follow-counts">

                  <span className="count-item">
                    <Link to={`/users/${userId}/followers`} className="follow-link"> {/* Nuevo Link */}
                      <strong>{followersCount}</strong> seguidores
                    </Link>
                  </span>

                  <span className="count-item">
                    <Link to={`/users/${userId}/following`} className="follow-link"> {/* Nuevo Link */}
                      <strong>{followingCount}</strong> seguidos
                    </Link>
                  </span>

                </div>

                {isOwner ? (

                  <div className="profile-actions">

                    {isEditing ? (

                      <>
                        <button className="confirm-btn" onClick={handleSaveProfile}>Confirmar Cambios</button>
                        <button className="unfollow-btn" onClick={handleCancelEdit}>Cancelar</button>
                      </>

                    ) : (

                      <>
                        <button className="edit-btn" onClick={() => navigate('/create-startup')}>Manejar Emprendimientos</button>
                        <button className="edit-btn" onClick={() => setIsEditing(true)}>Editar Perfil</button>
                      </>

                    )}

                  </div>

                ) : (

                  <></>

                )}

              </div>

            </div>

          </div>

          <div className='info-card'>

                <h2 className="section-title">Emprendimientos</h2>
            <div className="profile-startups">

              

              {startUps.length > 0 ? (

                <div className="startup-carousel">

                  {startUps.length > 1 && (<button className="nav-btn prev-btn" onClick={handlePrev}> &lt; </button>)}

                  <div className="startup-card">

                    <div className="startup-profile-picture-container">
                      <img
                        src={`http://localhost:3000${startUps[currentStartupIndex].profilePicture}`}
                        alt={`Foto de perfil de ${startUps[currentStartupIndex].name}`}
                        className="startup-profile-picture"
                      />
                    </div>

                    <Link to={`/startups/${startUps[currentStartupIndex]._id}`}> <h3>{startUps[currentStartupIndex].name}</h3> </Link>
                    <p className="startup-tag-category">Categoría: {startUps[currentStartupIndex].group}</p>
                    <p className="startup-about-text">{startUps[currentStartupIndex].about}</p>
                    <p className="startup-location">Ubicación: {startUps[currentStartupIndex].location}</p>

                  </div>

                  {startUps.length > 1 && (<button className="nav-btn next-btn" onClick={handleNext}> &gt; </button>)}

                </div>

              ) : (
                <p>Este usuario aún no tiene emprendimientos registrados.</p>
              )}
            </div>

          </div>

          <div className='info-card'>

            <div className="profile-posts">

              <h2 className="section-title">Posts de mis Emprendimientos</h2>

              {userPosts && userPosts.length > 0 ? (

                <div className="posts-grid">

                  {userPosts.map(post => (

                    <div key={post._id} className="post-card">

                      {post.bussiness && (

                        <p className="post-startup-link">
                          De: <Link to={`/startups/${post.bussiness._id}`}>{post.bussiness.name}</Link>
                        </p>

                      )}

                      <Link to={`/posts/${post._id}`} className="post-content-link">
                        <h3 className="post-title">{post.name}</h3>
                        <img
                          src={`http://localhost:3000${post.imageURL}`}
                          alt={post.name}
                          className="post-image"
                        />
                      </Link>

                      <p className="post-description">{post.about}</p>
                      <p className="post-date">Publicado el: {formatPostDate(post.createdAt)}</p>

                    </div>
                  ))}

                </div>
              ) : (
                <p>Este usuario aún no ha realizado publicaciones en sus emprendimientos.</p>
              )}
            </div>

          </div>

        </>
      )}
    </div>
  );
};

export default UserProfile;