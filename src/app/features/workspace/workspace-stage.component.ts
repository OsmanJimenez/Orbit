import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ApplicationFrameComponent } from '../../integrations/application-frame/application-frame.component';
import { WorkspaceService } from './workspace.service';

@Component({
  selector: 'orb-workspace-stage',
  standalone: true,
  imports: [ApplicationFrameComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="stage"
      [class.stage--visible]="workspace.viewMode() === 'workspace'"
      [class.stage--immersive]="workspace.immersive()"
      [attr.aria-hidden]="workspace.viewMode() !== 'workspace'"
    >
      <!-- Track by stable instanceId in immutable domOrderedTabs so tab reordering NEVER moves iframes -->
      @for (tab of workspace.domOrderedTabs(); track tab.instanceId) {
        <orb-application-frame
          [tab]="tab"
          [active]="
            workspace.viewMode() === 'workspace' &&
            workspace.activeSessionKey() === tab.sessionKey
          "
        />
      }
    </div>
  `,
  styles: `
    .stage {
      position: fixed;
      inset: var(--orb-topbar-height) 0 0 0;
      background: var(--orb-bg);
      visibility: hidden;
      opacity: 0;
      pointer-events: none;
      z-index: 10;
    }

    .stage--visible {
      visibility: visible;
      opacity: 1;
      pointer-events: auto;
    }

    .stage--immersive {
      inset: 0 !important;
    }

    @media (max-width: 767px) {
      .stage {
        inset: 0 0 calc(var(--orb-mobile-bar-height) + env(safe-area-inset-bottom, 0px)) 0;
      }
    }
  `,
})
export class WorkspaceStageComponent {
  protected readonly workspace = inject(WorkspaceService);
}
