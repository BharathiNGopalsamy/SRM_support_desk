import test from "node:test";
import assert from "node:assert/strict";
import { searchTickets } from "./search.ts";

test('searching "lab" finds the ticket with "Lab" in its title, and only that one', () => {
  const tickets = [
    { id: 101, title: "WiFi not working in Library" },
    { id: 102, title: "Lab computers will not start" },
    { id: 103, title: "Projector in Room 204 is dim" },
  ];

  const results = searchTickets(tickets, "lab");

  assert.equal(results.length, 1);
  assert.equal(results[0].id, 102);
  assert.equal(results[0].title, "Lab computers will not start");
});
