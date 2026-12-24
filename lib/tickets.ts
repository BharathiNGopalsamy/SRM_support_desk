export type TicketStatus = "Open" | "In progress" | "Closed";

export type TicketPriority = "High" | "Medium" | "Low";

export type Ticket = {
  id: number;
  title: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
};

export const tickets: Ticket[] = [
  {
    id: 101,
    title: "WiFi not working in Library",
    description: "Students cannot connect to the campus WiFi on the first floor of the library.",
    status: "Open",
    priority: "High",
  },
  {
    id: 102,
    title: "Lab computers will not start",
    description: "Several machines in Computer Lab 2 show a black screen when switched on.",
    status: "In progress",
    priority: "High",
  },
  {
    id: 103,
    title: "Projector in Room 204 is dim",
    description: "The projector display is very faint and hard to read during lectures.",
    status: "In progress",
    priority: "Medium",
  },
  {
    id: 104,
    title: "Chemistry Lab sink is leaking",
    description: "Water drips from the tap in the Chemistry Lab and collects on the floor.",
    status: "Open",
    priority: "Medium",
  },
  {
    id: 105,
    title: "Hostel corridor light flickers",
    description: "The tube light outside room 12 in the boys hostel flickers all night.",
    status: "Closed",
    priority: "Low",
  },
];
