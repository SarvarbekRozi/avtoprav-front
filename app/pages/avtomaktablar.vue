<script setup lang="ts">
/**
 * Avtomaktablar uchun reklama sahifasi — ochiq, SSR (qidiruvda chiqishi uchun).
 *
 * Kabinetning o'zi `/avtomaktab` da. Bu sahifa sotadi: nima beradi, qanday
 * ishlaydi, narxlar, savollar. Tugmalar ro'yxatdan o'tmagan odamni
 * `/register?as=school` ga olib boradi — u yerda hisob bilan birga
 * avtomaktab kabineti ham ochiladi.
 *
 * `layout: false`: sahifa saytning ilova qismidan (sidebar) tashqarida,
 * o'zining yuqori paneli bilan.
 */
definePageMeta({ layout: false })

const i18n = useI18n()
const auth = useAuthStore()
const theme = useTheme()

useSeoMeta({
  title: () => i18n.t({ uz: 'Avtomaktablar uchun | Avtoprav', kr: 'Автомактаблар учун | Avtoprav' }),
  description: () => i18n.t({
    uz: 'O\'quvchilaringizga Avtoprav Premium oching va imtihonga kim tayyor ekanini kuzating: tayyorlik foizi, imtihon natijalari, zaif mavzular. 20 tadan 100 tagacha o\'quvchi uchun tariflar.',
    kr: 'Ўқувчиларингизга Avtoprav Премиум очинг ва имтиҳонга ким тайёр эканини кузатинг: тайёрлик фоизи, имтиҳон натижалари, заиф мавзулар. 20 тадан 100 тагача ўқувчи учун тарифлар.',
  }),
})

/**
 * Tugma qayerga olib borishi hisob holatiga bog'liq. Faqat brauzerda
 * hisoblanadi: serverda foydalanuvchi noma'lum, aks holda gidratsiyada
 * havola almashib qoladi.
 */
const mounted = ref(false)
onMounted(() => { mounted.value = true })
const registered = computed(() => mounted.value && !!auth.user && !auth.user.is_guest)
const hasSchool = computed(() => registered.value && !!auth.user?.school)

const REGISTER = '/register?as=school&redirect=/avtomaktab'
const startTo = computed(() => registered.value ? '/avtomaktab' : REGISTER)
const startLabel = computed(() => hasSchool.value
  ? i18n.t({ uz: 'Kabinetga o\'tish', kr: 'Кабинетга ўтиш' })
  : registered.value
    ? i18n.t({ uz: 'Kabinet ochish', kr: 'Кабинет очиш' })
    : i18n.t({ uz: 'Bepul ro\'yxatdan o\'tish', kr: 'Бепул рўйхатдан ўтиш' }))

function onChoose() {
  navigateTo(hasSchool.value ? '/avtomaktab?tab=seats' : startTo.value)
}

const themeLabel = computed(() => theme.isDark.value
  ? i18n.t({ uz: 'Yorug\' rejimga o\'tish', kr: 'Ёруғ режимга ўтиш' })
  : i18n.t({ uz: 'Qorong\'i rejimga o\'tish', kr: 'Қоронғи режимга ўтиш' }))

const facts = computed(() => [
  { value: '67', label: i18n.t({ uz: 'imtihon bileti', kr: 'имтиҳон билети' }) },
  { value: '20', label: i18n.t({ uz: 'savollik sinov imtihoni', kr: 'саволлик синов имтиҳони' }) },
  { value: '2', label: i18n.t({ uz: 'alifbo: lotin va kirill', kr: 'алифбо: лотин ва кирилл' }) },
  { value: '24/7', label: i18n.t({ uz: 'telefon va kompyuterda', kr: 'телефон ва компьютерда' }) },
])

