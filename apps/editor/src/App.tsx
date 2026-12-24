import { Route, Routes } from "react-router";
import EditorPage from "./editor/EditorPage";
import Dashboard from "./pages/Dashboard";
import Messages from "./pages/Messages";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";
import Register from "./pages/Register";
import TryDemo from "./pages/TryDemo";
import UploadPage from "./pages/UploadPage";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Dashboard />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/try" element={<TryDemo />} />
      <Route path="/sites/:id/edit" element={<EditorPage />} />
      <Route path="/sites/:id/messages" element={<Messages />} />
      <Route path="/sites/:id/upload" element={<UploadPage />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
