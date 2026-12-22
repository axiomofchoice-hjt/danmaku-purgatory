/** Double-strike copies: the delayed replay of a triggered weapon effect. */

import type { GameWorld } from '../core/world';
import { damageEnemy, landSplashEffect } from './damage';
import { applyFlashbang } from './flashbang';
import { spawnBurst } from './fx';

/**
 * Land every copied effect whose delay has run out. A 溅射特效 copy repeats
 * the same circular burst at the hit point; a 暴击特效 copy deals the extra
 * damage from the trigger again to the same enemy. Neither copy can trigger
 * another effect, count toward the next copy, execute or apply other bonuses.
 */
export function updateEffectCopies(world: GameWorld, dt: number) {
  const copies = world.effectCopies;
  for (let i = copies.length - 1; i >= 0; i--) {
    const copy = copies[i];
    copy.delay -= dt;
    if (copy.delay > 0) continue;
    copies.splice(i, 1);

    if (copy.kind === 'splash') {
      landSplashEffect(world, copy.color, copy.x, copy.y);
      continue;
    }

    const enemy = world.enemies.find((other) => other.id === copy.enemyId);
    if (!enemy || enemy.dead) continue;
    const damage = copy.damage ?? 0;
    damageEnemy(
      world,
      enemy,
      damage,
      enemy.x,
      enemy.y,
      true,
      undefined,
      true,
    );
    world.floaters.push({
      x: enemy.x,
      y: enemy.y - enemy.radius - 10,
      text: `暴击 ${Math.round(damage)}`,
      color: '#ffd166',
      life: 0.7,
      maxLife: 0.7,
      size: 16,
    });
    spawnBurst(world, enemy.x, enemy.y, '#ffd166', 7, 160, 0.3);
    applyFlashbang(world, enemy);
  }
}