const features = computed(() => [
  {
    icon: 'users',
    title: i18n.t({ uz: 'O\'quvchini bir daqiqada qo\'shasiz', kr: 'Ўқувчини бир дақиқада қўшасиз' }),
    text: i18n.t({ uz: 'Ismlar ro\'yxatini qo\'yasiz — sayt har biriga login va parol beradi. Ularni tarqatma varaqcha qilib chop etasiz.', kr: 'Исмлар рўйхатини қўясиз — сайт ҳар бирига логин ва пароль беради. Уларни тарқатма варақча қилиб чоп этасиз.' }),
  },
  {
    icon: 'crown',
    title: i18n.t({ uz: 'Har bir o\'quvchiga Premium', kr: 'Ҳар бир ўқувчига Премиум' }),
    text: i18n.t({ uz: 'Cheksiz testlar, barcha biletlar, xatolar ustida ishlash va AI tushuntirishlar — hammasi ochiq.', kr: 'Чексиз тестлар, барча билетлар, хатолар устида ишлаш ва AI тушунтиришлар — ҳаммаси очиқ.' }),
  },
  {
    icon: 'gauge',
    title: i18n.t({ uz: 'Kim tayyor — foizda ko\'rinadi', kr: 'Ким тайёр — фоизда кўринади' }),
    text: i18n.t({ uz: 'Har bir o\'quvchining tayyorligi, sinov imtihonlari, to\'g\'ri javoblari va oxirgi mashq kuni.', kr: 'Ҳар бир ўқувчининг тайёрлиги, синов имтиҳонлари, тўғри жавоблари ва охирги машқ куни.' }),
  },
  {
    icon: 'target',
    title: i18n.t({ uz: 'Darsda nimani takrorlashni bilasiz', kr: 'Дарсда нимани такрорлашни биласиз' }),
    text: i18n.t({ uz: 'Guruh eng ko\'p xato qilayotgan mavzular ro\'yxati — dars rejasini shunga qarab tuzasiz.', kr: 'Гуруҳ энг кўп хато қилаётган мавзулар рўйхати — дарс режасини шунга қараб тузасиз.' }),
  },
  {
    icon: 'bell',
    title: i18n.t({ uz: 'Dangasalar darhol ko\'rinadi', kr: 'Дангасалар дарҳол кўринади' }),
    text: i18n.t({ uz: 'Bir haftadan beri shug\'ullanmaganlarni bitta belgi bilan ajratasiz va vaqtida eslatasiz.', kr: 'Бир ҳафтадан бери шуғулланмаганларни битта белги билан ажратасиз ва вақтида эслатасиз.' }),
  },
  {
    icon: 'layers',
    title: i18n.t({ uz: 'Guruhlar bo\'yicha', kr: 'Гуруҳлар бўйича' }),
    text: i18n.t({ uz: 'O\'quvchilarni guruhlarga ajratasiz: statistika va zaif mavzular har guruh uchun alohida.', kr: 'Ўқувчиларни гуруҳларга ажратасиз: статистика ва заиф мавзулар ҳар гуруҳ учун алоҳида.' }),
  },
])

const steps = computed(() => [
  { title: i18n.t({ uz: 'Ro\'yxatdan o\'ting', kr: 'Рўйхатдан ўтинг' }), text: i18n.t({ uz: 'Avtomaktab nomi va telefon — kabinet bepul ochiladi.', kr: 'Автомактаб номи ва телефон — кабинет бепул очилади.' }) },
  { title: i18n.t({ uz: 'Tarif tanlang', kr: 'Тариф танланг' }), text: i18n.t({ uz: 'Payme yoki karta orqali to\'laysiz, joylar shu zahoti ochiladi.', kr: 'Payme ёки карта орқали тўлайсиз, жойлар шу заҳоти очилади.' }) },
  { title: i18n.t({ uz: 'O\'quvchilarni qo\'shing', kr: 'Ўқувчиларни қўшинг' }), text: i18n.t({ uz: 'Login va parollarni tarqatasiz — o\'quvchi telefonda kiradi.', kr: 'Логин ва паролларни тарқатасиз — ўқувчи телефонда киради.' }) },
  { title: i18n.t({ uz: 'Natijani kuzating', kr: 'Натижани кузатинг' }), text: i18n.t({ uz: 'Kim tayyor, kim orqada qolayotgani kabinetda ko\'rinib turadi.', kr: 'Ким тайёр, ким орқада қолаётгани кабинетда кўриниб туради.' }) },
])

