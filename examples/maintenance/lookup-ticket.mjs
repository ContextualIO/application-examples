import { Contextual } from "@contextual-io/sdk";
import { connectionFromEnv } from "@contextual-io/sdk/env";

const [ticketId] = process.argv.slice(2);
if (!ticketId) throw new Error("Pass a maintenance ticket ID.");

const ticketType = "example-maintenance-ticket";
const equipmentType = "example-equipment";
const client = new Contextual({
  ...connectionFromEnv(process.env),
  objects: [ticketType, equipmentType],
});

const { data: ticket } = await client.object(ticketType).get(ticketId);
const { data: equipment } = await client.object(equipmentType).get(ticket.equipmentId);

console.log(JSON.stringify({
  id: ticketId,
  summary: ticket.summary,
  equipment: equipment.name,
}));
