const notFound = msg.error?.source?.id === "ticket" && msg.recordResponse?.statusCode === 404;
msg.statusCode = notFound ? 404 : 502;
msg.payload = { error: notFound ? "Ticket not found" : "Maintenance lookup failed" };
return msg;
