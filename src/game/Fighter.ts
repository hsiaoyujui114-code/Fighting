import { AttackDef } from './attacks';
import { CharacterDef, CHARACTERS } from './characters';

export type FighterState = 'idle' | 'walk' | 'jump' | 'crouch' | 'attack' | 'hit' | 'dead';
export type Direction = 1 | -1;

export class Fighter {
  x: number;
  y: number;
  width: number = 50;
  baseHeight: number = 150;
  height: number = 150;
  vx: number = 0;
  vy: number = 0;
  speed: number = 300; // pixels per second
  jumpForce: number = -650;
  gravity: number = 1800;
  
  state: FighterState = 'idle';
  facing: Direction = 1;
  health: number = 250;
  maxHealth: number = 250;
  
  // Attack state
  isAttacking: boolean = false;
  attackTimer: number = 0;
  attackHitbox = { x: 0, y: 0, w: 60, h: 40 };
  hasHit: boolean = false;
  
  loadout: AttackDef[] = [];
  currentAttack: AttackDef | null = null;
  cooldowns: number[] = [0, 0, 0];

  // Hit state
  hitStunDuration: number = 0.4; // seconds
  hitStunTimer: number = 0;
  
  character: CharacterDef;

  constructor(x: number, y: number, characterId: string, facing: Direction) {
    this.x = x;
    this.y = y;
    this.character = CHARACTERS[characterId] || CHARACTERS['gunslinger'];
    
    // Apply character multipliers
    this.width = Math.floor(50 * this.character.widthMultiplier);
    this.baseHeight = Math.floor(150 * this.character.heightMultiplier);
    this.height = this.baseHeight;
    // Adjust speed and jump slightly based on character type for flavor
    if (this.character.style === 'assassin') { this.speed = 360; this.jumpForce = -700; }
    if (this.character.style === 'wrestler') { this.speed = 220; this.jumpForce = -550; this.maxHealth = 350; this.health = 350; }
    if (this.character.style === 'shotgunner') { this.speed = 280; }

    this.facing = facing;
  }

  setLoadout(attacks: AttackDef[]) {
    this.loadout = attacks;
    this.cooldowns = [0, 0, 0];
  }

  update(dt: number, groundY: number, enemy: Fighter) {
    if (this.state === 'dead') return;

    // Update cooldowns
    for (let i = 0; i < 3; i++) {
        if (this.cooldowns[i] > 0) this.cooldowns[i] -= dt;
    }

    // Apply gravity
    this.vy += this.gravity * dt;
    this.y += this.vy * dt;

    // Ground collision
    if (this.y + this.height >= groundY) {
      this.y = groundY - this.height;
      this.vy = 0;
      if (this.state === 'jump') {
        this.state = 'idle';
      }
    }

    // Height change based on state
    if (this.state === 'crouch') {
       this.height = this.baseHeight * 0.6;
       this.y = groundY - this.height; // Snap to ground based on new height
       this.vx = 0;
    } else {
       // Only correct Y if it was crouching and now standing up
       if (this.height !== this.baseHeight) {
           this.height = this.baseHeight;
           this.y -= (this.baseHeight - this.baseHeight * 0.6);
       }
    }

    // Hit stun logic
    if (this.state === 'hit') {
      this.hitStunTimer -= dt;
      
      // Add friction to knockback
      if (this.vx > 0) this.vx = Math.max(0, this.vx - 1500 * dt);
      else if (this.vx < 0) this.vx = Math.min(0, this.vx + 1500 * dt);
      
      this.x += this.vx * dt;

      if (this.hitStunTimer <= 0) {
        this.state = 'idle';
        this.vx = 0;
      }
      return; // Can't move or attack while hit
    }

    // Apply horizontal movement 
    // (Only if not attacking, or allow some slide? Let's stop when attacking)
    if (this.state !== 'attack' && this.state !== 'jump' && this.state !== 'crouch') {
       this.x += this.vx * dt;
    } else if (this.state === 'jump') {
       // Allow air movement
       this.x += this.vx * dt;
    }

    // Attack logic
    if (this.state === 'attack' && this.currentAttack) {
      this.attackTimer -= dt;
      
      this.attackHitbox.w = this.currentAttack.w;
      this.attackHitbox.h = this.currentAttack.h;
      
      // Keep shield centered a bit, attacks in front
      if (this.currentAttack.type === 'shield') {
         this.attackHitbox.x = this.x - (this.attackHitbox.w - this.width) / 2;
      } else {
         this.attackHitbox.x = this.facing === 1 ? this.x + this.width : this.x - this.attackHitbox.w;
      }
      this.attackHitbox.y = this.y + this.currentAttack.yOffset;

      // Check hit collision
      if (!this.hasHit && this.checkCollision(this.attackHitbox, enemy)) {
        this.hasHit = true;
        
        if (this.currentAttack.type !== 'shield') {
           // Half damage if enemy is crouching (very simple "block")
           let dmg = this.currentAttack.damage;
           if (enemy.state === 'crouch') {
              dmg = Math.floor(dmg / 2);
           }
           enemy.takeDamage(dmg, this.facing);
        } else {
           // Shield knocks enemy back without dealing damage
           enemy.bump(this.facing);
        }
      }

      if (this.attackTimer <= 0) {
        this.state = 'idle';
        this.isAttacking = false;
        this.currentAttack = null;
      }
    }
  }

