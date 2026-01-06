import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import '../Styles/SearchBar.css'; 

const SearchBar = () => {

    const [searchTerm, setSearchTerm] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [loadingSearch, setLoadingSearch] = useState(false);

    useEffect(() => {
        const delayDebounceFn = setTimeout(() => {
            if (searchTerm.trim()) {
                searchBackend(searchTerm);
            } else {
                setSearchResults([]);
            }
        }, 300);

        return () => clearTimeout(delayDebounceFn);
    }, [searchTerm]);

    const searchBackend = async (term) => {
        setLoadingSearch(true);

        try {
            const token = localStorage.getItem('token');
            if (!token) { return; } 
            const response = await fetch(`http://localhost:3000/api/users/search?query=${encodeURIComponent(term)}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'Error en la búsqueda.');
            }

            const data = await response.json();
            setSearchResults(data.results);

        } catch (err) { console.error('Error al realizar la búsqueda:', err); setSearchResults([]);

        } finally { setLoadingSearch(false); }
    };

    const handleSearchInputChange = (e) => {
        setSearchTerm(e.target.value);
    };

    return (
        
        <div className="right-panel-content"> 

            <div className="search-container">

                <input
                    type="text"
                    placeholder="Buscar usuarios o emprendimientos..."
                    value={searchTerm}
                    onChange={handleSearchInputChange}
                    className="search-input"
                />
                
                {loadingSearch && <p className="loading-message">Buscando...</p>}
                {searchResults.length > 0 && searchTerm.length > 0 && (

                    <div className="search-results-dropdown"> 
                        <ul className="search-result-item"> 

                            {searchResults.map(item => (
                                <li 
                                    key={item._id} 
                                    className="result-item" 
                                    onClick={() => {
                                        setSearchTerm(''); 
                                        setSearchResults([]); 
                                    }}
                                >
                                    {item.type === 'User' ? (

                                        <Link to={`/users/profile/${item._id}`} className="result-link">
                                            <img src={item.profilePicture ? `http://localhost:3000${item.profilePicture}` : 'http://localhost:3000/uploads/default-profile.png'} alt={item.name} className="result-image" />
                                            
                                            <div className="result-info">
                                                <h4>{item.name}</h4>
                                                <p>{item.majoringIn}</p>
                                                <span className="result-type user-badge">Usuario</span> 
                                            </div>

                                        </Link>

                                    ) : (
                                        <Link to={`/startups/${item._id}`} className="result-link">

                                            <img src={item.profilePicture ? `http://localhost:3000${item.profilePicture}` : 'http://localhost:3000/uploads/default-startup.png'} alt={item.name} className="result-image" /> 
                                            
                                            <div className="result-info">
                                                <h4>{item.name}</h4>
                                                <p>{item.location}</p>
                                                <span className="result-type startup-badge">Emprendimiento</span> 
                                            </div>

                                        </Link>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </div>
        </div>
    );
};

export default SearchBar;