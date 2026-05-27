import { useState } from 'react';
import { ATTACKS } from '../game/attacks';

interface SkillSelectProps {
  onConfirm: (selectedIds: string[]) => void;
  onCancel: () => void;
}

export default function SkillSelect({ onConfirm, onCancel }: SkillSelectProps) {
  const [selected, setSelected] = useState<string[]>([]);
  const MAX_SELECT = 3;

  const toggleSkill = (id: string) => {
    if (selected.includes(id)) {
      setSelected(selected.filter((s) => s !== id));
    } else if (selected.length < MAX_SELECT) {
      setSelected([...selected, id]);
    }
  };

  const isFull = selected.length === MAX_SELECT;

  return (
    <div className="flex flex-col items-center justify-center min-h-screen text-white px-4 w-full relative z-10 w-full max-w-4xl mx-auto py-12">
      <div className="text-center mb-8">
        <h2 className="text-4xl md:text-5xl font-black italic uppercase tracking-tighter text-transparent bg-clip-text bg-gradient-to-b from-white to-neutral-500 mb-2">
          Select Loadout
        </h2>
        <p className="text-red-500 font-bold tracking-[0.2em] uppercase bg-neutral-900 border border-red-500/30 px-3 py-1 inline-block">
          Choose {MAX_SELECT} attack skills ({selected.length}/{MAX_SELECT})
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full mb-12">
        {Object.values(ATTACKS).map((atk) => {
          const isSelected = selected.includes(atk.id);
          const cannotSelect = !isSelected && isFull;

          return (
            <button
              key={atk.id}
              disabled={cannotSelect}
              onClick={() => toggleSkill(atk.id)}
              className={`relative overflow-hidden border-2 text-left p-4 transition-all duration-300 transform skew-x-[-4deg]
                ${
                  isSelected 
                    ? 'border-yellow-400 bg-yellow-500/10 shadow-[0_0_15px_rgba(250,204,21,0.3)]' 
                    : cannotSelect
                      ? 'border-neutral-800 bg-neutral-900/50 opacity-50 cursor-not-allowed'
                      : 'border-white/10 bg-neutral-900 hover:border-white/40 hover:bg-neutral-800'
                }
              `}
            >
              {isSelected && (
                <div className="absolute top-0 right-0 bg-yellow-400 text-black font-black text-xs px-2 py-1 transform skew-x-[4deg] translate-x-1 -translate-y-1">
                  EQUIPPED
                </div>
              )}
              <div className="flex flex-col gap-1 transform skew-x-[4deg]">
                <div className="flex justify-between items-center mb-2 lg:flex-row flex-col items-start gap-2">
                  <h3 className="font-black italic text-xl uppercase tracking-wider" style={{ color: atk.color }}>
                    {atk.name}
                  </h3>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs font-mono text-neutral-400">
                  <div><span className="text-neutral-500">DMG:</span> {atk.damage}</div>
                  <div><span className="text-neutral-500">SPD:</span> {atk.duration}s</div>
                  <div><span className="text-neutral-500">CD:</span> {atk.cooldown}s</div>
                  <div><span className="text-neutral-500">RNG:</span> {atk.w}px</div>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <div className="flex gap-4">
        <button
          onClick={onCancel}
          className="px-8 py-3 bg-neutral-800 border border-white/20 hover:bg-neutral-700 text-white font-bold uppercase tracking-widest skew-x-[-12deg] transition-all"
        >
          <span className="skew-x-[12deg] block">Cancel</span>
        </button>
        <button
          disabled={!isFull}
          onClick={() => onConfirm(selected)}
          className={`px-12 py-3 border text-white font-black uppercase tracking-[0.2em] skew-x-[-12deg] transition-all
            ${isFull 
              ? 'bg-red-600 border-red-400 hover:bg-red-500 shadow-[0_0_20px_rgba(220,38,38,0.5)]' 
              : 'bg-neutral-800 border-neutral-700 text-neutral-500 cursor-not-allowed'
            }
          `}
        >
          <span className="skew-x-[12deg] block">Initialize</span>
        </button>
      </div>
    </div>
  );
}
