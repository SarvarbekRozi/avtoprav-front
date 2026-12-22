/** Bitta savol sahifasi: savol, mavzusi, biletlari, oldingi/keyingi va o'xshash savollar. */
export default defineEventHandler(async (event) => {
  const id = Number(getRouterParam(event, 'id'))
  const bank = await getQuestionBank()
  const question = Number.isInteger(id) ? bank.questionById.get(id) : undefined
  if (!question) throw createError({ statusCode: 404, statusMessage: 'Question not found' })

  // Qo'shnilar — shu mavzudagi savollar; mavzusiz savol uchun boshqa mavzusizlar.
  const topic = question.topic_id !== null ? bank.topicById.get(question.topic_id) : undefined
  const ids = topic ? topic.question_ids : bank.untopicedIds
  const index = ids.indexOf(question.id)
  const at = (i: number) => {
    const q = bank.questionById.get(ids[i]!)
    return q ? questionSummary(q) : null
  }

  // O'xshash savollar — keyingi 8 tasi (oxiriga yetsa boshidan). Har savol
  // sahifasi boshqa savollarga havola beradi: Google bazani shu havolalar
  // orqali ham to'liq aylanadi.
  const related = []
  for (let step = 2; step < ids.length && related.length < 8; step++) {
    const q = at((index + step) % ids.length)
    if (q) related.push(q)
  }

  return {
    question: questionFull(question),
    topic: topic ? topicSummary(topic) : null,
    position: index + 1,
    group_count: ids.length,
    prev: index > 0 ? at(index - 1) : null,
    next: index < ids.length - 1 ? at(index + 1) : null,
    related,
  }
})
