import React, { useEffect, useState } from 'react';
import { KeyRound, LogIn, LogOut, X } from 'lucide-react';
import {
  AuthSession,
  BackendHealth,
  loginJwtUser,
  registerJwtUser,
  saveStoredSession,
} from '../api/backendClient';

interface AuthBannerProps {
  session: AuthSession | null;
  health: BackendHealth | null;
  onSessionChange: (session: AuthSession | null) => void;
  /** Incrémenté par le parent pour forcer l'ouverture de la fenêtre de connexion
   *  (ex. quand une action de jeu exige d'être connecté). */
  openRequestId?: number;
}

export const AuthBanner: React.FC<AuthBannerProps> = ({
  session,
  health,
  onSessionChange,
  openRequestId,
}) => {
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    if (openRequestId) setShowModal(true);
  }, [openRequestId]);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const nextSession =
        mode === 'register'
          ? await registerJwtUser(username, email, password)
          : await loginJwtUser(username, password);
      onSessionChange(nextSession);
      setShowModal(false);
      setPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur d’authentification.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    saveStoredSession(null);
    onSessionChange(null);
  };

  return (
    <>
      {session ? (
        <button
          type="button"
          className="ergo-nav-btn"
          style={{ color: '#fda4af' }}
          onClick={handleLogout}
        >
          <LogOut size={16} aria-hidden="true" />
          <span>Déconnexion ({session.username})</span>
        </button>
      ) : (
        <button
          type="button"
          className="ergo-nav-btn"
          disabled={!health}
          onClick={() => setShowModal(true)}
          title={
            health
              ? 'Se connecter ou créer un compte JWT'
              : 'Démarrez FastAPI pour activer la connexion JWT'
          }
        >
          <LogIn size={16} aria-hidden="true" />
          <span>Connexion</span>
        </button>
      )}

      {showModal && (
        <div
          className="casino-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowModal(false);
          }}
        >
          <div className="casino-modal">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 id="auth-modal-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <KeyRound size={18} color="#facc15" aria-hidden="true" />
                Connexion / Compte
              </h3>
              <button
                type="button"
                className="btn-ghost"
                aria-label="Fermer la fenêtre de connexion"
                onClick={() => setShowModal(false)}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <div className="level-switcher" role="group" aria-label="Choisir connexion ou inscription" style={{ marginTop: '0.85rem' }}>
              <button
                type="button"
                className="level-chip"
                aria-pressed={mode === 'login'}
                onClick={() => setMode('login')}
              >
                Se connecter
              </button>
              <button
                type="button"
                className="level-chip"
                aria-pressed={mode === 'register'}
                onClick={() => setMode('register')}
              >
                Créer un compte
              </button>
            </div>

            <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '0.75rem', marginTop: '0.75rem' }}>
              <label style={{ display: 'grid', gap: '0.25rem', fontSize: '0.85rem' }}>
                Nom d’utilisateur
                <input
                  required
                  minLength={3}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  style={{
                    minHeight: '42px',
                    padding: '0.5rem 0.75rem',
                    borderRadius: '8px',
                    border: '1px solid var(--border-subtle)',
                    background: 'rgba(0,0,0,0.35)',
                    color: 'var(--text-primary)',
                  }}
                />
              </label>

              {mode === 'register' && (
                <label style={{ display: 'grid', gap: '0.25rem', fontSize: '0.85rem' }}>
                  Email
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    style={{
                      minHeight: '42px',
                      padding: '0.5rem 0.75rem',
                      borderRadius: '8px',
                      border: '1px solid var(--border-subtle)',
                      background: 'rgba(0,0,0,0.35)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </label>
              )}

              <label style={{ display: 'grid', gap: '0.25rem', fontSize: '0.85rem' }}>
                Mot de passe (min 6 caractères)
                <input
                  required
                  minLength={6}
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  style={{
                    minHeight: '42px',
                    padding: '0.5rem 0.75rem',
                    borderRadius: '8px',
                    border: '1px solid var(--border-subtle)',
                    background: 'rgba(0,0,0,0.35)',
                    color: 'var(--text-primary)',
                  }}
                />
              </label>

              {error && (
                <p role="alert" style={{ margin: 0, color: 'var(--accent-crimson)', fontSize: '0.85rem' }}>
                  {error}
                </p>
              )}

              <button type="submit" className="btn-primary" disabled={loading}>
                {loading
                  ? 'Validation...'
                  : mode === 'register'
                  ? 'Créer mon compte'
                  : 'Se connecter'}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