const faq = computed(() => [
  {
    q: i18n.t({ uz: 'Ishlatilmagan joylar kuyib ketadimi?', kr: 'Ишлатилмаган жойлар куйиб кетадими?' }),
    a: i18n.t({ uz: 'Yo\'q. Joy o\'quvchi qo\'shilganda sarflanadi va Premium muddati o\'sha kundan sanaladi. Bugun 10 ta, bir oydan keyin yana 10 ta qo\'shishingiz mumkin.', kr: 'Йўқ. Жой ўқувчи қўшилганда сарфланади ва Премиум муддати ўша кундан саналади. Бугун 10 та, бир ойдан кейин яна 10 та қўшишингиз мумкин.' }),
  },
  {
    q: i18n.t({ uz: 'O\'quvchi hisobi qanday ochiladi?', kr: 'Ўқувчи ҳисоби қандай очилади?' }),
    a: i18n.t({ uz: 'Siz ismini yozasiz, sayt login va parol yaratadi. O\'quvchi shu bilan avtoprav.uz da yoki ilovada kiradi. Parolni unutsa, kabinetdan yangisini berasiz.', kr: 'Сиз исмини ёзасиз, сайт логин ва пароль яратади. Ўқувчи шу билан avtoprav.uz да ёки иловада киради. Паролни унутса, кабинетдан янгисини берасиз.' }),
  },
  {
    q: i18n.t({ uz: 'O\'quvchi imtihonga ulgurmasa-chi?', kr: 'Ўқувчи имтиҳонга улгурмаса-чи?' }),
    a: i18n.t({ uz: 'Kabinetdan muddatini uzaytirasiz: buning uchun yana bitta joy ishlatiladi va kunlar qo\'shiladi.', kr: 'Кабинетдан муддатини узайтирасиз: бунинг учун яна битта жой ишлатилади ва кунлар қўшилади.' }),
  },
  {
    q: i18n.t({ uz: 'Xato qo\'shib qo\'ysam?', kr: 'Хато қўшиб қўйсам?' }),
    a: i18n.t({ uz: 'O\'quvchi hali kirmagan bo\'lsa, uni o\'chirasiz va joy qaytadi. Ismini va guruhini istalgan payt o\'zgartirasiz.', kr: 'Ўқувчи ҳали кирмаган бўлса, уни ўчирасиз ва жой қайтади. Исмини ва гуруҳини исталган пайт ўзгартирасиз.' }),
  },
  {
    q: i18n.t({ uz: 'Qanday to\'layman?', kr: 'Қандай тўлайман?' }),
    a: i18n.t({ uz: 'Payme orqali (Uzcard, Humo) yoki kartaga o\'tkazma bilan. Karta to\'lovi tasdiqlangach joylar kabinetda ochiladi.', kr: 'Payme орқали (Uzcard, Humo) ёки картага ўтказма билан. Карта тўлови тасдиқлангач жойлар кабинетда очилади.' }),
  },
  {
    q: i18n.t({ uz: 'Avval sinab ko\'rsa bo\'ladimi?', kr: 'Аввал синаб кўрса бўладими?' }),
    a: i18n.t({ uz: 'Ha. Ro\'yxatdan o\'ting va @avtoprav_admin ga yozing — bir guruh uchun bepul sinov joylarini ochib beramiz.', kr: 'Ҳа. Рўйхатдан ўтинг ва @avtoprav_admin га ёзинг — бир гуруҳ учун бепул синов жойларини очиб берамиз.' }),
  },
])

/** Kabinet ko'rinishi — namunaviy, haqiqiy odamlar emas. */
const demoRows = computed(() => [
  { name: 'Aziza Rahimova', group: 'B-12', pct: 92, last: i18n.t({ uz: 'Bugun', kr: 'Бугун' }) },
  { name: 'Bekzod Tursunov', group: 'B-12', pct: 78, last: i18n.t({ uz: 'Kecha', kr: 'Кеча' }) },
  { name: 'Dilnoza Karimova', group: 'B-14', pct: 54, last: i18n.t({ uz: '3 kun oldin', kr: '3 кун олдин' }) },
  { name: 'Jasur Aliyev', group: 'B-14', pct: 23, last: i18n.t({ uz: '9 kun oldin', kr: '9 кун олдин' }) },
])
const tone = (pct: number) => pct >= 80 ? 'ok' : pct >= 50 ? 'mid' : 'low'
</script>

