export class PlayerInput {
  keys = {
    left: false,
    right: false,
    jump: false,
    crouch: false,
    attack1: false,
    attack2: false,
    attack3: false,
  };

  private keyMap: Record<string, keyof PlayerInput['keys']> = {
    'A': 'left',
    'a': 'left',
    'ArrowLeft': 'left',
    
    'D': 'right',
    'd': 'right',
    'ArrowRight': 'right',
    
    'W': 'jump',
    'w': 'jump',
    'ArrowUp': 'jump',

    'S': 'crouch',
    's': 'crouch',
    'ArrowDown': 'crouch',
    
    'J': 'attack1',
    'j': 'attack1',
    'K': 'attack2',
    'k': 'attack2',
    'L': 'attack3',
    'l': 'attack3',
  };

  attach() {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
  }

  detach() {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
  }

  private handleKeyDown = (e: KeyboardEvent) => {
    const key = this.keyMap[e.key];
    if (key) {
      if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'ArrowDown') e.preventDefault();
      this.keys[key] = true;
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    const key = this.keyMap[e.key];
    if (key) {
      this.keys[key] = false;
    }
  };
}
