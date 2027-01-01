import net from "node:net";
import tls from "node:tls";

/**
 * Minimal, dependency-free SMTP client used for optional admin email alerts.
 *
 * Configure SMTP_HOST / SMTP_PORT / SMTP_USER / SMTP_PASSWORD / SMTP_FROM /
 * ADMIN_ALERT_EMAIL to enable. If they are missing nothing is sent and alerts
 * remain in the dashboard. Supports implicit TLS (465) and STARTTLS (587).
 */

interface MailInput {
  to: string;
  subject: string;
  text: string;
}

interface SmtpConnection {
  write: (data: string) => void;
  expect: (codes: number[]) => Promise<string>;
  upgrade: () => Promise<void>;
  close: () => void;
}

function connect(host: string, port: number, implicitTls: boolean): Promise<SmtpConnection> {
  return new Promise((resolve, reject) => {
    const socket = implicitTls
      ? tls.connect({ host, port, servername: host })
      : net.connect({ host, port });

    let buffer = "";
    const waiters: { codes: number[]; resolve: (v: string) => void; reject: (e: Error) => void }[] = [];

    const flush = () => {
      const lines = buffer.split("\r\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        if (!/^\d{3} /.test(line)) continue; // multiline continuations end with "123-"
        const code = Number(line.slice(0, 3));
        const waiter = waiters[0];
        if (waiter && waiter.codes.includes(code)) {
          waiters.shift();
          waiter.resolve(line);
        } else if (waiter && code >= 400) {
          waiters.shift();
          waiter.reject(new Error(`SMTP error: ${line}`));
        }
      }
    };

    socket.on("data", (chunk) => {
      buffer += chunk.toString();
      flush();
    });
    socket.on("error", (error) => {
      waiters.splice(0).forEach((w) => w.reject(error));
      reject(error);
    });
    socket.on("close", () => {
      waiters.splice(0).forEach((w) => w.reject(new Error("SMTP connection closed")));
    });

    const expect = (codes: number[]) =>
      new Promise<string>((res, rej) => {
        waiters.push({ codes, resolve: res, reject: rej });
        setTimeout(() => {
          const idx = waiters.findIndex((w) => w.resolve === res);
          if (idx >= 0) {
            waiters.splice(idx, 1);
            rej(new Error("SMTP timeout"));
          }
        }, 15_000);
      });

    const holder: { current: SmtpConnection | null } = { current: null };

    socket.once(implicitTls ? "secureConnect" : "connect", () => {
      const connection: SmtpConnection = {
        write: (data: string) => socket.write(data),
        expect,
        upgrade: () =>
          new Promise<void>((res) => {
            const upgraded = tls.connect({ socket, servername: host });
            upgraded.once("secureConnect", () => {
              socket.removeAllListeners("data");
              upgraded.on("data", (chunk) => {
                buffer += chunk.toString();
                flush();
              });
              connection.write = (data: string) => upgraded.write(data);
              connection.close = () => upgraded.end();
              res();
            });
          }),
        close: () => socket.end(),
      };
      holder.current = connection;
      resolve(connection);
    });
  });
}

export async function sendMail({ to, subject, text }: MailInput): Promise<boolean> {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER;
  const password = process.env.SMTP_PASSWORD;
  const from = process.env.SMTP_FROM || user;
  if (!host || !user || !password || !from) return false;

  let conn: SmtpConnection | null = null;
  try {
    conn = await connect(host, port, port === 465);
    await conn.expect([220]);
    const hostname = new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost").hostname;
    conn.write(`EHLO ${hostname}\r\n`);
    const ehlo = await conn.expect([250]);
    if (port !== 465 && /STARTTLS/i.test(ehlo)) {
      conn.write("STARTTLS\r\n");
      await conn.expect([220]);
      await conn.upgrade();
      conn.write(`EHLO ${hostname}\r\n`);
      await conn.expect([250]);
    }
    conn.write("AUTH LOGIN\r\n");
    await conn.expect([334]);
    conn.write(`${Buffer.from(user).toString("base64")}\r\n`);
    await conn.expect([334]);
    conn.write(`${Buffer.from(password).toString("base64")}\r\n`);
    await conn.expect([235]);
    conn.write(`MAIL FROM:<${from.replace(/.*<|>.*/g, "")}>\r\n`);
    await conn.expect([250]);
    conn.write(`RCPT TO:<${to}>\r\n`);
    await conn.expect([250, 251]);
    conn.write("DATA\r\n");
    await conn.expect([354]);
    const body = [
      `From: ${from}`,
      `To: ${to}`,
      `Subject: ${subject}`,
      "MIME-Version: 1.0",
      'Content-Type: text/plain; charset="utf-8"',
      "",
      text,
      ".",
    ]
      .join("\r\n")
      .replace(/\n\./g, "\n..");
    conn.write(`${body}\r\n`);
    await conn.expect([250]);
    conn.write("QUIT\r\n");
    conn.close();
    return true;
  } catch (error) {
    console.error("[mail] send failed:", error);
    if (conn) conn.close();
    return false;
  }
}
