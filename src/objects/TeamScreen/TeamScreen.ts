import { MenuScreen } from '../MenuScreen';
import { MENU_SCREEN_GO_BACK_OPTION } from '../MenuScreen/menuScreen.constants';
import type { TeamMember } from './teamScreen.types';

export class TeamScreen extends MenuScreen<TeamMember> {
  constructor() {
    super({
      id: 'team',
      closeTransition: 'fadeBlack',
    });

    this.setItems([MENU_SCREEN_GO_BACK_OPTION]);
  }
}
