import React, { useState, useEffect, useRef } from 'react';
import Peer, { DataConnection } from 'peerjs';
import { CHARACTERS } from '../game/characters';
import { ATTACKS } from '../game/attacks';

interface Props {
  myCharacter: string;
  myLoadout: string[];
  onStartGame: (conn: DataConnection, opponentChar: string, opponentLoadout: string[], isHost: boolean) => void;
  onCancel: () => void;
}

export default function MultiplayerSetup({ myCharacter, myLoadout, onStartGame, onCancel }: Props) {
  const [peer, setPeer] = useState<Peer | null>(null);
  const [myId, setMyId] = useState<string>('');
  const [joinId, setJoinId] = useState<string>('');
  
  const [mode, setMode] = useState<'select' | 'host' | 'join'>('select');
  const [conn, setConn] = useState<DataConnection | null>(null);
  
  const [opponentInfo, setOpponentInfo] = useState<{character: string, loadout: string[]} | null>(null);
  const [myReady, setMyReady] = useState(false);
  const [opponentReady, setOpponentReady] = useState(false);
  
  const isHostRef = useRef(false);

  useEffect(() => {
     if (myReady && opponentReady && conn && opponentInfo) {
         // Start game! We need to clean up peer's connection listeners, 
         // FightCanvas will handle it or we just let FightCanvas attach new ones.
         // Wait, it's simpler to just let the callback handle it.
         onStartGame(conn, opponentInfo.character, opponentInfo.loadout, isHostRef.current);
     }
  }, [myReady, opponentReady, conn, opponentInfo, onStartGame]);

  const setupConnection = (c: DataConnection, isInitiator: boolean = false) => {
    // When connection is ready, send my info
    c.on('open', () => {
        c.send({ type: 'init', character: myCharacter, loadout: myLoadout });
    });
    
    c.on('data', (raw: unknown) => {
        const data = raw as any;
        if (data.type === 'init') {
            setOpponentInfo({ character: data.character, loadout: data.loadout });
            // Reply with my info if they requested
            c.send({ type: 'init_reply', character: myCharacter, loadout: myLoadout });
        }
        if (data.type === 'init_reply') {
            setOpponentInfo({ character: data.character, loadout: data.loadout });
        }
        if (data.type === 'ready') {
            setOpponentReady(data.value);
        }
    });

    c.on('close', () => {
        alert("Connection lost");
        onCancel();
    });
  };

  const startPlaying = () => {
      // Actually we just toggle ready
      const newReady = !myReady;
      setMyReady(newReady);
      conn?.send({ type: 'ready', value: newReady });
  };

  const handleHost = () => {
      const displayId = Math.floor(1000 + Math.random() * 9000).toString();
      const p = new Peer(`brawl-ai-${displayId}`);
      p.on('open', (id) => {
          setMyId(displayId);
          setMode('host');
          isHostRef.current = true;
      });
      p.on('connection', (c) => {
          setConn(c);
          setupConnection(c, false);
      });
      p.on('error', (err) => {
          console.error(err);
          alert("Peer error: " + err.message);
      });
      setPeer(p);
  };

  const handleJoin = () => {
      setMode('join');
      const p = new Peer();
      p.on('open', (id) => {
          // Wait for user input to connect
      });
      p.on('error', (err) => {
          console.error(err);
          alert("Peer error: " + err.message);
      });
      setPeer(p);
  };

  const submitJoin = (e: React.FormEvent) => {
      e.preventDefault();
      if (!peer || !joinId) return;
      const c = peer.connect(`brawl-ai-${joinId}`);
      setConn(c);
      setupConnection(c, true);
  };

  if (conn) {
     return (
        <div className="flex flex-col items-center justify-center p-8 bg-neutral-900 border border-neutral-800 w-full max-w-2xl rounded-sm">
           <h2 className="text-3xl font-bold uppercase italic -skew-x-6 tracking-wider text-red-500 mb-8">Lobby</h2>
           
           <div className="flex gap-16 mb-12">
               <div className="flex flex-col items-center">
                   <div className="text-sm text-neutral-400 mb-2 uppercase">You</div>
                   <div className="text-xl font-bold text-white mb-2">{CHARACTERS[myCharacter]?.name}</div>
                   <div className="text-xs text-neutral-500 mb-4">{myReady ? '✅ READY' : 'NOT READY'}</div>
                   <div className="flex gap-1">
                      {myLoadout.map((id, i) => (
                          <div key={i} className="w-8 h-8 flex items-center justify-center text-xs border" style={{ borderColor: ATTACKS[id].color, color: ATTACKS[id].color }}>
                             {ATTACKS[id].name.substring(0, 1)}
                          </div>
                      ))}
                   </div>
               </div>
               
               <div className="flex flex-col items-center justify-center font-bold text-4xl text-neutral-600">VS</div>

               <div className="flex flex-col items-center">
                   <div className="text-sm text-neutral-400 mb-2 uppercase">Opponent</div>
                   {opponentInfo ? (
                       <>
                           <div className="text-xl font-bold text-white mb-2">{CHARACTERS[opponentInfo.character]?.name}</div>
                           <div className="text-xs text-neutral-500 mb-4">{opponentReady ? '✅ READY' : 'NOT READY'}</div>
                           <div className="flex gap-1">
                              {opponentInfo.loadout.map((id, i) => (
                                  <div key={i} className="w-8 h-8 flex items-center justify-center text-xs border" style={{ borderColor: ATTACKS[id].color, color: ATTACKS[id].color }}>
                                     {ATTACKS[id].name.substring(0, 1)}
                                  </div>
                              ))}
                           </div>
                       </>
                   ) : (
                       <div className="text-neutral-500 italic">Waiting...</div>
                   )}
               </div>
           </div>

           <div className="flex gap-4">
              <button 
                onClick={startPlaying}
                disabled={!opponentInfo}
                className="px-8 py-3 bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white font-bold uppercase tracking-widest -skew-x-12 transition-colors border-b-4 border-red-800"
              >
                 {myReady ? 'Cancel Ready' : 'Ready'}
              </button>
              <button onClick={onCancel} className="px-6 py-3 bg-neutral-800 hover:bg-neutral-700 text-white font-bold uppercase tracking-widest -skew-x-12 transition-colors border-b-4 border-neutral-900">
                 Leave
              </button>
           </div>
        </div>
     )
  }

  return (
    <div className="flex flex-col items-center justify-center p-8 bg-neutral-900 border border-neutral-800 w-full max-w-xl rounded-sm">
        <h2 className="text-3xl font-bold uppercase italic -skew-x-6 tracking-wider text-red-500 mb-8">Multiplayer Setup</h2>
        
        {mode === 'select' && (
            <div className="flex flex-col gap-4 w-full">
                <button onClick={handleHost} className="w-full px-6 py-4 bg-red-600 hover:bg-red-500 text-white font-bold uppercase tracking-widest -skew-x-12 transition-transform hover:-translate-y-1 hover:shadow-lg border-b-4 border-red-800 flex items-center justify-center gap-4">
                    Create Room
                </button>
                <div className="text-center text-neutral-500 my-2 uppercase text-sm font-bold">OR</div>
                <button onClick={handleJoin} className="w-full px-6 py-4 bg-neutral-800 hover:bg-neutral-700 text-white font-bold uppercase tracking-widest -skew-x-12 transition-transform hover:-translate-y-1 hover:shadow-lg border-b-4 border-neutral-900 flex items-center justify-center gap-4">
                    Join Room
                </button>
                <button onClick={onCancel} className="mt-8 text-neutral-400 hover:text-white uppercase tracking-widest text-sm">Cancel</button>
            </div>
        )}

        {mode === 'host' && (
            <div className="flex flex-col items-center w-full">
                <div className="text-sm text-neutral-400 uppercase mb-2">Your Room ID:</div>
                <div className="text-2xl font-mono text-white p-4 bg-neutral-950 border border-neutral-800 w-full text-center user-select-all mb-8">
                    {myId || 'Generating...'}
                </div>
                <div className="text-sm text-red-400 animate-pulse uppercase tracking-widest mb-8">Waiting for opponent to join...</div>
                <button onClick={onCancel} className="text-neutral-400 hover:text-white uppercase tracking-widest text-sm">Cancel</button>
            </div>
        )}

        {mode === 'join' && (
            <form onSubmit={submitJoin} className="flex flex-col items-center w-full">
                <div className="text-sm text-neutral-400 uppercase mb-2">Enter Room ID:</div>
                <input 
                    type="text" 
                    value={joinId}
                    onChange={e => setJoinId(e.target.value)}
                    className="w-full text-xl font-mono text-center text-white p-4 bg-neutral-950 border border-neutral-800 outline-none focus:border-red-500 mb-8 tracking-[0.5em]"
                    maxLength={4}
                    placeholder="e.g. 1234"
                    autoFocus
                />
                <button type="submit" disabled={!joinId} className="w-full px-6 py-3 bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white font-bold uppercase tracking-widest -skew-x-12 transition-colors border-b-4 border-red-800 mb-8">
                    Connect
                </button>
                <button type="button" onClick={onCancel} className="text-neutral-400 hover:text-white uppercase tracking-widest text-sm">Cancel</button>
            </form>
        )}
    </div>
  );
}
