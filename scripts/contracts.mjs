import fs from "node:fs";
const spec = JSON.parse(
  fs.readFileSync("contracts/backend.openapi.json", "utf8"),
);
spec.components.schemas.AddressRequest = {
  type: "object",
  required: ["label", "address", "countryCode", "active", "version"],
  properties: {
    label: { type: "string", minLength: 1, maxLength: 80 },
    address: { type: "string", minLength: 1, maxLength: 500 },
    city: { type: "string", maxLength: 150 },
    province: { type: "string", maxLength: 150 },
    countryCode: { type: "string", pattern: "[A-Z]{2}" },
    postalCode: { type: "string", maxLength: 20 },
    active: { type: "boolean" },
    version: { type: "integer", minimum: 0 },
  },
};
spec.components.schemas.InvitationRequest = {
  type: "object",
  required: ["email"],
  properties: { email: { type: "string", format: "email", maxLength: 254 } },
};
for (const [path, methods] of Object.entries(spec.paths))
  for (const op of Object.values(methods)) {
    const s = op.requestBody?.content?.["application/json"]?.schema;
    if (s && path.includes("/addresses"))
      s.$ref = "#/components/schemas/AddressRequest";
    if (s && path.endsWith("/invitations"))
      s.$ref = "#/components/schemas/InvitationRequest";
  }
fs.writeFileSync(
  "contracts/openapi.json",
  JSON.stringify(spec, null, 2) + "\n",
);
