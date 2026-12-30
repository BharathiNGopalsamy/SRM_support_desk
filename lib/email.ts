import nodemailer from "nodemailer";

type TicketEmailData = {
  id: number;
  title: string;
  priority: string;
  description: string;
};

type ReplyEmailData = {
  body: string;
};

function getMailConfig() {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  const notify = process.env.NOTIFY_EMAIL;

  if (!user || !pass || !notify) {
    throw new Error("Missing GMAIL_USER, GMAIL_APP_PASSWORD or NOTIFY_EMAIL");
  }

  return { user, pass, notify };
}

function safeErrorReason(error: unknown) {
  let reason = error instanceof Error ? error.message : String(error);
  const password = process.env.GMAIL_APP_PASSWORD;
  if (password) {
    reason = reason.split(password).join("[redacted]");
  }
  return reason;
}

async function sendMail(subject: string, text: string) {
  const { user, pass, notify } = getMailConfig();
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user,
      pass,
    },
  });

  await transporter.sendMail({
    from: user,
    to: notify,
    subject,
    text,
  });
}

export async function sendTicketRaisedEmail(ticket: TicketEmailData) {
  try {
    await sendMail(
      `Ticket ${ticket.id} raised`,
      `Title: ${ticket.title}\nPriority: ${ticket.priority}\nDescription: ${ticket.description}`
    );
  } catch (error) {
    console.error(
      `Email failed for ticket ${ticket.id} (raised): ${safeErrorReason(error)}`
    );
  }
}

export async function sendTicketReplyEmail(
  ticket: TicketEmailData,
  reply: ReplyEmailData
): Promise<boolean> {
  try {
    await sendMail(`Ticket ${ticket.id} answered`, reply.body);
    return true;
  } catch (error) {
    console.error(
      `Email failed for ticket ${ticket.id} (answered): ${safeErrorReason(error)}`
    );
    return false;
  }
}
