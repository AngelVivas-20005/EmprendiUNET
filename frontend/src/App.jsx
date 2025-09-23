//Imports necesario para que funcione el Routing y tener varias visualizaciones de forma ordenada
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import RegisterForm from './RegisterForm.jsx';
import LoginForm from './LoginForm.jsx';
import UserProfile from './UserProfile.jsx';
import FollowList from './FollowList.jsx';
import CreateStartupForm from './CreateStartUpForm.jsx';
import StartupProfile from './StartUpProfile.jsx';
import ProtectedRoute from './ProtectedRoute.jsx';


//La funcion principal de la aplicacion
function App() {
  return (
    //El tag que encierra las rutas a usar
    <Router>
      {/*Aqui definimos que hace cada ruta*/}
      <Routes>
        <Route path="/welcome" element={<h1>Página de Inicio</h1>} /> {/*La pagina PRINCIPAL (La hago de ultima)*/}
        <Route path="/register" element={<RegisterForm />} /> {/*La pagina de registro de usuario*/}
        <Route path="/login" element={<LoginForm />} /> {/*La pagina de inicio de sesion*/}

        <Route path="/" element={<ProtectedRoute />}>
          <Route path="users/profile/:userId" element={<UserProfile />} /> {/*La pagina de informacion del USUARIO*/}
          <Route path="/users/:userId/:type" element={<FollowList />} />
          <Route path="create-startup" element={<CreateStartupForm />} />
          <Route path="startups/:startupId" element={<StartupProfile />} />
        </Route>

      </Routes>
    </Router>
  );
}

export default App
