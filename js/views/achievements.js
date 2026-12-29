// Achievements & Streak screen (placeholder for upcoming badges & milestones)
import { ICO } from '../core/icons.js';
import { tr } from '../core/i18n.js';
import { store } from '../core/state.js';
import { getStreakStats } from '../core/analytics.js';

function formatDaysLabel(count, lang) {
  if (lang !== 'uk') return count === 1 ? 'day' : 'days';
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return 'день';
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'дні';
  return 'днів';
}

export function renderAchievementsTab() {
  const uk = store.state.lang === 'uk';
  const streak = getStreakStats();
  const hasStreak = streak.current > 0;
  const daysWord = formatDaysLabel(streak.current, store.state.lang);

  return `
    <div id="achievements-screen-root" class="space-y-4 animate-fade max-w-2xl mx-auto">
      <div class="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        <button data-action="close-achievements" aria-label="${uk ? 'Назад' : 'Back'}" class="justify-self-start w-10 h-10 rounded-full bg-[var(--card)] border border-[var(--border)] inline-flex items-center justify-center hover:opacity-80 cursor-pointer shrink-0">${ICO.chevL}</button>
        <h2 class="inline-flex items-center gap-2 text-lg sm:text-xl font-extrabold tracking-tight text-center">
          <span class="inline-flex items-center" style="color:var(--warning-text)">${ICO.trophy}</span>
          <span>${tr('achievementsTitle')}</span>
        </h2>
        <div></div>
      </div>

      <section class="ed-card bg-[var(--card)] border border-[var(--border)] p-5 sm:p-6 space-y-5">
        <div class="flex flex-col items-center text-center gap-2">
          <div class="w-16 h-16 rounded-full inline-flex items-center justify-center" style="background:${hasStreak ? 'rgba(249,115,22,0.16)' : 'var(--background)'};color:${hasStreak ? 'var(--streak-text)' : 'var(--muted-foreground)'}">
            <span class="scale-[1.75] inline-flex">${ICO.flame}</span>
          </div>
          <div class="text-4xl sm:text-5xl font-extrabold tracking-tight tabular-nums leading-none mt-1">${streak.current}</div>
          <div class="text-sm font-semibold text-[var(--muted-foreground)]">${tr('streakTitle')} · ${daysWord}</div>
          <div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold mt-1" style="${streak.loggedToday ? 'background:var(--ed-matcha);color:#1c1c1e' : 'background:var(--background);color:var(--muted-foreground)'}">
            ${streak.loggedToday ? `✓ ${tr('streakLoggedToday')}` : tr('streakKeepGoing')}
          </div>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div class="rounded-2xl bg-[var(--background)] border border-[var(--border)] p-3.5 text-center">
            <div class="text-[11px] font-medium text-[var(--muted-foreground)]">${tr('streakBest')}</div>
            <div class="text-2xl font-extrabold tabular-nums mt-0.5">${streak.best}</div>
          </div>
          <div class="rounded-2xl bg-[var(--background)] border border-[var(--border)] p-3.5 text-center">
            <div class="text-[11px] font-medium text-[var(--muted-foreground)]">${tr('streakActiveDays')}</div>
            <div class="text-2xl font-extrabold tabular-nums mt-0.5">${streak.totalDays}</div>
          </div>
        </div>
      </section>

      <section class="ed-card bg-[var(--card)] border border-[var(--border)] border-dashed p-6 sm:p-8 text-center space-y-2.5">
        <div class="w-12 h-12 mx-auto rounded-full inline-flex items-center justify-center" style="background:var(--ed-lav-soft);color:var(--focus-ring)">
          <span class="scale-125 inline-flex">${ICO.trophy}</span>
        </div>
        <h3 class="text-base sm:text-lg font-extrabold tracking-tight">${tr('achievementsSoonTitle')}</h3>
        <p class="text-xs sm:text-sm text-[var(--muted-foreground)] max-w-md mx-auto leading-relaxed">${tr('achievementsSoonDesc')}</p>
      </section>
    </div>
  `;
}
