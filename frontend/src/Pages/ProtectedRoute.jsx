import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import Navbar from './NavegationBar.jsx';
import SearchBar from './SearchBar.jsx';

const ProtectedRoute = ({ children }) => {
    const token = localStorage.getItem('token');
    const userId = localStorage.getItem('userId');

    if (!token || !userId) {
        return <Navigate to="/login" replace />;
    }

    return (

        <div className="app-layout-three-col">
            
            <Navbar />
            
            <main className="content-area">
                {children ? children : <Outlet />} 
            </main>
            
            <aside className="right-panel">
                <SearchBar />
            </aside>
            
        </div>
    );
};

export default ProtectedRoute;