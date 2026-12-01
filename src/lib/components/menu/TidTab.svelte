<!--
  The menu's Tid tab ("The menu has tabs, with every value locked behind "Ändra""): the automatic prune, set apart by a
  line; full time, entered as a week and shown with the day it gives; the split; and the flex-day calendar, its padlock
  shut and today's month showing each time the tab is chosen. It is drawn anew when the date has changed, so each value
  reads today's: <TidTab />
-->
<script lang="ts">
  import { app } from '$lib/app.svelte'
  import {
    cancelComing,
    firstOfNextMonth,
    saveFullTime,
    valuesOn,
    weekText,
    WEEKDAYS,
  } from '$lib/modules/menu/workTime'
  import { localDay } from '$lib/modules/shared/counting'
  import { dayAndMonth } from '$lib/modules/shared/dates'
  import type { Day } from '$lib/modules/shared/record'
  import { durationInField, durationText, fitsShape, readDuration, WEEK } from '$lib/modules/shared/timeInput'
  import FlexCalendar from './FlexCalendar.svelte'
  import HistoryRow from './HistoryRow.svelte'
  import LockedValue from './LockedValue.svelte'
  import SplitSlider from './SplitSlider.svelte'

  // === State ===

  const today = localDay(Date.now())
  /** Full time as the menu shows it: in force today, the value saved for later as coming, the earlier ones */
  let full = $derived(
    app.record ? valuesOn(app.record.fullTime, today) : { now: undefined, coming: undefined, earlier: [] },
  )
  let fullWeek = $derived((full.now?.minutes ?? 0) * WEEKDAYS)
  let fullEarlier = $derived(
    full.earlier.map((e) => ({
      text: `${weekText(e.value.minutes * WEEKDAYS)} / vecka`,
      from: e.from,
      until: e.until,
    })),
  )

  // === Helpers ===

  /** Heltid saved for a later day taken back, or the reason it is refused */
  function cancelFull(from: Day): string | null {
    if (!app.record) return null
    const result = cancelComing(app.record, 'full', from)
    if ('refusal' in result) return result.refusal
    void app.saveSettings(result)
    return null
  }

  /** Heltid saved as a week from its date, or the reason it is refused */
  function saveFull(week: number, from: Day): string | null {
    if (!app.record) return null
    const result = saveFullTime(app.record, week, from)
    if ('refusal' in result) return result.refusal
    void app.saveSettings(result)
    return null
  }
</script>

<HistoryRow />
<div>
  <LockedValue
    label="Heltid"
    text={`${weekText(fullWeek)} / vecka`}
    note={`${durationText(fullWeek / WEEKDAYS)} / dag`}
    coming={full.coming ? `${weekText(full.coming.minutes * WEEKDAYS)} från ${dayAndMonth(full.coming.from)}` : ''}
    cancelComing={() => (full.coming ? cancelFull(full.coming.from) : null)}
    fieldText={durationInField(fullWeek)}
    fits={(text) => fitsShape(text, WEEK)}
    read={(typed) => readDuration(typed, WEEK)}
    waiting={weekText}
    save={saveFull}
    dated
    opensOn={firstOfNextMonth(today)}
    earlier={fullEarlier}
  />
  <SplitSlider />
</div>
<section>
  <span class="label">Flexledig</span>
  <FlexCalendar />
</section>

<style>
  /* === Layout === */

  section {
    display: grid;
    gap: var(--spacing-md);
  }

  .label {
    min-width: var(--menu-label-width);
    color: var(--menu-text-muted);
  }
</style>
