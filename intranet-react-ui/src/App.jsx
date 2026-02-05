import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Home from "./pages/Home.jsx";
import { getUser } from "./auth";
import IntranetApp from "./pages/IntranetApp";
import News from "./pages/News";




function ProtectedRoute({ children }) {
  const user = getUser();
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/home" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route
          path="/home"
          element={
            <ProtectedRoute>
              <Home />
            </ProtectedRoute>
          }
        />
       {/* <Route path="*" element={<Navigate to="/home" replace />} /> */}
       <Route path="/app" element={<IntranetApp />} />
       <Route path="/news" element={<News />} />
      </Routes>
    </BrowserRouter>
  );
}























// import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
// import Login from "./pages/Login.jsx";
// import Home from "./pages/Home.jsx";
// import Register from "./pages/Register";

// function RequireAuth({ children }) {
//   const token = localStorage.getItem("token");
//   return token ? children : <Navigate to="/" replace />;
// }

// export default function App() {
//   return (
//     <BrowserRouter>
//       <Routes>
//         <Route path="/" element={<Login />} />
//         <Route path="/register" element={<Register />} />
//         <Route
//           path="/home"
//           element={
//             <RequireAuth>
//               <Home />
//             </RequireAuth>
//           }
//         />
//       </Routes>
//     </BrowserRouter>
//   );
// }

