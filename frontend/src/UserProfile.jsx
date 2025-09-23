import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import './User.css';

{/*Nos ayuda para escribir la fecha de creacion del usuario de mejor forma (utilizamos UTC para corregir errores en horarios de guardado ya que guarda con otra zona horaria en la DB)*/ }
const formatDate = (dateString) => {
  const date = new Date(dateString);
  const day = date.getUTCDate();
  const year = date.getUTCFullYear();
  {/*El mes lo guarda con un numero del 0 al 11 entonces usamos un array para la parte en letra*/ }
  const monthNames = [
    "enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"
  ];
  const month = monthNames[date.getUTCMonth()];
  return `Se unió el ${day} de ${month} del ${year}`;
};

const UserProfile = () => {

  {/*Variables que ayudan con los estados y la informacion que se ingresa*/ }
  {/**/ }
  const { userId } = useParams();
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const [profileData, setProfileData] = useState(null);
  const [startUps, setStartUps] = useState([]);
  const [userPosts, setUserPosts] = useState([]);
  const [currentStartupIndex, setCurrentStartupIndex] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [followingList, setFollowingList] = useState([]);
  const [searchResults, setSearchResults] = useState([]);
  const [isEditingAbout, setIsEditingAbout] = useState(false);
  const [aboutText, setAboutText] = useState('');
  const [profilePicture, setProfilePicture] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const fileInputRef = useRef(null); // <-- Referencia al input de archivo

  const loggedInUserId = localStorage.getItem('userId');
  const isOwner = loggedInUserId === userId;
  const [isFollowing, setIsFollowing] = useState(false);
  const [followersCount, setFollowersCount] = useState(0); // <-- Nuevo estado
  const [followingCount, setFollowingCount] = useState(0);

  //useEffect la llama para cargar los datos iniciales o actualizar los datos
  useEffect(() => {
    fetchUserProfile();
  }, [userId, loggedInUserId]);

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      if (searchTerm.trim()) { // Solo busca si hay algo escrito
        searchBackend(searchTerm);
      } else {
        setSearchResults([]); // Limpiar resultados si el input está vacío
      }
    }, 50); // Espera 500ms después de que el usuario deja de escribir

    return () => clearTimeout(delayDebounceFn);
  }, [searchTerm]);

  const searchBackend = async (term) => {

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        return;
      }

      const response = await fetch(`http://localhost:3000/api/search?query=${encodeURIComponent(term)}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Error en la búsqueda.');
      }

      const data = await response.json();
      setSearchResults(data.results);

    } catch (err) {
      console.error('Error al realizar la búsqueda:', err);
      setSearchResults([]);
    }
  };


  {/*La funcion que pide la informacion del usuario*/ }
  const fetchUserProfile = async () => {

    {/*Si no consigue usuario no pone el mensaje de cargando*/ }
    if (!userId) {
      setLoading(false);
      return;
    }

    try {
      {/*Aqui hace el fecth que activa la pedida de datos sobre el user en la DB (gracias al id guardado en el login) para mostrar todo lo relacionado al mismo(info de usuario, emprendimientos y posts)*/ }
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:3000/api/users/profile/${userId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!response.ok) {
        throw new Error('Error al cargar el perfil.');
      }

      {/*Lo que llega del backend lo guarda en data para distribuirlo de manera mas comoda segun necesario*/ }
      const data = await response.json();
      setProfileData(data);
      setAboutText(data.user.about);
      setStartUps(data.startup);
      setUserPosts(data.post);
      setIsFollowing(data.isFollowing);
      setFollowingList(data.followingList);
      setFollowersCount(data.followersCount);
      setFollowingCount(data.followingCount);

      if (data.user.profilePicture) {
        // Construye la URL completa usando la dirección de tu backend
        const fullImageUrl = `http://localhost:3000${data.user.profilePicture}`;
        setProfilePicture(fullImageUrl);
      } else {
        setProfilePicture(''); // Si no hay imagen, asegúrate de que esté vacío
      }

    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handlePictureClick = () => {
    fileInputRef.current.click();
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      setProfilePicture(URL.createObjectURL(file)); // Muestra la vista previa
    }
  };

  const handleInputChange = (e) => {
    setSearchTerm(e.target.value);
  };

  {/*Cuando se le da al boton confirmar cambios hace un PATCH en el backend sobreescribiendo los datos, actualizando el user y refrescando la informacion*/ }
  const handleSaveProfile = async () => {
    try {
      const token = localStorage.getItem('token');
      const formData = new FormData();

      // Si se seleccionó una imagen, la agrega al FormData
      if (selectedFile) {
        formData.append('profilePicture', selectedFile);
      }

      // Agrega el texto de la biografía si se modificó
      if (aboutText !== profileData.user.about) {
        formData.append('about', aboutText);
      }

      const response = await fetch(`http://localhost:3000/api/users/profile/${userId}`, {
        method: 'PATCH',
        headers: {
          // ¡Importante! No agregues 'Content-Type': 'application/json'
          // cuando usas FormData, el navegador lo configura solo.
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      if (!response.ok) {
        throw new Error('Error al actualizar el perfil.');
      }

      await fetchUserProfile(); // Recarga el perfil
      setIsEditingAbout(false);
    } catch (err) {
      console.error(err);
    }
  };

  {/* Evento para pasar al siguiente emprendimiento */ }
  const handleNext = () => {

    if (currentStartupIndex < startUps.length - 1) {
      setCurrentStartupIndex(currentStartupIndex + 1);
    } else {
      setCurrentStartupIndex(0); // Volver al inicio
    }
  };

  {/* Evento para volver al emprendimiento pasado*/ }
  const handlePrev = () => {

    if (currentStartupIndex > 0) {
      setCurrentStartupIndex(currentStartupIndex - 1);
    } else {
      setCurrentStartupIndex(startUps.length - 1); // Volver al final
    }
  };

  {/*Limpia el token de la sesion activa y regresa al login */ }
  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('userId');
    navigate('/login');
  };

  const handleFollow = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:3000/api/users/${userId}/follow`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Error al seguir usuario.');
      }
      setIsFollowing(true); // Actualiza el estado localmente
      alert('¡Usuario seguido exitosamente!');
    } catch (err) {
      console.error('Error al seguir:', err);
    }
  };

  const handleUnfollow = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:3000/api/users/${userId}/follow`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Error al dejar de seguir usuario.');
      }
      setIsFollowing(false); // Actualiza el estado localmente
      alert('¡Has dejado de seguir a este usuario!');
    } catch (err) {
      console.error('Error al dejar de seguir:', err);
    }
  };

  {/*Segun la variable y las operaciones muestra mensajes que pueden ser utiles en el debug (por los momentos me han ayudado)*/ }
  if (loading) {
    return <div>Cargando perfil...</div>;
  }

  if (!profileData) {
    return <div>No se pudo cargar el perfil del usuario.</div>;
  }

  return (
    <div className="profile-container">

      <div className="search-container">
        <h1>Buscar</h1>
        <div className="search-input-group">
          <input
            type="text"
            placeholder="Buscar usuarios o emprendimientos..."
            value={searchTerm}
            onChange={handleInputChange}
            className="search-input"
          />
        </div>


        <div className="search-results">
          {searchResults.length > 0 ? (
            <ul>
              {searchResults.map(item => (
                <li key={item._id} className="search-result-item">
                  {/* Ejemplo de cómo mostrar los resultados */}
                  {item.type === 'User' ? (
                    <Link to={`/users/profile/${item._id}`} className="result-link">
                      <img src={item.profilePicture ? `http://localhost:3000${item.profilePicture}` : 'http://localhost:3000/uploads/default-profile.png'} alt={item.name} className="result-image" />
                      <div className="result-info">
                        <h4>{item.name}</h4>
                        <p>{item.email}</p>
                        <p className="result-type">Usuario</p>
                      </div>
                    </Link>
                  ) : (item.type === 'Startup' ? (
                    <Link to={`/startups/${item._id}`} className="result-link">
                      {/* Si tienes una imagen de startup, la muestras aquí */}
                      <div className="result-info">
                        <h4>{item.name}</h4>
                        <p>{item.group} - {item.location}</p>
                        <p className="result-type">Emprendimiento</p>
                      </div>
                    </Link>
                  ) : (
                    <div className="result-info">
                      <h4>{item.name}</h4>
                      <p>Tipo desconocido</p>
                    </div>
                  ))}
                </li>
              ))}
            </ul>
          ) : (
            !loading && searchTerm.trim() && <p className="no-results-message">No se encontraron resultados que coincidan.</p>
          )}
        </div>
      </div>

      {profileData && (
        <>
          <div className="profile-header">
            <div className="profile-picture-container" onClick={isEditingAbout ? handlePictureClick : null}>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                style={{ display: 'none' }}
                accept="image/*"
              />
              {/* Usa el estado `profilePicture` directamente aquí */}
              {profilePicture ? (
                <img src={profilePicture} alt="Foto de perfil" className="profile-picture" />
              ) : (
                <div className="profile-picture-placeholder"></div>
              )}
            </div>

            <div className="user-info">

              <h1 className="user-name">{profileData.user.name}</h1>
              <p className="user-email">{profileData.user.email}</p>
              <p className="user-major">Especialidad: {profileData.user.majoringIn}</p>
              <p className="user-join-date">{formatDate(profileData.user.createdAt)}</p>

              {/* NUEVOS ELEMENTOS PARA MOSTRAR CONTEOS */}
              <div className="follow-counts">
                {/* MODIFICAR ESTAS LÍNEAS PARA ENLACES */}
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

                  <button className="add-startup-btn" onClick={() => navigate('/create-startup')}>Manejar Emprendimientos</button>
                  <button className="edit-profile-btn" onClick={() => setIsEditingAbout(true)}>Editar Perfil</button>
                  <button className="logout-btn" onClick={handleLogout}>Cerrar Sesión</button>

                </div>
              ) : (
                <div className="follow-actions">
                  {isFollowing ? (
                    <button className="unfollow-btn" onClick={handleUnfollow}>Dejar de Seguir</button>
                  ) : (
                    <button className="follow-btn" onClick={handleFollow}>Seguir</button>
                  )}
                </div>

              )}

            </div>
          </div>

          <div className="profile-about">

            <h2 className="section-title">Acerca de mí</h2>

            {isEditingAbout ? (

              <div>
                <textarea className="about-textarea" value={aboutText} onChange={(e) => setAboutText(e.target.value)} maxLength={500} />
                <button className="confirm-btn" onClick={handleSaveProfile}>Confirmar Cambios</button>
              </div>

            ) : (

              <p className="about-text"> {profileData.user.about} </p>

            )}
          </div>

          <div className="profile-startups">

            <h2 className="section-title">Emprendimientos</h2>

            {startUps.length > 0 ? (

              <div className="startup-carousel">

                {startUps.length > 1 && (<button className="nav-btn prev-btn" onClick={handlePrev}> &lt; </button>)}

                <div className="startup-card">
                  {/* El nombre del emprendimiento ahora es un enlace */}
                  <Link to={`/startups/${startUps[currentStartupIndex]._id}`}>
                    <h3>{startUps[currentStartupIndex].name}</h3>
                  </Link>
                  <p>Categoría: {startUps[currentStartupIndex].group}</p>
                  <p>{startUps[currentStartupIndex].about}</p>
                  <p>Ubicación: {startUps[currentStartupIndex].location}</p>
                </div>

                {startUps.length > 1 && (<button className="nav-btn next-btn" onClick={handleNext}> &gt; </button>)}

              </div>
            ) : (
              <p>Este usuario aún no tiene emprendimientos registrados.</p>
            )}
          </div>

          <div className="profile-posts">
            <h2 className="section-title">Posts de mis Emprendimientos</h2>
            {userPosts && userPosts.length > 0 ? (
              <div className="posts-grid">
                {userPosts.map(post => (
                  <div key={post._id} className="post-card">
                    <h4>{post.name}</h4>
                    {/* Si `bussiness` está populado, muestra el nombre y enlace del emprendimiento */}
                    {post.bussiness && (
                      <p className="post-startup-link">
                        De: <Link to={`/startups/${post.bussiness._id}`}>{post.bussiness.name}</Link>
                      </p>
                    )}
                    <img
                      src={`http://localhost:3000${post.imageURL}`}
                      alt={post.name}
                      className="post-image"
                    />
                    <p className="post-description">{post.about}</p>
                    <p className="post-date">Publicado el: {new Date(post.createdAt).toLocaleDateString()}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p>Este usuario aún no ha realizado publicaciones en sus emprendimientos.</p>
            )}
          </div>



        </>
      )}
    </div>
  );
};

export default UserProfile;