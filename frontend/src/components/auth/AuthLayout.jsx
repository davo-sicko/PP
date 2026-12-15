import { Link } from 'react-router-dom';
import { MessageCircle, Music2, Play } from 'lucide-react';
import Brand from '../Brand';

export default function AuthLayout({ title, description, children, footer }) {
  return <main className="auth-page">
    <div className="auth-glow" aria-hidden="true" />
    <section className="auth-story" aria-label="Возможности LOCO">
      <Link to="/" className="auth-story-brand"><Brand /></Link>
      <div className="auth-story-content">
        <span className="auth-eyebrow">ТВОЁ ПРОСТРАНСТВО</span>
        <h1>Будь на связи.<br /><span>Оставайся собой.</span></h1>
        <p>Друзья, разговоры и то, что вдохновляет, встречаются здесь.</p>
        <div className="auth-preview" aria-label="Возможности платформы">
          <div className="auth-preview-top"><span className="auth-preview-dot" /> Сейчас в LOCO <span className="auth-preview-live">● Онлайн</span></div>
          <div className="auth-preview-row"><span className="auth-preview-icon"><MessageCircle size={18} /></span><span><strong>Общение</strong><small>Пиши и оставайся рядом</small></span><span>↗</span></div>
          <div className="auth-preview-row"><span className="auth-preview-icon"><Music2 size={18} /></span><span><strong>Музыка</strong><small>Собирай свой плейлист</small></span><span>↗</span></div>
          <div className="auth-preview-row"><span className="auth-preview-icon"><Play size={18} /></span><span><strong>Моменты</strong><small>Делись тем, что нравится</small></span><span>↗</span></div>
        </div>
      </div>
      <small>LOCO · Общайся. Создавай. Будь в движении.</small>
    </section>
    <section className="auth-form-side"><div className="auth-card">
      <div className="auth-mobile-brand"><Brand /></div>
      <span className="auth-card-kicker">LOCO / НАЧАЛО</span>
      <h2>{title}</h2><p className="auth-card-description">{description}</p>
      {children}
      <div className="auth-footer">{footer}</div>
    </div></section>
  </main>;
}
