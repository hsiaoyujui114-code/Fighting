import { useState } from 'react';
import FightCanvas from './components/FightCanvas';
import SkillSelect from './components/SkillSelect';
import CharacterSelect from './components/CharacterSelect';
import MultiplayerSetup from './components/MultiplayerSetup';
import { DataConnection } from 'peerjs';

type Screen = 'menu' | 'character_select' | 'loadout_select' | 'ai' | 'multiplayer_setup' | 'multiplayer_fight';

export default function App() {
  const [screen, setScreen] = useState<Screen>('menu');
  const [targetMode, setTargetMode] = useState<'ai' | 'multiplayer' | null>(null);
  const [playerCharacter, setPlayerCharacter] = useState<string>('gunslinger');
  const [playerLoadout, setPlayerLoadout] = useState<string[]>([]);
  
  // Multiplayer session details
  const [peerConnection, setPeerConnection] = useState<DataConnection | null>(null);
  const [opponentCharacter, setOpponentCharacter] = useState<string>('');
  const [opponentLoadout, setOpponentLoadout] = useState<string[]>([]);
  const [isHost, setIsHost] = useState(false);

  const handleStartFlow = (mode: 'ai' | 'multiplayer') => {
    setTargetMode(mode);
    setScreen('character_select');
  };

  const handleCharacterSelect = (charId: string) => {
    setPlayerCharacter(charId);
    setScreen('loadout_select');
  };

  const handleLoadoutConfirm = (loadout: string[]) => {
    setPlayerLoadout(loadout);
    if (targetMode === 'ai') {
      setScreen('ai');
    } else if (targetMode === 'multiplayer') {
      setScreen('multiplayer_setup');
    }
  };

  const handleStartMultiplayer = (conn: DataConnection, oppChar: string, oppLoadout: string[], host: boolean) => {
    setPeerConnection(conn);
    setOpponentCharacter(oppChar);
    setOpponentLoadout(oppLoadout);
    setIsHost(host);
    setScreen('multiplayer_fight');
  };

  return (
    <div className="min-h-screen bg-neutral-950 text-white flex flex-col items-center justify-center relative overflow-hidden font-sans select-none w-full">
      {/* Background Decor */}
      <div className="absolute inset-0 opacity-20 pointer-events-none z-0">
        <div className="absolute bottom-0 w-full h-[300px] bg-gradient-to-t from-red-900/40 to-transparent"></div>
        <div className="absolute inset-0 grid grid-cols-12 gap-0">
          {Array.from({ length: 11 }).map((_, i) => (
            <div key={i} className="col-span-1 border-r border-white/5"></div>
          ))}
          <div className="col-span-1"></div>
        </div>
      </div>
      
      {/* Corner Accents */}
      <div className="absolute top-0 left-0 w-24 h-24 border-t-4 border-l-4 border-white/10 m-4 pointer-events-none z-0"></div>
      <div className="absolute bottom-0 right-0 w-24 h-24 border-b-4 border-r-4 border-white/10 m-4 pointer-events-none z-0"></div>

      <div className="relative z-10 w-full h-full flex flex-col items-center justify-center min-h-screen">
        {screen === 'menu' && (
          <div className="text-center w-full max-w-2xl px-4">
            <h1 className="text-[100px] md:text-[140px] leading-none font-black text-transparent bg-clip-text bg-gradient-to-b from-white to-neutral-500 italic transform -skew-x-12 tracking-tighter uppercase mb-2">
              Clash
            </h1>
            <p className="text-red-500 mb-16 uppercase tracking-[0.4em] text-sm font-bold bg-neutral-900 inline-block px-4 py-1 border border-red-500/30">
              Kinetic Fighting System
            </p>

            <div className="flex flex-col gap-6 max-w-sm mx-auto">
              <button
                onClick={() => handleStartFlow('ai')}
                className="relative group overflow-hidden"
              >
                <div className="absolute inset-0 bg-red-600 skew-x-[-12deg] border-2 border-white group-hover:bg-red-500 transition-colors"></div>
                <span className="relative z-10 block px-8 py-4 font-black text-2xl uppercase tracking-widest italic text-white drop-shadow-md">VS AI</span>
              </button>

              <button
                onClick={() => handleStartFlow('multiplayer')}
                className="relative group overflow-hidden"
              >
                <div className="absolute inset-0 bg-blue-600 skew-x-[-12deg] border-2 border-white group-hover:bg-blue-500 transition-colors"></div>
                <span className="relative z-10 block px-8 py-4 font-black text-2xl uppercase tracking-widest italic text-white drop-shadow-md">Online</span>
              </button>
            </div>
          </div>
        )}

        {screen === 'character_select' && (
           <CharacterSelect
             onConfirm={handleCharacterSelect}
             onCancel={() => setScreen('menu')}
           />
        )}

        {screen === 'loadout_select' && (
           <SkillSelect 
             onConfirm={handleLoadoutConfirm} 
             onCancel={() => setScreen('character_select')} 
           />
        )}

        {screen === 'multiplayer_setup' && (
          <MultiplayerSetup 
             myCharacter={playerCharacter} 
             myLoadout={playerLoadout} 
             onStartGame={handleStartMultiplayer}
             onCancel={() => setScreen('menu')} 
          />
        )}

        {screen === 'ai' && (
          <div className="w-full flex-1 flex flex-col items-center justify-center pt-8">
             <FightCanvas mode="ai" playerLoadout={playerLoadout} playerCharacter={playerCharacter} onExit={() => setScreen('menu')} />
          </div>
        )}

        {screen === 'multiplayer_fight' && (
          <div className="w-full flex-1 flex flex-col items-center justify-center pt-8">
             <FightCanvas 
                mode="multiplayer" 
                playerLoadout={playerLoadout} 
                playerCharacter={playerCharacter} 
                opponentLoadout={opponentLoadout}
                opponentCharacter={opponentCharacter}
                isHost={isHost}
                peerConnection={peerConnection}
                onExit={() => {
                    if (peerConnection) {
                         peerConnection.close();
                    }
                    setPeerConnection(null);
                    setScreen('menu');
                }} 
             />
          </div>
        )}
      </div>
    </div>
  );
}
