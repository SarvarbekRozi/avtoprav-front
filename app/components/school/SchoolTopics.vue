<script setup lang="ts">
/** Guruh bo'yicha mavzular, eng zaifidan boshlab — darsda nimani takrorlash kerakligi. */
const props = defineProps<{ group: string }>()
const i18n = useI18n()
const auth = useAuthStore()

interface Topic { topic_id: number, name: string, students: number, answers: number, accuracy: number }

const { data, error, refresh } = useAsyncData('school-topics',
  () => apiFetch<{ data: Topic[] }>('/school/topics', { query: props.group ? { group: props.group } : {} }),
  { server: false, lazy: true, watch: [() => props.group, () => auth.user?.locale] })
</script>

<template>
  <div class="card p-5">
    <h2 class="text-base font-semibold" style="color: var(--text-1)">
      {{ i18n.t({ uz: 'Eng ko\'p xato qilinayotgan mavzular', kr: 'Энг кўп хато қилинаётган мавзулар' }) }}
      <template v-if="group"> · {{ group }}</template>
    </h2>
    <p class="mt-1 text-sm" style="color: var(--text-3)">
      {{ i18n.t({ uz: 'Foiz — o\'quvchilarning shu mavzudagi to\'g\'ri javoblari ulushi.', kr: 'Фоиз — ўқувчиларнинг шу мавзудаги тўғри жавоблари улуши.' }) }}
    </p>

    <div v-if="error" class="mt-4 text-sm flex items-center gap-3" style="color: var(--text-3)">
      {{ i18n.t({ uz: 'Yuklanmadi.', kr: 'Юкланмади.' }) }}
      <button type="button" class="btn-outline" @click="refresh()">{{ i18n.t({ uz: 'Qayta urinish', kr: 'Қайта уриниш' }) }}</button>
    </div>
    <div v-else-if="!data" class="mt-4 h-40 rounded-xl animate-pulse" style="background: var(--surface-inset)" />
    <p v-else-if="!data.data.length" class="mt-4 text-sm" style="color: var(--text-3)">
      {{ i18n.t({ uz: 'O\'quvchilar test yechishni boshlagach, bu yerda zaif mavzular chiqadi.', kr: 'Ўқувчилар тест ечишни бошлагач, бу ерда заиф мавзулар чиқади.' }) }}
    </p>
    <ul v-else class="mt-4 grid gap-4">
      <li v-for="t in data.data" :key="t.topic_id">
        <div class="flex items-baseline justify-between gap-4 text-sm" style="color: var(--text-1)">
          <span class="min-w-0">{{ t.name }}</span>
          <b class="font-semibold tabular-nums">{{ t.accuracy }}%</b>
        </div>
        <div class="track mt-1.5"><i :style="{ width: `${t.accuracy}%` }" /></div>
        <div class="mt-1 text-xs" style="color: var(--text-3)">
          {{ i18n.t({ uz: `${t.students} o'quvchi, ${t.answers} javob`, kr: `${t.students} ўқувчи, ${t.answers} жавоб` }) }}
        </div>
      </li>
    </ul>
  </div>
</template>