  takeDamage(amount: number, pushDir: Direction) {
    if (this.state === 'dead') return;
    
    // Shield blocks damage entirely!
    if (this.state === 'attack' && this.currentAttack?.type === 'shield') {
       return;
    }

    this.health -= amount;
    this.state = 'hit';
    this.hitStunTimer = this.hitStunDuration;
    this.isAttacking = false;
    this.currentAttack = null;
    
    // Knockback
    this.vx = pushDir * 300;

    if (this.health <= 0) {
      this.health = 0;
      this.state = 'dead';
    }
  }

  bump(pushDir: Direction) {
    if (this.state === 'dead' || this.state === 'hit') return;
    this.state = 'hit';
    this.hitStunTimer = 0.2;
    this.isAttacking = false;
    this.currentAttack = null;
    this.vx = pushDir * 300;
  }

  checkCollision(rect1: {x: number, y: number, w: number, h: number}, fighter2: Fighter) {
    return (
      rect1.x < fighter2.x + fighter2.width &&
      rect1.x + rect1.w > fighter2.x &&
      rect1.y < fighter2.y + fighter2.height &&
      rect1.y + rect1.h > fighter2.y
    );
  }

  attack(loadoutIndex: number) {
    if (this.state === 'idle' || this.state === 'walk' || this.state === 'crouch') {
      if (this.cooldowns[loadoutIndex] > 0) return;
      const atk = this.loadout[loadoutIndex];
      if (!atk) return;

      this.state = 'attack';
      this.isAttacking = true;
      this.currentAttack = atk;
      this.attackTimer = atk.duration;
      this.cooldowns[loadoutIndex] = atk.cooldown;
      this.hasHit = false;
      this.vx = 0; // stop moving
    }
  }

  jump() {
    if (this.state !== 'jump' && this.state !== 'attack' && this.state !== 'hit') {
      this.vy = this.jumpForce;
      this.state = 'jump';
    }
  }

