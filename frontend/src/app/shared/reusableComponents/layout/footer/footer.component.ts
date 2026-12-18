import { Component } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [TranslateModule],
  styles: [
    `
      .snow-footer {
        position: relative;
        overflow: hidden;
      }
      .snow-layer {
        pointer-events: none;
        position: absolute;
        inset: 0;
        overflow: hidden;
      }
      .flake {
        position: absolute;
        top: -12px;
        color: #93c5fd;
        opacity: 0.7;
        font-size: 11px;
        animation: snowfall linear infinite;
      }
      @keyframes snowfall {
        0% {
          transform: translateY(-10px) translateX(0) rotate(0deg);
          opacity: 0;
        }
        15% {
          opacity: 0.75;
        }
        85% {
          opacity: 0.75;
        }
        100% {
          transform: translateY(48px) translateX(14px) rotate(180deg);
          opacity: 0;
        }
      }
    `,
  ],
  template: `
    <div
      class="snow-footer flex h-10 items-center justify-between border-t border-gray-200 bg-gradient-to-r from-white via-sky-50/40 to-white px-5 text-xs text-gray-500"
    >
      <div class="snow-layer" aria-hidden="true">
        @for (f of flakes; track $index) {
          <span
            class="flake"
            [style.left.%]="f.left"
            [style.animation-duration.s]="f.dur"
            [style.animation-delay.s]="f.delay"
            [style.font-size.px]="f.size"
          >❄</span>
        }
      </div>

      <div class="relative z-10 flex items-center gap-3">
        <img
          src="assets/logos/pingo_doce.png"
          alt="Pingo Doce"
          class="h-5 rounded-sm object-contain"
        />
        <span>{{ 'app.footer' | translate }}</span>
        <span class="hidden text-[11px] font-medium text-emerald-700 sm:inline">🎄 Boas Festas</span>
      </div>
      <div class="relative z-10 flex items-center gap-2">
        <span class="text-[11px] text-gray-400">Powered by</span>
        <img
          src="assets/logos/levelsource.png"
          alt="Levelsource"
          class="h-5 object-contain"
        />
      </div>
    </div>
  `,
})
export class FooterComponent {
  protected readonly flakes = [
    { left: 4, dur: 5.5, delay: 0, size: 10 },
    { left: 11, dur: 7.0, delay: 1.2, size: 8 },
    { left: 19, dur: 6.0, delay: 2.5, size: 11 },
    { left: 28, dur: 5.2, delay: 0.8, size: 9 },
    { left: 37, dur: 6.8, delay: 3.1, size: 10 },
    { left: 46, dur: 5.8, delay: 1.7, size: 8 },
    { left: 55, dur: 6.4, delay: 0.4, size: 11 },
    { left: 64, dur: 5.4, delay: 2.2, size: 9 },
    { left: 73, dur: 7.2, delay: 1.0, size: 10 },
    { left: 82, dur: 6.1, delay: 2.9, size: 8 },
    { left: 90, dur: 5.6, delay: 0.6, size: 11 },
    { left: 96, dur: 6.7, delay: 1.9, size: 9 },
  ];
}
