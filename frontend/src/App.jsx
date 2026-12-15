import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import PrivateRoute from './components/auth/PrivateRoute';
import MainLayout from './components/layout/MainLayout';

// Страницы (проверьте, чтобы все файлы существовали в папке pages)
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import HomePage from './pages/HomePage';
import ProfilePage from './pages/ProfilePage';
import MusicPage from './pages/MusicPage';
import MessagesPage from './pages/MessagesPage';
import VideoPage from './pages/VideoPage';
import ImagesPage from './pages/ImagesPage';
import NewsPage from './pages/NewsPage';
import SearchPage from './pages/SearchPage';
import NotificationsPage from './pages/NotificationsPage';
import PlaylistPage from './pages/PlaylistPage';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Публичные маршруты */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Защищенные маршруты (обернуты в PrivateRoute и MainLayout) */}
        <Route element={<PrivateRoute />}>
          <Route element={<MainLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/messages" element={<MessagesPage />} />
            <Route path="/music" element={<MusicPage />} />
            <Route path="/music/playlists/:id" element={<PlaylistPage />} />
            <Route path="/video" element={<VideoPage />} />
            <Route path="/images" element={<ImagesPage />} />
            <Route path="/news" element={<NewsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/profile/:id" element={<ProfilePage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
          </Route>
        </Route>
        
        {/* Если путь не найден — на главную */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