  move(dir: number) {
    if (this.state === 'hit' || this.state === 'dead') return;
    
    if (dir !== 0) {
      this.facing = dir > 0 ? 1 : -1;
      this.vx = dir * this.speed;
      if (this.state === 'idle') this.state = 'walk';
    } else {
      this.vx = 0;
      if (this.state === 'walk') this.state = 'idle';
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    if (this.state === 'dead') {
       ctx.save();
       // Lie down on the ground
       ctx.translate(this.x, this.y + this.height);
       ctx.fillStyle = '#64748b'; // Gray out
       if (this.facing === 1) {
           ctx.fillRect(0, -this.width, this.height, this.width);
           // Simple dead eyes
           ctx.fillStyle = 'red';
           ctx.fillText("X", this.height - 20, -this.width + 15);
       } else {
           ctx.fillRect(-this.height + this.width, -this.width, this.height, this.width);
           ctx.fillStyle = 'red';
           ctx.fillText("X", -this.height + this.width + 10, -this.width + 15);
       }
       ctx.restore();
       return;
    }

    // Draw character body based on style
    ctx.fillStyle = this.state === 'hit' ? '#ffffff' : this.character.bodyColor;
    
    // Slight shake if hit
    let drawX = this.x;
    if (this.state === 'hit') {
       drawX += (Math.random() - 0.5) * 4;
    }

    // Body
    ctx.fillRect(drawX, this.y, this.width, this.height);

    // Style specifics (e.g. belts, visors, headbands)
    if (this.state !== 'hit') {
      if (this.character.style === 'gunslinger') {
        // Star sheriff badge
        ctx.fillStyle = this.character.accentColor;
        ctx.beginPath();
        ctx.arc(drawX + this.width / 2, this.y + this.height / 2, 10, 0, Math.PI * 2);
        ctx.fill();
        // Hair pouf
        ctx.fillStyle = this.character.accentColor;
        ctx.fillRect(drawX, this.y - 12, this.width, 15);
      } else if (this.character.style === 'thrower') {
        // Robot bartender eye
        ctx.fillStyle = '#1e293b'; // dark eye slot
        ctx.fillRect(drawX + 5, this.y + 10, this.width - 10, 15);
        ctx.fillStyle = this.character.accentColor;
        // Mustache
        ctx.fillRect(drawX + this.width / 2 - 10, this.y + 35, 20, 5);
      } else if (this.character.style === 'assassin') {
        // Beak and hood
        ctx.fillStyle = this.character.accentColor;
        ctx.fillRect(drawX + (this.facing === 1 ? this.width : -10), this.y + 15, 10, 10);
      } else if (this.character.style === 'wrestler') {
        // Mask markings
        ctx.fillStyle = this.character.accentColor;
        ctx.fillRect(drawX + (this.facing === 1 ? 20 : 0), this.y + 10, 10, 20);
        ctx.fillRect(drawX, this.y + this.height - 30, this.width, 20); // Pants
      } else if (this.character.style === 'shotgunner') {
        // Bandana
        ctx.fillStyle = this.character.accentColor;
        ctx.fillRect(drawX, this.y + 35, this.width, 8);
      }
    }

    // Eyes
    ctx.fillStyle = this.character.eyeColor;
    const eyeWidth = this.character.style === 'thrower' ? 8 : 10;
    const eyeHeight = this.character.style === 'thrower' ? 8 : 10;
    const eyeX = this.facing === 1 ? drawX + this.width - eyeWidth - 5 : drawX + 5;
    const eyeY = this.character.style === 'thrower' ? this.y + 13 : this.y + 10;
    
    if (this.state !== 'hit') {
      ctx.fillRect(eyeX, eyeY, eyeWidth, eyeHeight);
      
      // Pupils for non-robots
      if (this.character.style !== 'thrower') {
        ctx.fillStyle = 'black';
        const pupilX = this.facing === 1 ? eyeX + (eyeWidth / 2) : eyeX;
        ctx.fillRect(pupilX, eyeY + 2, 4, 4);
      }
    }

    // Draw attack
    if (this.state === 'attack' && this.currentAttack) {
      ctx.save();
      // Calculate attack progress
      const progress = 1 - (this.attackTimer / this.currentAttack.duration);
      
      // We will draw standard hitbox shape + effects
      ctx.fillStyle = this.currentAttack.color;
      
      // For visual flair, make the attack box scale out / fade out
      if (this.currentAttack.id === 'rapid_fire' || this.currentAttack.id === 'toxic_dagger') {
         // Projectile-like
         ctx.globalAlpha = Math.sin(progress * Math.PI);
         const projX = this.facing === 1 ? this.attackHitbox.x + (this.attackHitbox.w * progress) : this.x - this.attackHitbox.w * progress;
         
         ctx.fillRect(
            projX, 
            this.attackHitbox.y, 
            this.attackHitbox.w * 0.3, 
            this.attackHitbox.h
         );
      } else if (this.currentAttack.id === 'sound_wave' || this.currentAttack.id === 'spread_shot') {
         // Cone expansion
         ctx.globalAlpha = Math.max(0, 1 - progress);
         ctx.translate(this.attackHitbox.x + (this.facing === 1 ? -this.width/2 : this.attackHitbox.w), this.attackHitbox.y + this.attackHitbox.h/2);
         ctx.scale(0.2 + progress, 0.2 + progress);
         
         ctx.beginPath();
         // A pie slice
         ctx.moveTo(0, 0);
         const arcDir = this.facing === 1 ? 0 : Math.PI;
         ctx.arc(0, 0, this.attackHitbox.w, arcDir - Math.PI/4, arcDir + Math.PI/4);
         ctx.fill();
      } else if (this.currentAttack.id === 'splash_lob') {
         // Arcing projectile
         ctx.globalAlpha = 1.0;
         const arcX = this.facing === 1 ? this.x + (this.attackHitbox.w * progress) + this.width : this.x - (this.attackHitbox.w * progress);
         const arcY = this.attackHitbox.y - Math.sin(progress * Math.PI) * 100; // Arc height
         
         ctx.beginPath();
         ctx.arc(arcX, arcY, this.attackHitbox.h/2, 0, Math.PI * 2);
         ctx.fill();
         
         if (progress > 0.8) {
            // Splash at end
            ctx.globalAlpha = 1 - ((progress - 0.8) * 5); // fade out fast
            ctx.fillRect(this.facing === 1 ? this.attackHitbox.x : this.x - this.attackHitbox.w, this.attackHitbox.y, this.attackHitbox.w, this.attackHitbox.h);
         }
      } else if (this.currentAttack.type === 'shield') {
         // Force field bubble
         ctx.globalAlpha = 0.5 + Math.sin(progress * Math.PI * 4) * 0.2; // pulse
         ctx.beginPath();
         ctx.ellipse(this.attackHitbox.x + this.attackHitbox.w / 2, this.attackHitbox.y + this.attackHitbox.h / 2, this.attackHitbox.w / 2, this.attackHitbox.h / 2, 0, 0, Math.PI * 2);
         ctx.fill();
         ctx.strokeStyle = '#ffffff';
         ctx.lineWidth = 2;
         ctx.stroke();
      } else {
         // Standard physical attack slash/flurry
         ctx.globalAlpha = Math.max(0, 1 - progress);
         
         // Translate to center of attack
         ctx.translate(this.attackHitbox.x + this.attackHitbox.w/2, this.attackHitbox.y + this.attackHitbox.h/2);
         // Rotate slightly or scale over time
         ctx.scale(1 + progress, 1 + progress);
         
         for(let i=0; i<4; i++) {
             ctx.fillRect(-this.attackHitbox.w/2 + Math.random()*this.attackHitbox.w, -this.attackHitbox.h/2 + Math.random()*this.attackHitbox.h, Math.max(5, this.attackHitbox.w/4), Math.max(5, this.attackHitbox.h/4));
         }
      }
      ctx.restore();
    }
  }
}
