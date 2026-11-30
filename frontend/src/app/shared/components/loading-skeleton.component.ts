import { Component, Input, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'app-loading-skeleton',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="skeleton-block shimmer" [style.height]="height" [style.borderRadius]="borderRadius"></div>
  `,
  styles: [`
    .skeleton-block {
      width: 100%;
      background: #e2e8f0;
      border-radius: 10px;
    }
    .shimmer {
      position: relative;
      overflow: hidden;
      &::after {
        content: '';
        position: absolute;
        top: 0; right: 0; bottom: 0; left: 0;
        transform: translateX(-100%);
        background-image: linear-gradient(
          90deg,
          rgba(255,255,255,0) 0,
          rgba(255,255,255,0.4) 20%,
          rgba(255,255,255,0.6) 60%,
          rgba(255,255,255,0)
        );
        animation: shimmer 1.5s infinite;
      }
    }
    @keyframes shimmer { 100% { transform: translateX(100%); } }
  `],
})
export class LoadingSkeletonComponent {
  @Input() height: string = '60px';
  @Input() borderRadius: string = '10px';
  @Input() type: 'cards' | 'table' | 'block' = 'block';
}
