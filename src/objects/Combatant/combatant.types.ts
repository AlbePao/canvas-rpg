import type { GameObjectConfig } from '../../lib/GameObject/gameObject.types';
import type { TeamMember } from '../../lib/TeamMembers/teamMembers.types';

export type CombatantConfig = GameObjectConfig & TeamMember;

export type CombatantSide = 'player' | 'opponent';
