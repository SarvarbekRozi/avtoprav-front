/** /savollar bosh sahifasi: mavzular, biletlar va umumiy son. */
export default defineEventHandler(async () => {
  const bank = await getQuestionBank()

  return {
    questions_total: bank.questions.length,
    topics: bank.topics.map(topicSummary),
    tickets: bank.tickets.map(t => ({ number: t.number, count: t.question_ids.length })),
    // Bosh sahifada namuna sifatida — birinchi mavzuning dastlabki savollari.
    sample: bank.questions.slice(0, 12).map(questionSummary),
  }
})
