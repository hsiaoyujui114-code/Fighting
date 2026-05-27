import { CHARACTERS } from '../game/characters';

interface CharacterSelectProps {
  onConfirm: (characterId: string) => void;
  onCancel: () => void;
}

export default function CharacterSelect({ onConfirm, onCancel }: CharacterSelectProps) {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen text-white px-4 w-full relative z-10 max-w-5xl mx-auto py-12">
      <div className="text-center mb-12">
        <h2 className="text-4xl md:text-5xl font-black italic uppercase tracking-tighter text-transparent bg-clip-text bg-gradient-to-b from-white to-neutral-500 mb-2">
          Select Fighter
        </h2>
        <p className="text-blue-400 font-bold tracking-[0.2em] uppercase bg-neutral-900 border border-blue-500/30 px-3 py-1 inline-block">
          Choose your combatant
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-5 gap-4 w-full mb-12">
        {Object.values(CHARACTERS).map((char) => {
          return (
            <button
              key={char.id}
              onClick={() => onConfirm(char.id)}
              className="relative overflow-hidden border-2 border-white/10 bg-neutral-900 hover:border-white/80 hover:bg-neutral-800 p-6 flex flex-col items-center transition-all duration-300 transform skew-x-[-4deg] hover:scale-105 group"
            >
              <div 
                className="w-16 h-32 mb-6 relative"
                style={{
                  transform: `scale(${char.widthMultiplier}, ${char.heightMultiplier})`
                }}
              >
                {/* Simplified preview of the character */}
                <div className="absolute inset-0 z-10" style={{ backgroundColor: char.bodyColor }}></div>
                <div className="absolute top-4 right-2 w-4 h-4 z-20" style={{ backgroundColor: char.eyeColor }}></div>
                <div className="absolute top-1/2 left-0 w-full h-4 z-20" style={{ backgroundColor: char.accentColor }}></div>
              </div>
              
              <div className="flex flex-col gap-1 transform skew-x-[4deg] text-center w-full">
                <h3 className="font-black italic text-xl uppercase tracking-wider text-white group-hover:text-yellow-400 transition-colors">
                  {char.name}
                </h3>
                <span className="text-[10px] uppercase font-bold text-neutral-500 tracking-[0.2em]">{char.style}</span>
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
      </div>
    </div>
  );
}