<template>
  <div class="lp">
    <!-- ═══ Yuqori panel ═══ -->
    <header class="top">
      <div class="wrap top-in">
        <NuxtLink to="/" class="brand">
          <img src="/logo-mark.svg" alt="" aria-hidden="true" width="34" height="34">
          <span>Avtoprav</span>
          <span class="brand-tag">{{ i18n.t({ uz: 'avtomaktablar uchun', kr: 'автомактаблар учун' }) }}</span>
        </NuxtLink>
        <nav class="top-nav">
          <a href="#tariflar" class="top-link hide-sm">{{ i18n.t({ uz: 'Tariflar', kr: 'Тарифлар' }) }}</a>
          <a href="#savollar" class="top-link hide-sm">{{ i18n.t({ uz: 'Savollar', kr: 'Саволлар' }) }}</a>
          <div class="seg" role="group" :aria-label="i18n.t({ uz: 'Alifbo', kr: 'Алифбо' })">
            <button type="button" :aria-pressed="i18n.locale.value === 'uz_latn'" @click="i18n.setLocale('uz_latn')">Lot</button>
            <button type="button" :aria-pressed="i18n.locale.value === 'uz_cyrl'" @click="i18n.setLocale('uz_cyrl')">Кир</button>
          </div>
          <button type="button" class="icon-btn" :title="themeLabel" :aria-label="themeLabel" @click="theme.toggle()">
            <AppIcon :name="theme.isDark.value ? 'sun' : 'moon'" :size="17" />
          </button>
          <NuxtLink v-if="!registered" to="/login?as=school&redirect=/avtomaktab" class="top-link">{{ i18n.t({ uz: 'Kirish', kr: 'Кириш' }) }}</NuxtLink>
        </nav>
      </div>
    </header>

    <main>
      <!-- ═══ Hero ═══ -->
      <section class="wrap hero">
        <div class="hero-copy">
          <p class="hero-eyebrow"><AppIcon name="graduation" :size="16" /> {{ i18n.t({ uz: 'Avtomaktablar va o\'quv markazlari uchun', kr: 'Автомактаблар ва ўқув марказлари учун' }) }}</p>
          <h1 class="hero-title">
            {{ i18n.t({ uz: 'O\'quvchilaringiz imtihonga tayyormi? Endi', kr: 'Ўқувчиларингиз имтиҳонга тайёрми? Энди' }) }}
            <span class="accent">{{ i18n.t({ uz: 'har kuni ko\'rib turasiz', kr: 'ҳар куни кўриб турасиз' }) }}</span>
          </h1>
          <p class="hero-sub">
            {{ i18n.t({
              uz: 'Guruhingizga Avtoprav Premium oching: o\'quvchilar telefonda bilet yechadi, siz esa kabinetda kim tayyor, kim orqada qolayotganini va qaysi mavzu qiyin ekanini ko\'rasiz.',
              kr: 'Гуруҳингизга Avtoprav Премиум очинг: ўқувчилар телефонда билет ечади, сиз эса кабинетда ким тайёр, ким орқада қолаётганини ва қайси мавзу қийин эканини кўрасиз.',
            }) }}
          </p>
          <div class="hero-cta">
            <NuxtLink :to="startTo" class="btn-brand btn-lg">{{ startLabel }} <AppIcon name="arrow" :size="18" /></NuxtLink>
            <a href="#tariflar" class="btn-outline btn-lg">{{ i18n.t({ uz: 'Narxlarni ko\'rish', kr: 'Нархларни кўриш' }) }}</a>
          </div>
          <ul class="hero-points">
            <li><AppIcon name="check" :size="16" /> {{ i18n.t({ uz: 'Kabinet bepul', kr: 'Кабинет бепул' }) }}</li>
            <li><AppIcon name="check" :size="16" /> {{ i18n.t({ uz: 'Joylar kuymaydi', kr: 'Жойлар куймайди' }) }}</li>
            <li><AppIcon name="check" :size="16" /> {{ i18n.t({ uz: 'Bepul sinov bor', kr: 'Бепул синов бор' }) }}</li>
          </ul>
        </div>

        <!-- Kabinet ko'rinishi (namuna) -->
        <div class="mock" aria-hidden="true">
          <div class="mock-bar"><i /><i /><i /><span>avtoprav.uz/avtomaktab</span></div>
          <div class="mock-body">
            <div class="mock-head">
              <strong>«Yo'l ustasi» avtomaktabi</strong>
              <span class="mock-btn"><AppIcon name="plus" :size="14" /> {{ i18n.t({ uz: 'O\'quvchi qo\'shish', kr: 'Ўқувчи қўшиш' }) }}</span>
            </div>
            <div class="mock-stats">
              <div><small>{{ i18n.t({ uz: 'O\'quvchilar', kr: 'Ўқувчилар' }) }}</small><b>48</b></div>
              <div><small>{{ i18n.t({ uz: 'O\'rtacha tayyorlik', kr: 'Ўртача тайёрлик' }) }}</small><b>71%</b></div>
              <div><small>{{ i18n.t({ uz: 'Imtihondan o\'tgan', kr: 'Имтиҳондан ўтган' }) }}</small><b>31<em>/48</em></b></div>
            </div>
            <ul class="mock-rows">
              <li v-for="r in demoRows" :key="r.name">
                <span class="mock-name">{{ r.name }}<small>{{ r.group }} · {{ r.last }}</small></span>
                <span class="mock-track"><span :class="`t-${tone(r.pct)}`" :style="{ width: `${r.pct}%` }" /></span>
                <b :class="`c-${tone(r.pct)}`">{{ r.pct }}%</b>
              </li>
            </ul>
            <div class="mock-weak">
              <AppIcon name="target" :size="14" />
              {{ i18n.t({ uz: 'Zaif mavzu: Chorrahalardan o\'tish — 41%', kr: 'Заиф мавзу: Чорраҳалардан ўтиш — 41%' }) }}
            </div>
          </div>
        </div>
      </section>

      <!-- ═══ Raqamlar ═══ -->
      <section class="wrap">
        <ul class="facts">
          <li v-for="f in facts" :key="f.label"><b>{{ f.value }}</b><span>{{ f.label }}</span></li>
        </ul>
      </section>

      <!-- ═══ Imkoniyatlar ═══ -->
      <section class="wrap block">
        <h2 class="h2">{{ i18n.t({ uz: 'Siz nimani olasiz', kr: 'Сиз нимани оласиз' }) }}</h2>
        <p class="lead">{{ i18n.t({ uz: 'O\'quvchi uchun — imtihonga to\'liq tayyorlov. Siz uchun — butun guruh nazorati bitta sahifada.', kr: 'Ўқувчи учун — имтиҳонга тўлиқ тайёрлов. Сиз учун — бутун гуруҳ назорати битта саҳифада.' }) }}</p>
        <ul class="features">
          <li v-for="f in features" :key="f.title" class="card feature">
            <span class="f-icon"><AppIcon :name="f.icon" :size="20" /></span>
            <h3>{{ f.title }}</h3>
            <p>{{ f.text }}</p>
          </li>
        </ul>
      </section>

      <!-- ═══ Qanday ishlaydi ═══ -->
      <section class="wrap block">
        <h2 class="h2">{{ i18n.t({ uz: 'Qanday ishlaydi', kr: 'Қандай ишлайди' }) }}</h2>
        <ol class="steps">
          <li v-for="(s, i) in steps" :key="s.title">
            <span class="step-n">{{ i + 1 }}</span>
            <h3>{{ s.title }}</h3>
            <p>{{ s.text }}</p>
          </li>
        </ol>
      </section>

      <!-- ═══ Tariflar ═══ -->
      <section id="tariflar" class="wrap block anchor">
        <h2 class="h2">{{ i18n.t({ uz: 'Tariflar', kr: 'Тарифлар' }) }}</h2>
        <p class="lead">{{ i18n.t({ uz: 'O\'quvchi qancha ko\'p bo\'lsa, har biriga shuncha arzon. Narx bitta to\'lov, obuna emas.', kr: 'Ўқувчи қанча кўп бўлса, ҳар бирига шунча арзон. Нарх битта тўлов, обуна эмас.' }) }}</p>
        <ClientOnly>
          <SchoolTariffs @choose="onChoose" />
          <template #fallback>
            <div class="tariff-skel"><div v-for="n in 3" :key="n" class="card h-60 animate-pulse" /></div>
          </template>
        </ClientOnly>
        <p class="note">
          {{ i18n.t({ uz: 'Boshqa son, uzoqroq muddat yoki naqd to\'lov kerakmi?', kr: 'Бошқа сон, узоқроқ муддат ёки нақд тўлов керакми?' }) }}
          <a href="https://t.me/avtoprav_admin" target="_blank" rel="noopener">@avtoprav_admin</a>
          {{ i18n.t({ uz: 'ga yozing.', kr: 'га ёзинг.' }) }}
        </p>
      </section>

      <!-- ═══ Savollar ═══ -->
      <section id="savollar" class="wrap block anchor">
        <h2 class="h2">{{ i18n.t({ uz: 'Ko\'p beriladigan savollar', kr: 'Кўп бериладиган саволлар' }) }}</h2>
        <div class="faq">
          <details v-for="item in faq" :key="item.q" class="card">
            <summary>{{ item.q }}<AppIcon name="plus" :size="18" /></summary>
            <p>{{ item.a }}</p>
          </details>
        </div>
      </section>

      <!-- ═══ Yakuniy chaqiriq ═══ -->
      <section class="wrap block">
        <div class="final">
          <div>
            <h2>{{ i18n.t({ uz: 'Bugun guruhingizni ulang', kr: 'Бугун гуруҳингизни уланг' }) }}</h2>
            <p>{{ i18n.t({ uz: 'Ro\'yxatdan o\'tish 1 daqiqa. Kabinet bepul — to\'lovni tarif tanlaganda qilasiz.', kr: 'Рўйхатдан ўтиш 1 дақиқа. Кабинет бепул — тўловни тариф танлаганда қиласиз.' }) }}</p>
          </div>
          <NuxtLink :to="startTo" class="final-btn">{{ startLabel }} <AppIcon name="arrow" :size="18" /></NuxtLink>
        </div>
      </section>
    </main>

    <footer class="wrap foot">
      <span>© Avtoprav</span>
      <NuxtLink to="/maxfiylik">{{ i18n.t({ uz: 'Maxfiylik siyosati', kr: 'Махфийлик сиёсати' }) }}</NuxtLink>
      <NuxtLink to="/shartlar">{{ i18n.t({ uz: 'Foydalanish shartlari', kr: 'Фойдаланиш шартлари' }) }}</NuxtLink>
      <a href="https://t.me/avtoprav_admin" target="_blank" rel="noopener">Telegram</a>
    </footer>
  </div>
