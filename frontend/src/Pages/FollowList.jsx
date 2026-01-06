// FollowList.jsx
import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import '../Styles/FollowList.css';

const FollowList = () => {
    const { userId, type } = useParams(); // 'type' será 'followers' o 'following'
    const [followUsers, setFollowUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const title = type === 'followers' ? 'Seguidores' : 'Seguidos';

    useEffect(() => {
        const fetchFollowList = async () => {
            setLoading(true);
            setError(null);
            try {
                const token = localStorage.getItem('token');
                if (!token) {
                    throw new Error('No autenticado. Por favor, inicia sesión.');
                }

                // Construye la URL de la API dinámicamente según el 'type'
                const response = await fetch(`http://localhost:3000/api/users/${userId}/${type}`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });

                if (!response.ok) {
                    const errorData = await response.json();
                    throw new Error(errorData.message || `Error al cargar la lista de ${type}.`);
                }

                const data = await response.json();
                setFollowUsers(data);

            } catch (err) {
                console.error(`Error al cargar la lista de ${type}:`, err);
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        if (userId && (type === 'followers' || type === 'following')) {
            fetchFollowList();
        } else {
            setLoading(false);
            setError('Ruta inválida para la lista de seguimiento.');
        }

    }, [userId, type]); // Se ejecutará cuando cambien userId o type

    if (loading) {
        return <div className="loading-message">Cargando {title}...</div>;
    }

    if (error) {
        return <div className="error-message">Error: {error}</div>;
    }

    return (
        <div className="profile-container">

            <div className='info-card'>

                <h1>{title}</h1>
                {followUsers.length > 0 ? (
                    <ul className="search-results">
                        {followUsers.map(user => (

                            <li key={user._id} className="search-result-itemd">
                                    <Link 
                                    to={user.type === 'User' ? `/users/profile/${user._id}` : `/startups/${user._id}`} 
                                    className="result-link"
                                    >
                                    <img
                                        src={user.profilePicture ? `http://localhost:3000${user.profilePicture}` : 'http://localhost:3000/uploads/default-profile.png'}
                                        alt={user.name}
                                        className="result-image"
                                    />
                                    <div className="result-info">
                                        <h4>{user.name}</h4>
                                        {user.type === 'User' ? (
                                            <p className="user-detail-line">{user.majoringIn}</p>
                                        ) : (
                                            <>

                                                <p className="startup-group-list">
                                                    {user.group.map((cat, index) => (
                                                        // Se debe devolver un elemento HTML (un <span> es ideal para una etiqueta)
                                                        <span key={`${user._id}-group-${index}`} className="tag">
                                                            {cat}
                                                        </span>
                                                    ))}
                                                </p>

                                                <p className="user-detail-line">{user.location}</p>
                                            </>
                                        )}
                                    </div>
                                    <p className='user-type-badge'>{user.type}</p>

                                </Link>
                            </li>

                        ))}
                    </ul>
                ) : (
                    <p className="no-results-message">
                        Este usuario no tiene {type === 'followers' ? 'seguidores' : 'seguidos'} aún.
                    </p>
                )}

            </div>
        </div>
    );
};

export default FollowList;