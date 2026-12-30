export function searchTickets<T extends { title: string }>(
  tickets: T[],
  query: string
): T[] {
  const searchText = query.trim().toLowerCase();

  if (!searchText) {
    return tickets;
  }

  return tickets.filter((ticket) =>
    ticket.title.toLowerCase().includes(searchText)
  );
}