</template>

<style scoped>
.lp { min-height: 100vh; background: var(--canvas); color: var(--text-1); }
.wrap { width: 100%; max-width: 1200px; margin: 0 auto; padding: 0 1.25rem; }
@media (min-width: 768px) { .wrap { padding: 0 2rem; } }

/* ── Yuqori panel ── */
.top { position: sticky; top: 0; z-index: 30; background: color-mix(in srgb, var(--canvas) 86%, transparent); backdrop-filter: blur(10px); border-bottom: 1px solid var(--divider); }
.top-in { display: flex; align-items: center; justify-content: space-between; gap: 1rem; height: 4rem; }
.brand { display: inline-flex; align-items: center; gap: 0.6rem; min-width: 0; font-size: 1.2rem; font-weight: 800; letter-spacing: -0.025em; color: var(--text-1); }
.brand img { border-radius: 9px; flex-shrink: 0; }
.brand-tag { padding: 0.2rem 0.55rem; border-radius: 999px; font-size: 0.75rem; font-weight: 600; letter-spacing: 0; color: var(--primary-ink); background: var(--primary-soft); white-space: nowrap; }
@media (max-width: 560px) { .brand-tag { display: none; } }
.top-nav { display: flex; align-items: center; gap: 0.5rem; }
.top-link { padding: 0.5rem 0.7rem; border-radius: 0.6rem; font-size: 0.9375rem; font-weight: 600; color: var(--text-2); white-space: nowrap; }
.top-link:hover { background: var(--surface-inset); color: var(--text-1); }
@media (max-width: 760px) { .hide-sm { display: none; } }
.seg { display: flex; padding: 0.15rem; border-radius: 0.6rem; background: var(--surface-inset); }
.seg button { padding: 0.4rem 0.55rem; border-radius: 0.45rem; font-size: 0.75rem; font-weight: 600; color: var(--text-3); }
.seg button[aria-pressed="true"] { background: var(--surface); color: var(--text-1); box-shadow: var(--shadow-soft); }
.icon-btn { display: grid; place-items: center; width: 2.25rem; height: 2.25rem; border-radius: 0.6rem; color: var(--text-3); background: var(--surface-inset); }

