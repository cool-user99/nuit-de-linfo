import React, { useEffect, useState } from 'react';
import { Casino404Page, CasinoDeckHub } from './cgi-casino';
import { BUILTIN_PACKS } from './data/decks';
import './app.css';

export const App: React.FC = () => {
  const [selectedPackId, setSelectedPackId] = useState<string>(BUILTIN_PACKS[0].id);
  const [is404View, setIs404View] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.location.hash === '#/404'
  );

  useEffect(() => {
    const onHashChange = () => {
      setIs404View(window.location.hash === '#/404');
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const activePack = BUILTIN_PACKS.find((p) => p.id === selectedPackId) ?? BUILTIN_PACKS[0];

  return (
    <div>
      {is404View ? (
        <div className="casino-root" style={{ padding: '2.5rem' }}>
          <Casino404Page
            cards={activePack.cards}
            onBackToTable={() => {
              window.location.hash = '';
              setIs404View(false);
            }}
          />
        </div>
      ) : (
        <CasinoDeckHub
          pack={activePack}
          availablePacks={BUILTIN_PACKS}
          onSelectPack={setSelectedPackId}
          onTrigger404={() => {
            window.location.hash = '#/404';
            setIs404View(true);
          }}
        />
      )}
    </div>
  );
};

export default App;
