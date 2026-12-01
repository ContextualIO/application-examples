msg.url = env.get("DISPATCH_ORIGIN") + "/v1/dispatch?priority=" + encodeURIComponent(msg.ticket.priority);
return msg;
