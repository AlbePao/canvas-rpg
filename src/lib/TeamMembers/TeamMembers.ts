import type { TeamMember } from './teamMembers.types';

function createTeamMembers(): Readonly<{
  add: (memberKey: string) => void;
  swapPosition: (memberKey1: string, memberKey2: string) => void;
  getAll: () => TeamMember[];
  get: (memberKey: string) => TeamMember | null;
}> {
  const membersMap = new Map<string, TeamMember>();

  return {
    add(memberKey: string): void {
      const existing = membersMap.get(memberKey);

      if (!existing) {
        // TODO: add a registry of team members
        membersMap.set(memberKey, {} as TeamMember);
      } else {
        console.warn(`Team member with key "${memberKey}" already exists.`);
      }
    },

    swapPosition(memberKey1: string, memberKey2: string): void {
      const member1 = membersMap.get(memberKey1);
      const member2 = membersMap.get(memberKey2);

      if (member1 && member2) {
        const tempOrder = member1.order;
        member1.order = member2.order;
        member2.order = tempOrder;
      } else {
        console.warn(`Cannot swap positions: one or both team members not found.`);
      }
    },

    getAll(): TeamMember[] {
      return [...membersMap.values()].sort((a, b) => a.order - b.order);
    },

    get(memberKey: string): TeamMember | null {
      return membersMap.get(memberKey) ?? null;
    },
  } as const;
}

export const TeamMembers = createTeamMembers();
