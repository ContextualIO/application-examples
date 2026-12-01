if (msg.statusCode !== 200 || typeof msg.payload?.queue !== "string") {
  msg.statusCode = 502;
  msg.payload = { error: "Dispatch service unavailable" };
  return msg;
}
msg.payload = {
  id: msg.ticket.id,
  summary: msg.ticket.summary,
  equipment: msg.equipment.name,
  queue: msg.payload.queue,
  shift: msg.payload.shift,
};
return msg;
