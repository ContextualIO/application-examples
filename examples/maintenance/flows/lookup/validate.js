const id = msg.req.params.id;
if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) {
  msg.statusCode = 400;
  msg.payload = { error: "Expected a ticket UUID" };
  return [null, msg];
}
msg.ticketId = id;
return [msg, null];
