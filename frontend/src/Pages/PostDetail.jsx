import React, { useEffect, useState, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import '../Styles/User.css';
import '../Styles/Post.css'

const PostDetail = () => {
    const { postId } = useParams();
    const [postData, setPostData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [commentText, setCommentText] = useState('');
    const [commentImage, setCommentImage] = useState(null);
    const [commentError, setCommentError] = useState(null);
    const fileInputRef = useRef(null);

    const [isLiked, setIsLiked] = useState(false);
    const [likeCount, setLikeCount] = useState(0);
    const loggedInUserId = localStorage.getItem('userId');

    useEffect(() => {

        const fetchPostData = async () => {
            setLoading(true);

            try {

                const token = localStorage.getItem('token');
                const response = await fetch(`http://localhost:3000/api/posts/${postId}`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                if (!response.ok) { throw new Error('Error al cargar el post.'); }

                const data = await response.json();
                setPostData(data);

                if (data.likes) {
                    setLikeCount(data.likes.length);
                    setIsLiked(data.likes.includes(loggedInUserId));
                }
            } catch (err) { console.error(err); 

            } finally { setLoading(false); }
        };

        fetchPostData();

    }, [postId, loggedInUserId]);

    if (loading) {
        return <div className="profile-container">Cargando publicación...</div>;
    }

    if (!postData) {
        return <div className="profile-container">Publicación no encontrada.</div>;
    }

    const handleLike = async () => {

        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`http://localhost:3000/api/posts/${postId}/like`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                }
            });

            if (!response.ok) { throw new Error('Error al dar "me gusta".'); }

            const data = await response.json();
            setLikeCount(data.likes);
            setIsLiked(!isLiked);

        } catch (err) { console.error('Error al dar like:', err); }
    };

    const handleCommentImageChange = (e) => {
        setCommentImage(e.target.files[0]);
    };

    const handleCommentSubmit = async (e) => {
        e.preventDefault();
        setCommentError(null);

        if (!commentText.trim() && !commentImage) {
            setCommentError('El comentario debe tener texto o una imagen.');
            return;
        }

        try {
            const token = localStorage.getItem('token');
            const formData = new FormData();
            formData.append('commentText', commentText);
            if (commentImage) {
                formData.append('image', commentImage);
            }

            const response = await fetch(`http://localhost:3000/api/posts/${postId}/comment`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`
                },
                body: formData
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'Error al enviar el comentario.');
            }

            const updatedPost = await response.json();
            setPostData(updatedPost);
            setCommentText('');
            setCommentImage(null);
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }

        } catch (err) {
            console.error('Error al comentar:', err);
            setCommentError(err.message || 'Error desconocido al enviar el comentario.');
        }
    };

    return (
        // Utilizamos ambas clases para heredar el estilo de contenedor de User.css
        <div className="profile-container post-detail-container">
            {/* ELIMINADO: 'post-card' */}
            <div className='info-card'>
                {/* --- CABECERA DE LA PUBLICACIÓN (post-header-info) --- */}
                <div className="post-header-info"> {/* Reemplaza post-header */}
                    <Link to={`/users/profile/${postData.author._id}`} className="post-author-link">
                        <img
                            src={postData.author.profilePicture ? `http://localhost:3000${postData.author.profilePicture}` : 'http://localhost:3000/uploads/default-profile.png'}
                            alt={postData.author.name}
                            className="post-author-pic-detail" // CLASE CAMBIADA
                        />
                        <div className="author-name-and-time"> {/* NUEVO CONTENEDOR */}
                            <span className="author-name">{postData.author.name}</span> {/* CLASE CAMBIADA */}
                        </div>
                    </Link>
                    {postData.bussiness ? (
                        <span className="post-startup-info">
                            {' '}publicó en <Link to={`/startups/${postData.bussiness._id}`}>{postData.bussiness.name}</Link>
                            <span className="post-timestamp"> el {new Date(postData.createdAt).toLocaleDateString()}</span> {/* FECHA AHORA EN LA CABECERA */}
                        </span>
                    ) :
                        <span className="post-timestamp"> el {new Date(postData.createdAt).toLocaleDateString()}</span>
                    }
                    <div className='category-tags-container'>
                        <p className='tag'>{postData.typeOf}</p>
                    </div>
                </div>

                {/* --- CONTENIDO DE LA PUBLICACIÓN (post-detail-content) --- */}
                <div className="post-detail-content"> {/* NUEVO CONTENEDOR */}
                    <h3 className="post-title">{postData.name}</h3>
                    <p className="post-text">{postData.about}</p>
                    <img
                        src={`http://localhost:3000${postData.imageURL}`}
                        alt={postData.name}
                        className="post-detail-image" // CLASE CAMBIADA
                    />
                    {/* CLASE CAMBIADA (post-description -> post-text) */}
                </div>

                {/* --- SECCIÓN DE INTERACCIÓN (interaction-section) --- */}
                <div className="interaction-section">
                    <button
                        onClick={handleLike}
                        className={`like-button ${isLiked ? 'liked' : ''}`}
                    >
                        {/* Ícono de corazón */}
                        <i className={`fa ${isLiked ? 'fa-heart' : 'fa-heart-o'}`} aria-hidden="true"></i>

                        {/* Texto del botón (Me Gusta) */}
                        <span className="like-text">Me Gusta</span>

                        {/* NUEVO: Contador de likes integrado */}
                        {likeCount > 0 && (
                            <span className="like-count-badge">
                                {likeCount}
                            </span>
                        )}
                    </button>

                    {/* ELIMINAMOS el span anterior que estaba a la derecha */}
                </div>

                {/* ELIMINADO: post-date (ahora está en el header) */}
            </div>
            {/* --- SECCIÓN DE COMENTARIOS (comment-section) --- */}
            <div className='info-card'>
                <div className="comment-section"> {/* Reemplaza comments-section */}
                    <h3>Comentarios</h3>
                    {commentError && <p className="error-message">{commentError}</p>}

                    <form onSubmit={handleCommentSubmit} className="comment-form">

                        <div className="comment-input-group">
                            <textarea
                                value={commentText}
                                onChange={(e) => setCommentText(e.target.value)}
                                placeholder="Escribe un comentario..."
                                className="comment-textarea" // CLASE AÑADIDA
                            />
                        </div>

                        <div className="comment-actions">
                            {commentImage && (
                                <img
                                    src={URL.createObjectURL(commentImage)}
                                    alt="Vista previa de la imagen"
                                    className="comment-image-preview"
                                />
                            )}
                            <label htmlFor="comment-image-upload" className="comment-upload-btn"> {/* CLASE CAMBIADA */}
                                <i className="fas fa-camera"></i> {commentImage ? 'Cambiar imagen' : 'Adjuntar imagen'}
                            </label>
                            <input
                                id="comment-image-upload"
                                type="file"
                                accept="image/*"
                                onChange={handleCommentImageChange}
                                ref={fileInputRef}
                                style={{ display: 'none' }}
                            />
                            <button type="submit" className="comment-submit-btn">Comentar</button> {/* CLASE CAMBIADA */}
                        </div>
                    </form>
                </div>
            </div>

            <div className='info-card'>

                <div className="comments-list"> {/* Reemplaza comment-list */}
                    {postData.comments && postData.comments.length > 0 ? (
                        postData.comments.map(comment => (
                            <div key={comment._id} className="comment-item">
                                <Link to={`/users/profile/${comment.author._id}`}>
                                    <img
                                        src={comment.author.profilePicture ? `http://localhost:3000${comment.author.profilePicture}` : 'http://localhost:3000/uploads/default-profile.png'}
                                        alt={comment.author.name}
                                        className="comment-author-pic"
                                    />
                                    <strong>{comment.author.name}</strong>
                                </Link>
                                <p>{comment.commentText}</p>
                                {comment.imageURL && (
                                    <img
                                        src={`http://localhost:3000${comment.imageURL}`}
                                        alt="Comentario adjunto"
                                        className="comment-image"
                                    />
                                )}
                                <span className="comment-date">{new Date(comment.createdAt).toLocaleDateString()}</span>
                            </div>
                        ))
                    ) : (
                        <p>Sé el primero en comentar.</p>
                    )}
                </div>
            </div>
        </div>

    );
};

export default PostDetail;