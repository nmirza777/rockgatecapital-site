// Runs enquiry.mjs on AWS Lambda in London (eu-west-2) and sends through
// Amazon SES in London. There is no password or key: the function is given
// permission to send by its AWS role.
import { SESv2Client, SendEmailCommand } from "@aws-sdk/client-sesv2"; // provided by Lambda
import { createEnquiryHandler } from "./enquiry.mjs";

const ses = new SESv2Client({ region: "eu-west-2" });

const handle = createEnquiryHandler({
  allowedOrigins: (process.env.ALLOWED_ORIGINS || "https://rockgatecapital.co.uk").split(","),
  send: ({ replyTo, subject, text }) =>
    ses.send(
      new SendEmailCommand({
        FromEmailAddress: process.env.FROM_ADDRESS,
        Destination: { ToAddresses: [process.env.TO_ADDRESS] },
        ReplyToAddresses: [replyTo],
        Content: {
          Simple: { Subject: { Data: subject, Charset: "UTF-8" }, Body: { Text: { Data: text, Charset: "UTF-8" } } },
        },
      }),
    ),
});

export async function handler(event) {
  const result = await handle({
    method: event.requestContext?.http?.method,
    origin: event.headers?.origin,
    contentType: event.headers?.["content-type"],
    body: event.isBase64Encoded ? Buffer.from(event.body || "", "base64").toString("utf8") : event.body,
    visitor: event.requestContext?.http?.sourceIp,
  });
  return { statusCode: result.status, headers: result.headers, body: result.body };
}
