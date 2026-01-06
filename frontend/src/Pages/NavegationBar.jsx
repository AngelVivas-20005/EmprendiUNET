// components/NavegationBar.jsx
import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import '../Styles/Navegation.css';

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

const Navbar = () => {
  const navigate = useNavigate();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userId, setUserId] = useState(null);
  const [userProfilePicture, setUserProfilePicture] = useState('http://localhost:3000/uploads/default-profile.png');
  const [showDropdown, setShowDropdown] = useState(false);

  useEffect(() => {
      const token = localStorage.getItem('token');
      const storedUserId = localStorage.getItem('userId');
      const storedProfilePicture = localStorage.getItem('imgUrl');

      if (token && storedUserId) {
          setIsLoggedIn(true);
          setUserId(storedUserId);
          setUserProfilePicture(storedProfilePicture ? `http://localhost:3000${storedProfilePicture}` : 'http://localhost:3000/uploads/default-profile.png');
      
      } else {
          setIsLoggedIn(false);
          setUserId(null);
          setUserProfilePicture('http://localhost:3000/uploads/default-profile.png');

      }
  }, []);

  const handleLogout = () => {
      localStorage.removeItem('token');
      localStorage.removeItem('userId');
      localStorage.removeItem('imgUrl');
      setIsLoggedIn(false);
      setUserId(null);
      setUserProfilePicture('http://localhost:3000/uploads/default-profile.png');
      setShowDropdown(false);
      navigate('/login');

  };

  const toggleDropdown = () => { setShowDropdown(!showDropdown); };

  return (
    <nav className="navbar">

      <div className="navbar-container">

        <Link to="/users/home" className="navbar-brand">
          EmprendiUNET
        </Link>

        <div className="nav-links-wrapper">

          <div className="nav-links">

            <Link to="/users/home" className="nav-link">
              <span className="nav-icon">🏠</span> Página Principal
            </Link>

            <Link to="/create-startup" className="nav-link">
              <span className="nav-icon">🚀</span> Manejar Emprendimientos
            </Link>

            <div className="nav-link-with-dropdown">

              <a href={`/users/profile/${userId}`} className="nav-link profile-compact-link" onClick={toggleDropdown}>
                <img src={userProfilePicture} alt="Perfil" className="profile-pic" />
                <span className="profile-name">Mi Cuenta</span>
              </a>

            </div>

            <div className="nav-links-bottom">
              {isLoggedIn ? (

                <button
                  onClick={handleLogout}
                  className="nav-link"
                >
                  <span className="nav-icon">🚪</span> Cerrar Sesión
                </button>
              ) : (

                <>
                  <Link to="/login" className="nav-link"><span className="nav-icon">🔑</span> Iniciar Sesión</Link>
                  <Link to="/register" className="nav-link"><span className="nav-icon">📝</span> Registrarse</Link>
                </>
              )}
            </div>

          </div>

        </div>

      </div>
      
    </nav>
  );
};

export default Navbar;