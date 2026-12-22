/** Mavzu sahifasi: mavzudagi barcha savollar ro'yxati va boshqa mavzular. */
export default defineEventHandler(async (event) => {
  const id = Number(getRouterParam(event, 'id'))
  const bank = await getQuestionBank()
  const topic = Number.isInteger(id) ? bank.topicById.get(id) : undefined
  if (!topic) throw createError({ statusCode: 404, statusMessage: 'Topic not found' })

  return {
    topic: {
      ...topicSummary(topic),
      description_uz: topic.description_uz,
      description_kr: topic.description_kr,
    },
    questions: topic.question_ids
      .map(qid => bank.questionById.get(qid))
      .filter(q => !!q)
      .map(q => questionSummary(q!)),
    topics: bank.topics.map(topicSummary),
  }
})
