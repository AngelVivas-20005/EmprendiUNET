import React, { useEffect, useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import '../Styles/User.css';
import '../Styles/Home.css';

// Renombrar la constante para evitar confusión con variables de estado
const postTypes = ['Evento', 'Nuevo Producto', 'Oferta']; 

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

const HomePage = () => {

    const navigate = useNavigate();
    const loggedInUserId = localStorage.getItem('userId');
    const [loadingFeed, setLoadingFeed] = useState(true);

    const [searchTerm, setSearchTerm] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [loadingSearch, setLoadingSearch] = useState(false);
    const [feedPosts, setFeedPosts] = useState([]);
    
    // Estados del Post Simple (corregidos y completados)
    const [postContent, setPostContent] = useState('');
    const [postImage, setPostImage] = useState(null);
    const [userStartups, setUserStartups] = useState([]);
    const [selectedStartup, setSelectedStartup] = useState('');
    const [postName, setPostName] = useState('');
    const [postError, setPostError] = useState(null);
    const [showCreatePostForm, setShowCreatePostForm] = useState(false);
    
    // ** CORRECCIÓN CLAVE: Estado para el tipo de post simple **
    const [postTypeOf, setPostTypeOf] = useState('');

    const fileInputRef = useRef(null);

    useEffect(() => {
        const delayDebounceFn = setTimeout(() => {
            if (searchTerm.trim()) {
                searchBackend(searchTerm);
            } else { setSearchResults([]); }
        }, 200);

        return () => clearTimeout(delayDebounceFn);
    }, [searchTerm]);

    const searchBackend = async (term) => {
        setLoadingSearch(true);
        try {
            const token = localStorage.getItem('token');
            if (!token) { return; }
            const response = await fetch(`http://localhost:3000/api/search?query=${encodeURIComponent(term)}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (!response.ok) { const errorData = await response.json(); throw new Error(errorData.message || 'Error en la búsqueda.'); }
            const data = await response.json();
            setSearchResults(data.results);
        } catch (err) {
            console.error('Error al realizar la búsqueda:', err); setSearchResults([]);
        } finally { setLoadingSearch(false); }
    };

    // ELIMINADA: La función `handleSubmit` antigua que usaba variables no definidas.

    const handleSearchInputChange = (e) => {
        setSearchTerm(e.target.value);
    };

    useEffect(() => {
        if (loggedInUserId) {
            fetchFeedPosts();
            fetchUserStartups();
        } else {
            setLoadingFeed(false);
        }
    }, [loggedInUserId]);

    const fetchFeedPosts = async () => {
        setLoadingFeed(true);

        try {
            const token = localStorage.getItem('token');
            if (!token) { setLoadingFeed(false); return; }
            const response = await fetch('http://localhost:3000/api/posts/feed', {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (!response.ok) { const errorData = await response.json(); throw new Error(errorData.message || 'Error al cargar el feed de posts.'); }

            const data = await response.json();
            setFeedPosts(data);

        } catch (err) {
            console.error('Error al cargar el feed:', err);

        } finally { setLoadingFeed(false); }
    };

    const fetchUserStartups = async () => {

        try {
            const token = localStorage.getItem('token');
            if (!token || !loggedInUserId) return;

            const response = await fetch(`http://localhost:3000/api/users/profile/${loggedInUserId}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (!response.ok) { throw new Error('Error al cargar los emprendimientos del usuario.'); }
            const data = await response.json();
            setUserStartups(data.startup);

        } catch (err) { console.error('Error al obtener los emprendimientos del usuario:', err); }

    };

    // ** CORRECCIÓN CLAVE: Lógica simplificada para selección única **
    const handlePostTypeChange = (e) => {
        const { value, checked } = e.target;

        // Si se marca, establece el valor. Si ya estaba marcado y se desmarca, lo limpia.
        if (checked) {
            setPostTypeOf(value);
        } else if (postTypeOf === value) {
            setPostTypeOf('');
        }
        console.log(value)
    };

    const handleImageChange = (e) => { setPostImage(e.target.files[0]); };

    const handleSubmitPost = async (e) => {
        e.preventDefault();
        setPostError(null);

        // Validación
        if (!postName.trim() || !postContent.trim() || !postTypeOf.trim()) {
            setPostError('Debes completar el título, la descripción y seleccionar un tipo de publicación.');
            return;
        }

        const formData = new FormData();
        formData.append('name', postName);
        formData.append('about', postContent);
        // ** CORRECCIÓN: Usamos el estado correcto y el campo correcto ('typeOf' en lugar de 'type') **
        formData.append('type', postTypeOf); 

        if (postImage) { formData.append('image', postImage); }
        if (selectedStartup) { formData.append('bussiness', selectedStartup); }

        try {
            const token = localStorage.getItem('token');
            if (!token) {
                setPostError('Debes iniciar sesión para crear publicaciones.');
                return;
            }

            const response = await fetch('http://localhost:3000/api/posts', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` },
                body: formData,
            });

            if (!response.ok) { const errorData = await response.json(); throw new Error(errorData.message || 'Error al crear la publicación.'); }

            // Limpieza de estados al éxito
            setPostName('');
            setPostContent('');
            setPostImage(null);
            setSelectedStartup('');
            setPostTypeOf(''); // Limpiar el tipo
            if (fileInputRef.current) { fileInputRef.current.value = ''; }
            setShowCreatePostForm(false);

            await fetchFeedPosts();

            alert('¡Publicación creada exitosamente!');

        } catch (err) { console.error('Error al crear el post:', err); setPostError(err.message || 'Error desconocido al crear la publicación.'); }
    };

    return (
        <div className="home-page-container">

            <div className='info-card'>

                {loggedInUserId && (

                    <div className="create-post-toggle">
                        <button
                            onClick={() => setShowCreatePostForm(!showCreatePostForm)}
                            className="toggle-post-form-btn"
                        >
                            {showCreatePostForm ? 'Cancelar Publicación' : 'Crear Nueva Publicación'}
                        </button>
                    </div>

                )}

                {showCreatePostForm && loggedInUserId && (

                    <div className="create-post-section">

                        <h2>Crear Nueva Publicación</h2>

                        {postError && <p className="error-message">{postError}</p>}

                        <form onSubmit={handleSubmitPost} className="create-post-form">

                            <input
                                type="text"
                                placeholder="Título de la publicación"
                                value={postName}
                                onChange={(e) => setPostName(e.target.value)}
                                className="post-input"
                                required
                            />

                            <div className="category-tags-container">
                                {postTypes.map(cat => (

                                    <label key={cat} className="category-tag-label">

                                        <input
                                            type="checkbox"
                                            value={cat}
                                            checked={postTypeOf === cat} // <-- CORREGIDO
                                            onChange={handlePostTypeChange}
                                            style={{ display: 'none' }}
                                        />

                                        <span className={`tag-button ${postTypeOf === cat ? 'selected-tag' : ''}`}> {cat} </span> {/* <-- CORREGIDO */}

                                    </label>

                                ))}
                            </div>

                            <textarea
                                placeholder="¿Qué quieres compartir?"
                                value={postContent}
                                onChange={(e) => setPostContent(e.target.value)}
                                className="post-textarea"
                                rows="4"
                                required
                            />

                            <div className="post-options">

                                <label htmlFor="post-image" className="image-upload-label">
                                    {postImage ? `Imagen seleccionada: ${postImage.name}` : 'Seleccionar Imagen'}
                                </label>

                                <input
                                    id="post-image"
                                    type="file"
                                    accept="image/*"
                                    onChange={handleImageChange}
                                    ref={fileInputRef}
                                    style={{ display: 'none' }}
                                />

                                {userStartups.length > 0 ? (

                                    <select
                                        value={selectedStartup}
                                        onChange={(e) => setSelectedStartup(e.target.value)}
                                        className="startup-select"
                                    >
                                        <option value="">Post personal (sin emprendimiento)</option>
                                        {userStartups.map(startup => (
                                            <option key={startup._id} value={startup._id}>
                                                {startup.name}
                                            </option>
                                        ))}
                                    </select>

                                ) : (

                                    <p className="no-startups-message">
                                        No tienes emprendimientos registrados.
                                        <Link to="/create-startup">Crea uno aquí</Link> para poder publicar en él, o haz un post personal.
                                    </p>

                                )}
                            </div>

                            <button type="submit" className="submit-post-btn">Publicar</button>

                        </form>

                    </div>

                )}

            </div>

            <div className="feed-section">

                <h2>Publicaciones Recientes</h2>

                {loadingFeed ? (
                    <div className="loading-message">Cargando publicaciones...</div>
                ) : feedPosts.length > 0 ? (

                    <div className="posts-grid">
                        {feedPosts.map(post => (

                            <div key={post._id} className="post-card">

                                <div className="post-header">

                                    <Link to={`/users/profile/${post.author._id}`} className="post-author-link">
                                        <img
                                            src={post.author.profilePicture ? `http://localhost:3000${post.author.profilePicture}` : 'http://localhost:3000/uploads/default-profile.png'}
                                            alt={post.author.name}
                                            className="post-author-pic"
                                        />
                                        <span className="post-author-name">{post.author.name}</span>
                                    </Link>

                                    {post.bussiness && (
                                        <span className="post-startup-info">
                                            {' '}publicó en <Link to={`/startups/${post.bussiness._id}`}>{post.bussiness.name}</Link>
                                        </span>
                                    )}
                                </div>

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
                    <p className="no-posts-message">Aún no hay publicaciones en tu feed. Sigue a más usuarios o crea tu propio emprendimiento para ver contenido aquí.</p>
                )}
            </div>
        </div>
    );
};

export default HomePage;