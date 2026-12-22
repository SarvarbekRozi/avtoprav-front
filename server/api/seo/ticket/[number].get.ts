/** Bilet sahifasi: biletdagi barcha savollar javoblari bilan. */
export default defineEventHandler(async (event) => {
  const number = Number(getRouterParam(event, 'number'))
  const bank = await getQuestionBank()
  const ticket = Number.isInteger(number) ? bank.ticketByNumber.get(number) : undefined
  if (!ticket) throw createError({ statusCode: 404, statusMessage: 'Ticket not found' })

  const numbers = bank.tickets.map(t => t.number)
  const i = numbers.indexOf(ticket.number)

  return {
    id: ticket.id,
    number: ticket.number,
    questions: ticket.question_ids
      .map(id => bank.questionById.get(id))
      .filter(q => !!q)
      .map(q => questionFull(q!)),
    prev: i > 0 ? numbers[i - 1] : null,
    next: i < numbers.length - 1 ? numbers[i + 1] : null,
    tickets: numbers,
  }
})
