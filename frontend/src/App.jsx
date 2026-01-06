//Imports necesario para que funcione el Routing y tener varias visualizaciones de forma ordenada
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import RegisterForm from './Basic/RegisterForm.jsx';
import LoginForm from './Basic/LoginForm.jsx';
import UserProfile from './Pages/UserProfile.jsx';
import FollowList from './Pages/FollowList.jsx';
import CreateStartupForm from './Pages/CreateStartUpForm.jsx';
import StartupProfile from './Pages/StartUpProfile.jsx';
import ProtectedRoute from './Pages/ProtectedRoute.jsx';
import PostDetail from './Pages/PostDetail.jsx';
import HomePage from './Pages/HomePage.jsx';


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
          <Route path="users/home" element={<HomePage/>} /> {/*La pagina de informacion del USUARIO*/}
          <Route path="users/profile/:userId" element={<UserProfile />} /> {/*La pagina de informacion del USUARIO*/}
          <Route path="/users/:userId/:type" element={<FollowList />} />
          <Route path="create-startup" element={<CreateStartupForm />} />
          <Route path="startups/:startupId" element={<StartupProfile />} />
          <Route path="/posts/:postId" element={<PostDetail />} />
        </Route>

      </Routes>
    </Router>
  );
}

export default App
