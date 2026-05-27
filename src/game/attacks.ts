export interface AttackDef {
  id: string;
  name: string;
  duration: number;
  damage: number;
  w: number;
  h: number;
  yOffset: number;
  color: string;
  cooldown: number;
  type?: 'attack' | 'shield';
}

export const ATTACKS: Record<string, AttackDef> = {
  rapid_fire: { id: 'rapid_fire', name: 'Rapid Fire', duration: 0.3, damage: 12, w: 300, h: 20, yOffset: 40, color: '#fcd34d', cooldown: 0.5, type: 'attack' },
  spread_shot: { id: 'spread_shot', name: 'Spread Shot', duration: 0.4, damage: 20, w: 150, h: 80, yOffset: 20, color: '#f97316', cooldown: 0.8, type: 'attack' },
  flurry_punch: { id: 'flurry_punch', name: 'Flurry Punches', duration: 0.2, damage: 6, w: 50, h: 30, yOffset: 30, color: '#10b981', cooldown: 0.15, type: 'attack' },
  toxic_dagger: { id: 'toxic_dagger', name: 'Toxic Dagger', duration: 0.25, damage: 8, w: 200, h: 10, yOffset: 45, color: '#14b8a6', cooldown: 0.4, type: 'attack' },
  splash_lob: { id: 'splash_lob', name: 'Splash Lob', duration: 0.6, damage: 15, w: 120, h: 120, yOffset: 40, color: '#c2410c', cooldown: 1.0, type: 'attack' },
  sound_wave: { id: 'sound_wave', name: 'Sound Wave', duration: 0.5, damage: 10, w: 250, h: 150, yOffset: 10, color: '#a78bfa', cooldown: 0.9, type: 'attack' },
  force_shield: { id: 'force_shield', name: 'Force Shield', duration: 1.5, damage: 0, w: 90, h: 180, yOffset: -15, color: '#60a5fa', cooldown: 4.0, type: 'shield' },
};
