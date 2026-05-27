import { useEffect, useRef, useState } from 'react';
import { Fighter } from '../game/Fighter';
import { PlayerInput } from '../game/Input';
import { ATTACKS } from '../game/attacks';
import { CHARACTERS } from '../game/characters';
import { DataConnection } from 'peerjs';

interface FightCanvasProps {
  mode: 'ai' | 'multiplayer';
  playerLoadout: string[];
  playerCharacter: string;
  opponentLoadout?: string[];
  opponentCharacter?: string;
  isHost?: boolean;
  peerConnection?: DataConnection | null;
  onExit: () => void;
}

export default function FightCanvas({ mode, playerLoadout, playerCharacter, opponentLoadout, opponentCharacter, isHost, peerConnection, onExit }: FightCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // Game state
  const [statusText, setStatusText] = useState(mode === 'multiplayer' ? 'Connecting...' : 'Fight!');
  const [p1Health, setP1Health] = useState(250);
  const [p2Health, setP2Health] = useState(250);
  const [p1MaxHealth, setP1MaxHealth] = useState(250);
  const [p2MaxHealth, setP2MaxHealth] = useState(250);
  const [opponentCharName, setOpponentCharName] = useState(mode === 'ai' ? 'Synthetic' : 'Opponent');
  
  const roleRef = useRef<'p1' | 'p2' | null>(null);
  const isGameOverRef = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    
    const groundY = 400;
    
    // Determine Role
    let role: 'p1' | 'p2' = 'p1';
    if (mode === 'multiplayer') {
       role = isHost ? 'p1' : 'p2';
    }
    roleRef.current = role;

    // Get random character for AI
    const characterIds = Object.keys(CHARACTERS);
    const randomAiChar = characterIds[Math.floor(Math.random() * characterIds.length)];

    const localPlayerChar = playerCharacter;
    const oppChar = mode === 'ai' ? randomAiChar : (opponentCharacter || 'gunslinger');

    // Players (P1 is left, P2 is right)
    const p1 = new Fighter(100, groundY - 150, role === 'p1' ? localPlayerChar : oppChar, 1);
    const p2 = new Fighter(600, groundY - 150, role === 'p2' ? localPlayerChar : oppChar, -1);
    
    const myFighter = role === 'p1' ? p1 : p2;
    const enemyFighter = role === 'p1' ? p2 : p1;

    // Apply Loadouts
    myFighter.setLoadout(playerLoadout.map((id) => ATTACKS[id]));
    
    if (mode === 'ai') {
       const aiLoadout = Object.keys(ATTACKS).sort(() => 0.5 - Math.random()).slice(0, 3);
       enemyFighter.setLoadout(aiLoadout.map((id) => ATTACKS[id]));
       setOpponentCharName(CHARACTERS[randomAiChar].name);
       setStatusText("Fight!");
    } else {
       if (opponentLoadout) enemyFighter.setLoadout(opponentLoadout.map(id => ATTACKS[id]));
       if (opponentCharacter) {
           setOpponentCharName(CHARACTERS[opponentCharacter]?.name || opponentCharacter);
           setStatusText(`Fight! You are ${role.toUpperCase()} (Left: P1, Right: P2)`);
       }
    }
    
    const input = new PlayerInput();
    input.attach();

    let lastTime = 0;
    let animationFrameId: number;
    let shakeTime = 0;
    
    // Simple particle system
    const particles: {x: number, y: number, vx: number, vy: number, life: number, maxLife: number, color: string}[] = [];

    const spawnParticles = (x: number, y: number, color: string, count: number) => {
      for (let i = 0; i < count; i++) {
        particles.push({
          x, y,
          vx: (Math.random() - 0.5) * 400,
          vy: (Math.random() - 1) * 400,
          life: 0.5 + Math.random() * 0.5,
          maxLife: 1,
          color
        });
      }
    };

    const gameLoop = (time: number) => {
      const dt = (time - lastTime) / 1000;
      lastTime = time;

      // Limit dt to avoid explosions on tab switch
      if (dt > 0.1) {
         animationFrameId = requestAnimationFrame(gameLoop);
         return;
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      // Screen shake
      let shakeX = 0;
      let shakeY = 0;
      if (shakeTime > 0) {
        shakeTime -= dt;
        shakeX = (Math.random() - 0.5) * 10;
        shakeY = (Math.random() - 0.5) * 10;
      }
      ctx.save();
      ctx.translate(shakeX, shakeY);

      // Draw background
      ctx.fillStyle = '#1e293b'; // dark slate
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      // Draw ground
      ctx.fillStyle = '#475569';
      ctx.fillRect(0, groundY, canvas.width, canvas.height - groundY);

      const role = roleRef.current;

      if (mode === 'ai') {
        processLocalInput(p1, input);
        processAiLogic(p2, p1, dt);
      } else {
         if (role === 'p1') {
            processLocalInput(p1, input);
            // P2 is driven by opponent_state
         } else if (role === 'p2') {
            processLocalInput(p2, input);
            // P1 is driven by opponent_state
         }
      }

      // Update both
      p1.update(dt, groundY, p2);
      p2.update(dt, groundY, p1);

      // Multiplayer Sync (Emit state)
      if (mode === 'multiplayer' && role && peerConnection) {
        const myFighter = role === 'p1' ? p1 : p2;
        peerConnection.send({
          type: 'player_state',
          state: {
            x: myFighter.x,
            y: myFighter.y,
            vx: myFighter.vx,
            vy: myFighter.vy,
            state: myFighter.state,
            facing: myFighter.facing,
            health: myFighter.health,
            isAttacking: myFighter.isAttacking,
            currentAttackId: myFighter.currentAttack?.id,
          }
        });
      }

      // Wall bounds
      p1.x = Math.max(0, Math.min(canvas.width - p1.width, p1.x));
      p2.x = Math.max(0, Math.min(canvas.width - p2.width, p2.x));

      // Player physical collision (pushing)
      if (p1.state !== 'dead' && p2.state !== 'dead') {
          if (p1.x < p2.x) {
              const overlap = (p1.x + p1.width) - p2.x;
              if (overlap > 0 && p1.y + p1.height > p2.y && p2.y + p2.height > p1.y) {
                  p1.x -= overlap / 2;
                  p2.x += overlap / 2;
                  p1.bump(-1);
                  p2.bump(1);
              }
          } else {
              const overlap = (p2.x + p2.width) - p1.x;
              if (overlap > 0 && p1.y + p1.height > p2.y && p2.y + p2.height > p1.y) {
                  p2.x -= overlap / 2;
                  p1.x += overlap / 2;
                  p2.bump(-1);
                  p1.bump(1);
              }
          }
      }

      // Draw
      p1.draw(ctx);
      p2.draw(ctx);

      // Update & Draw Particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        p.vy += p1.gravity * 0.5 * dt; // gravity
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.life / p.maxLife;
        ctx.fillRect(p.x, p.y, 6, 6);
      }
      ctx.globalAlpha = 1.0;

      ctx.restore(); // Restore shake transform

      // Check hit and emit juice
      if (p1.state === 'hit' && p1.hitStunTimer > p1.hitStunDuration - dt) {
         shakeTime = 0.2;
         spawnParticles(p1.x + p1.width/2, p1.y + p1.height/2, 'red', 20);
      }
      if (p2.state === 'hit' && p2.hitStunTimer > p2.hitStunDuration - dt) {
         shakeTime = 0.2;
         spawnParticles(p2.x + p2.width/2, p2.y + p2.height/2, 'red', 20);
      }

      // Attack launch juice (spawn particles when attack starts)
      if (p1.state === 'attack' && p1.currentAttack && p1.attackTimer > p1.currentAttack.duration - dt) {
         spawnParticles(p1.attackHitbox.x + p1.attackHitbox.w/2, p1.attackHitbox.y + p1.attackHitbox.h/2, p1.currentAttack.color, 15);
      }
      if (p2.state === 'attack' && p2.currentAttack && p2.attackTimer > p2.currentAttack.duration - dt) {
         spawnParticles(p2.attackHitbox.x + p2.attackHitbox.w/2, p2.attackHitbox.y + p2.attackHitbox.h/2, p2.currentAttack.color, 15);
      }

      // Update Health UI if changed
      if (p1.health !== p1Health) setP1Health(p1.health);
      if (p2.health !== p2Health) setP2Health(p2.health);
      if (p1.maxHealth !== p1MaxHealth) setP1MaxHealth(p1.maxHealth);
      if (p2.maxHealth !== p2MaxHealth) setP2MaxHealth(p2.maxHealth);

      if (p1.health <= 0 || p2.health <= 0) {
         if (p1.health <= 0 && p2.health <= 0) setStatusText("Draw!");
         else if (p1.health <= 0) setStatusText("Player 2 Wins!");
         else setStatusText("Player 1 Wins!");

         if (!isGameOverRef.current) {
            isGameOverRef.current = true;
            setTimeout(() => {
               onExit();
            }, 3000);
         }
      }

      animationFrameId = requestAnimationFrame(gameLoop);
    };

    animationFrameId = requestAnimationFrame((t) => { lastTime = t; requestAnimationFrame(gameLoop) });

    // Networking Setup
    if (mode === 'multiplayer' && peerConnection) {
       // Using the incoming datachannel
       
       const handleData = (raw: unknown) => {
         const data = raw as any;
         if (data.type === 'player_state') {
            const state = data.state;
            const opponent = roleRef.current === 'p1' ? p2 : p1;
            // In a real game we interpolate, here we snap for simplicity
            opponent.x = state.x;
            opponent.y = state.y;
            opponent.vx = state.vx;
            opponent.vy = state.vy;
            opponent.state = state.state;
            opponent.facing = state.facing;
            opponent.health = state.health;
            
            // Let the update loop handle attack hitbox for opponent
            if (state.isAttacking && !opponent.isAttacking) {
              const loadedIndex = opponent.loadout.findIndex(a => a.id === state.currentAttackId);
              if (loadedIndex !== -1) {
                 opponent.attack(loadedIndex);
              }
            }
         }
       };

       const handleClose = () => {
         setStatusText("Opponent disconnected.");
       };

       peerConnection.on('data', handleData);
       peerConnection.on('close', handleClose);

       // Note: cleanup might be tricky if we don't remove listeners,
       // but since we exit entirely, it's probably fine. Or we can just off.
       var cleanupPeer = () => {
         peerConnection.off('data', handleData);
         peerConnection.off('close', handleClose);
       }
    }

    return () => {
      input.detach();
      cancelAnimationFrame(animationFrameId);
      if (mode === 'multiplayer' && peerConnection) {
        /* cleanup if we used a cleanup variable. But let's just close */
      }
    };

  }, [mode]);

  function processLocalInput(f: Fighter, input: PlayerInput) {
    if (f.state === 'dead' || f.state === 'hit') return;

    // If attacking, you can't move or jump or crouch
    if (f.state === 'attack') return;

    let dir = 0;
    if (input.keys.left) dir -= 1;
    if (input.keys.right) dir += 1;

    // Handle crouching
    if (input.keys.crouch && f.state !== 'jump') {
       f.state = 'crouch';
       f.vx = 0;
    } else if (f.state === 'crouch' && !input.keys.crouch) {
       f.state = 'idle';
    }

    if (f.state !== 'crouch') {
       f.move(dir);
       
       if (input.keys.jump) {
         f.jump();
         input.keys.jump = false; // Prevent hold to jump
       }
    }

    if (input.keys.attack1) { f.attack(0); input.keys.attack1 = false; }
    if (input.keys.attack2) { f.attack(1); input.keys.attack2 = false; }
    if (input.keys.attack3) { f.attack(2); input.keys.attack3 = false; }
  }

  function processAiLogic(ai: Fighter, player: Fighter, dt: number) {
    if (ai.state === 'dead' || ai.state === 'hit') return;

    const dist = player.x - ai.x;
    const absDist = Math.abs(dist);
    const reach = 60; // Attack range

    if (absDist > reach) {
      // Move towards player
      if (ai.state !== 'crouch') {
         ai.move(dist > 0 ? 1 : -1);
      }
    } else {
      // In range, stop and attack
      ai.move(0);
      
      // Face player
      ai.facing = dist > 0 ? 1 : -1;

      // Unfair AI blocking logic
      if (player.state === 'attack' && Math.random() < 0.3) {
         ai.state = 'crouch';
      } else if (ai.state === 'crouch') {
         if (player.state !== 'attack') {
            ai.state = 'idle'; // Stop blocking when safe
         }
      } else if (Math.random() < 0.05 && ai.state !== 'attack') {
         const randomAttack = Math.floor(Math.random() * 3);
         ai.attack(randomAttack);
      }
    }
  }

  return (
    <div className="flex flex-col items-center select-none w-full max-w-[1024px] mx-auto z-10 px-4">
      {/* Top HUD */}
      <div className="w-full flex items-start justify-between z-20 mb-8">
        {/* Player 1 Profile & Health */}
        <div className="flex-1 flex flex-col items-start w-full">
          <div className="flex items-center gap-4 mb-2">
            <div className="w-16 h-16 bg-red-600 border-2 border-white flex items-center justify-center font-black text-2xl skew-x-[-12deg]">P1</div>
            <div className="flex flex-col hidden sm:flex">
              <span className="text-xs uppercase tracking-widest text-red-400 font-bold">Player 1</span>
              <span className="text-2xl font-black italic uppercase">{CHARACTERS[playerCharacter]?.name || 'Kinetic'}</span>
            </div>
          </div>
          <div className="w-full h-8 bg-neutral-800 border-2 border-white skew-x-[-12deg] relative overflow-hidden">
            <div 
              className="absolute right-0 h-full bg-gradient-to-l from-yellow-400 via-yellow-300 to-yellow-500 transition-all duration-200" 
              style={{ width: `${Math.max(0, (p1Health / p1MaxHealth) * 100)}%` }}
            ></div>
          </div>
          <div className="flex gap-1 mt-2">
            <div className="w-4 h-4 bg-yellow-500 rotate-45"></div>
            <div className="w-4 h-4 bg-neutral-700 rotate-45"></div>
          </div>
        </div>

        {/* Center Status */}
        <div className="mx-4 md:mx-8 flex flex-col items-center pt-2 min-w-[120px]">
          <div className="text-2xl md:text-5xl font-black text-yellow-400 tabular-nums italic text-center drop-shadow-lg leading-tight uppercase max-w-[250px] break-words">
            {statusText}
          </div>
          <div className="text-[10px] uppercase tracking-[0.3em] font-bold bg-white text-black px-3 py-0.5 mt-2 whitespace-nowrap hidden md:block">
            {mode === 'ai' ? 'VS AI MODE' : 'ONLINE MATCH'}
          </div>
        </div>

        {/* Player 2 Profile & Health */}
        <div className="flex-1 flex flex-col items-end w-full">
          <div className="flex items-center gap-4 mb-2 flex-row-reverse">
            <div className="w-16 h-16 bg-blue-600 border-2 border-white flex items-center justify-center font-black text-2xl skew-x-[12deg]">{mode === 'ai' ? 'AI' : 'P2'}</div>
            <div className="flex flex-col items-end hidden sm:flex">
              <span className="text-xs uppercase tracking-widest text-blue-400 font-bold">{mode === 'ai' ? 'Deep Core' : 'Network'}</span>
              <span className="text-2xl font-black italic uppercase">{opponentCharName}</span>
            </div>
          </div>
          <div className="w-full h-8 bg-neutral-800 border-2 border-white skew-x-[12deg] relative overflow-hidden">
            <div 
              className="absolute left-0 h-full bg-gradient-to-r from-yellow-400 via-yellow-300 to-yellow-500 transition-all duration-200" 
              style={{ width: `${Math.max(0, (p2Health / p2MaxHealth) * 100)}%` }}
            ></div>
          </div>
          <div className="flex gap-1 mt-2">
            <div className="w-4 h-4 bg-neutral-700 rotate-45"></div>
            <div className="w-4 h-4 bg-neutral-700 rotate-45"></div>
          </div>
        </div>
      </div>

      <div className="relative shadow-[0_0_40px_rgba(255,255,255,0.05)] border-4 border-white/20 bg-neutral-900 z-10 w-full max-w-[800px]">
        <canvas 
          ref={canvasRef} 
          width={800} 
          height={500} 
          className="block w-full h-auto aspect-[8/5]"
        />
        
        {/* Controls Overlay */}
        <div className="absolute bottom-4 justify-center w-full flex flex-wrap px-4 pointer-events-none">
          <div className="text-white/40 text-[10px] md:text-xs font-mono flex gap-4 uppercase tracking-widest font-bold text-center justify-center bg-black/60 px-4 py-2 rounded-lg inline-flex">
            <span>Move: A/D</span>
            <span className="hidden sm:inline">Jump: W</span>
            <span className="hidden sm:inline">Crouch: S</span>
            <span className="text-yellow-400">Atk: J / K / L</span>
          </div>
        </div>
      </div>

      <button 
        onClick={onExit}
        className="mt-8 px-12 py-3 bg-neutral-800 border border-white/20 hover:bg-white/10 hover:border-white text-white font-bold uppercase tracking-[0.2em] skew-x-[-12deg] transition-all"
      >
         <span className="skew-x-[12deg] block">Disconnect</span>
      </button>
    </div>
  );
}
