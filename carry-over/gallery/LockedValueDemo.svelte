<!--
  The locked value at work, for the gallery, inside a box standing in for TimeFold's menu: a name, saved at once, and a
  week dated from a day, with a coming value to take back, its earlier values, and a refusal over 60 hours.
-->
<script lang="ts">
  import '../calendar/tokens.css'
  import '../fields/tokens.css'
  import '../fields/fields.css'
  import '../locked-value/tokens.css'
  import '../locked-value/buttons.css'
  import LockedValue from '../locked-value/LockedValue.svelte'
  import { fitsPersonName } from '../fields/takes'
  import { durationInField, durationText, fitsShape, readDuration, WEEK } from '../fields/timeInput'
  import {
    earlierValues,
    firstOfNextMonth,
    valuesOn,
    withEntry,
    withoutEntry,
    type FromDay,
  } from '../dated-settings/dated'
  import { localDay, monthAfter } from '../calendar/calendar'
  import { dayAndMonth } from '../calendar/dates'

  // === State ===

  const today = localDay(Date.now())
  const first = monthAfter(`${today.slice(0, 8)}01`, -6)

  let name = $state('Anna')
  let weeks = $state<FromDay<{ minutes: number }>[]>([
    { from: first, minutes: 38 * 60 },
    { from: monthAfter(first, 3), minutes: 38 * 60 + 15 },
  ])
  let on = $derived(valuesOn(weeks, today))
  let now = $derived(on.now?.minutes ?? 0)
</script>

<div class="menu" data-surface="menu">
  <LockedValue
    label="Namn"
    text={name}
    fieldText={name}
    fits={fitsPersonName}
    read={(typed) => typed.trim() || null}
    save={(value) => {
      name = value
      return null
    }}
    capital
  />
  <LockedValue
    label="Heltid"
    text="{durationText(now)} / vecka"
    coming={on.coming ? `${durationText(on.coming.minutes)} / vecka från ${dayAndMonth(on.coming.from)}` : ''}
    cancelComing={() => {
      if (on.coming) weeks = withoutEntry(weeks, on.coming.from)
      return null
    }}
    fieldText={durationInField(now)}
    fits={(text) => fitsShape(text, WEEK)}
    read={(typed) => readDuration(typed, WEEK)}
    waiting={(minutes) => durationText(minutes)}
    save={(minutes, from) => {
      if (minutes > 60 * 60) return 'Högst 60h i veckan.'
      weeks = withEntry(weeks, from, { minutes })
      return null
    }}
    dated
    opensOn={firstOfNextMonth(today)}
    {first}
    earlier={earlierValues(weeks.filter((w) => w.from <= today)).map((e) => ({
      text: `${durationText(e.value.minutes)} / vecka`,
      from: e.from,
      until: e.until,
    }))}
  />
</div>

<style>
  /* The box the floating calendar stays inside, as TimeFold's menu: its backdrop-filter makes it the box position:
     fixed is placed in */
  .menu {
    position: relative;
    max-width: 520px;
    padding: 12px 16px;
    border-radius: var(--radius-md);
    background: var(--menu-frost);
    color: var(--menu-text);
    font-size: var(--text-size-body);
    backdrop-filter: blur(12px);
  }
</style>
