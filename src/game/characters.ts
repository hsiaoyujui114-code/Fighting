export interface CharacterDef {
  id: string;
  name: string;
  bodyColor: string;
  eyeColor: string;
  accentColor: string;
  widthMultiplier: number;
  heightMultiplier: number;
  style: 'gunslinger' | 'wrestler' | 'shotgunner' | 'thrower' | 'assassin';
}

export const CHARACTERS: Record<string, CharacterDef> = {
  gunslinger: { id: 'gunslinger', name: 'Colt', bodyColor: '#f87171', eyeColor: '#ffffff', accentColor: '#3b82f6', widthMultiplier: 0.9, heightMultiplier: 1.0, style: 'gunslinger' },
  wrestler: { id: 'wrestler', name: 'Primo', bodyColor: '#b45309', eyeColor: '#ffffff', accentColor: '#10b981', widthMultiplier: 1.3, heightMultiplier: 1.1, style: 'wrestler' },
  shotgunner: { id: 'shotgunner', name: 'Shelly', bodyColor: '#818cf8', eyeColor: '#000000', accentColor: '#fbbf24', widthMultiplier: 1.0, heightMultiplier: 0.95, style: 'shotgunner' },
  thrower: { id: 'thrower', name: 'Barley', bodyColor: '#94a3b8', eyeColor: '#facc15', accentColor: '#c2410c', widthMultiplier: 0.8, heightMultiplier: 1.1, style: 'thrower' },
  assassin: { id: 'assassin', name: 'Crow', bodyColor: '#1e293b', eyeColor: '#ef4444', accentColor: '#14b8a6', widthMultiplier: 0.8, heightMultiplier: 0.85, style: 'assassin' },
};