/* ── Hero ── */
.hero { display: grid; gap: 3rem; align-items: center; padding-top: 3.5rem; padding-bottom: 3rem; }
@media (min-width: 1024px) { .hero { grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr); padding-top: 5rem; padding-bottom: 4rem; } }
.hero-eyebrow { display: inline-flex; align-items: center; gap: 0.45rem; padding: 0.35rem 0.8rem; border-radius: 999px; font-size: 0.8125rem; font-weight: 600; color: var(--primary-ink); background: var(--primary-soft); }
.hero-title { margin-top: 1.25rem; font-size: clamp(2rem, 1.3rem + 3vw, 3.4rem); font-weight: 800; line-height: 1.07; letter-spacing: -0.035em; text-wrap: balance; }
.accent { color: var(--primary); }
.hero-sub { margin-top: 1.25rem; max-width: 36rem; font-size: 1.0625rem; line-height: 1.6; color: var(--text-3); }
.hero-cta { display: flex; flex-wrap: wrap; gap: 0.75rem; margin-top: 2rem; }
.btn-lg { height: 3.25rem; padding: 0 1.5rem; font-size: 1rem; font-weight: 700; border-radius: 0.875rem; gap: 0.5rem; }
.hero-points { display: flex; flex-wrap: wrap; gap: 0.5rem 1.25rem; margin-top: 1.5rem; font-size: 0.875rem; font-weight: 500; color: var(--text-2); }
.hero-points li { display: inline-flex; align-items: center; gap: 0.35rem; }
.hero-points :deep(svg) { color: var(--ok); }

/* ── Kabinet namunasi ── */
.mock { border-radius: 1.25rem; overflow: hidden; background: var(--surface); border: 1px solid var(--border-soft); box-shadow: var(--shadow-lift), 0 30px 60px -30px color-mix(in srgb, var(--primary) 45%, transparent); transform: rotate(-1deg); }
@media (max-width: 1023px) { .mock { transform: none; } }
.mock-bar { display: flex; align-items: center; gap: 0.4rem; padding: 0.7rem 1rem; background: var(--surface-inset); font-size: 0.75rem; color: var(--text-4); }
.mock-bar i { width: 0.6rem; height: 0.6rem; border-radius: 50%; background: var(--border-1); }
.mock-bar span { margin-left: 0.6rem; }
.mock-body { padding: 1.25rem; }
.mock-head { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; font-size: 1rem; }
.mock-btn { display: inline-flex; align-items: center; gap: 0.3rem; padding: 0.4rem 0.7rem; border-radius: 0.6rem; font-size: 0.75rem; font-weight: 600; white-space: nowrap; color: var(--primary-contrast); background: var(--primary-strong); }
.mock-stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.6rem; margin-top: 1rem; }
.mock-stats div { padding: 0.7rem 0.8rem; border-radius: 0.8rem; background: var(--surface-inset); }
.mock-stats small { display: block; font-size: 0.6875rem; line-height: 1.3; color: var(--text-3); }
.mock-stats b { display: block; margin-top: 0.25rem; font-size: 1.35rem; font-weight: 800; letter-spacing: -0.02em; }
.mock-stats em { font-style: normal; font-size: 0.8rem; font-weight: 600; color: var(--text-4); }
.mock-rows { margin-top: 1rem; }
.mock-rows li { display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr) 2.75rem; align-items: center; gap: 0.8rem; padding: 0.6rem 0; border-top: 1px solid var(--divider); }
.mock-name { min-width: 0; font-size: 0.875rem; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mock-name small { display: block; font-size: 0.6875rem; font-weight: 500; color: var(--text-4); }
.mock-track { height: 0.45rem; border-radius: 999px; background: var(--surface-inset); overflow: hidden; }
.mock-track span { display: block; height: 100%; border-radius: inherit; }
.mock-rows b { text-align: right; font-size: 0.875rem; font-variant-numeric: tabular-nums; }
.t-ok { background: var(--ok); } .t-mid { background: var(--warn); } .t-low { background: var(--danger); }
.c-ok { color: var(--ok-ink); } .c-mid { color: var(--warn-ink); } .c-low { color: var(--danger-ink); }
.mock-weak { display: flex; align-items: center; gap: 0.45rem; margin-top: 0.75rem; padding: 0.6rem 0.8rem; border-radius: 0.7rem; font-size: 0.8125rem; font-weight: 600; color: var(--warn-ink); background: var(--warn-soft); }

/* ── Raqamlar ── */
.facts { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1px; overflow: hidden; border-radius: 1rem; background: var(--divider); border: 1px solid var(--border-soft); }
@media (min-width: 768px) { .facts { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
.facts li { padding: 1.25rem 1.4rem; background: var(--surface); }
.facts b { display: block; font-size: 1.9rem; font-weight: 800; letter-spacing: -0.03em; color: var(--primary); }
.facts span { font-size: 0.875rem; color: var(--text-3); }

/* ── Bloklar ── */
.block { padding-top: 4.5rem; }
.anchor { scroll-margin-top: 4rem; }
.h2 { font-size: clamp(1.6rem, 1.2rem + 1.5vw, 2.25rem); font-weight: 800; letter-spacing: -0.03em; line-height: 1.15; }
.lead { margin-top: 0.6rem; max-width: 40rem; font-size: 1rem; line-height: 1.6; color: var(--text-3); }
.features { display: grid; gap: 1rem; margin-top: 2rem; }
@media (min-width: 640px) { .features { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (min-width: 1024px) { .features { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
.feature { padding: 1.4rem; }
.f-icon { display: grid; place-items: center; width: 2.75rem; height: 2.75rem; border-radius: 0.8rem; color: var(--primary-ink); background: var(--primary-soft); }
.feature h3 { margin-top: 1rem; font-size: 1.0625rem; font-weight: 700; line-height: 1.3; }
.feature p { margin-top: 0.4rem; font-size: 0.9375rem; line-height: 1.55; color: var(--text-3); }

.steps { display: grid; gap: 1.5rem; margin-top: 2rem; counter-reset: s; }
@media (min-width: 768px) { .steps { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
.steps li { position: relative; }
.step-n { display: grid; place-items: center; width: 2.5rem; height: 2.5rem; border-radius: 50%; font-weight: 800; color: var(--primary-contrast); background: var(--primary-strong); }
@media (min-width: 768px) {
  .steps li:not(:last-child)::after { content: ''; position: absolute; top: 1.25rem; left: 3.25rem; right: 0.5rem; border-top: 2px dashed var(--border-1); }
}
.steps h3 { margin-top: 0.9rem; font-size: 1.0625rem; font-weight: 700; }
.steps p { margin-top: 0.35rem; font-size: 0.9375rem; line-height: 1.55; color: var(--text-3); }

.tariff-skel { display: grid; gap: 1rem; margin-top: 1.5rem; }
@media (min-width: 900px) { .tariff-skel { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
#tariflar :deep(.st-grid) { margin-top: 1.75rem; }
.note { margin-top: 1.25rem; font-size: 0.9375rem; color: var(--text-3); }
.note a { font-weight: 600; text-decoration: underline; color: var(--primary-ink); }

.faq { display: grid; gap: 0.75rem; margin-top: 1.75rem; max-width: 52rem; }
.faq details { padding: 0; }
.faq summary { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: 1.1rem 1.3rem; cursor: pointer; list-style: none; font-size: 1rem; font-weight: 600; }
.faq summary::-webkit-details-marker { display: none; }
.faq summary :deep(svg) { flex-shrink: 0; color: var(--text-4); transition: transform .2s; }
.faq details[open] summary :deep(svg) { transform: rotate(45deg); }
.faq p { padding: 0 1.3rem 1.2rem; font-size: 0.9375rem; line-height: 1.6; color: var(--text-3); }

.final { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1.5rem; padding: 2.25rem; border-radius: 1.5rem; color: #fff; background: var(--grad-hero, var(--primary-strong)); }
.final h2 { color: #fff; font-size: clamp(1.5rem, 1.1rem + 1.4vw, 2rem); font-weight: 800; letter-spacing: -0.03em; }
.final p { margin-top: 0.4rem; max-width: 34rem; opacity: 0.9; line-height: 1.55; }
.final-btn { display: inline-flex; align-items: center; gap: 0.5rem; height: 3.25rem; padding: 0 1.6rem; border-radius: 0.875rem; font-weight: 700; color: var(--primary-ink); background: #fff; white-space: nowrap; }
.final-btn:hover { filter: brightness(0.96); }

.foot { display: flex; flex-wrap: wrap; gap: 0.75rem 1.5rem; padding-top: 3.5rem; padding-bottom: 2.5rem; font-size: 0.875rem; color: var(--text-4); }
.foot a:hover { color: var(--text-1); }
</style>
